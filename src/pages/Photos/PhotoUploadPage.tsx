import { useParams, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import photoService from "../../services/photoService";
import {
  PhotoInput,
  PHOTO_TYPE_LABELS,
  getCurrentQuarter,
  getQuarterOptions,
  getQuarterValue,
  isQuarterPhotoType,
  joinPhotoCategories,
} from "../../types/photoInterface";
import Select from "react-select";
import darkSelectStyles from "../../utils/darkSelectStyles";
import storeServices from "../../services/storeServices";
import { sanitizeFilename } from "../../utils/utils";
import { useSelectedStore } from "../../hooks/useSelectStore";
import ActionButton from "../../components/Buttons/ActionButtons";
import { isOnline } from "../../utils/cacheManager";
import { queuePhoto } from "../../db/db";
import imageCompression from "browser-image-compression";
import LoadingSpinner from "../../components/LoadingSpinner/LoadingSpinner";
import { useUser } from "../../hooks/useUser";
import { v4 as uuidv4 } from "uuid";
import { useActiveWorkDay } from "../../hooks/useActiveWorkDay";
import { toast } from "../../components/Toast/toast";

interface Props {
  photoType: PhotoInput["photo_type"];
}

const PhotoUploadPage: React.FC<Props> = ({ photoType }) => {
  const storeInfo = useSelectedStore();
  const storeId = storeInfo?.store_id || 0;
  const location = useLocation();
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [photoDescription, setPhotoDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const categories = useMemo(
    () => new URLSearchParams(location.search).getAll("category").filter(Boolean),
    [location.search]
  );
  const category = joinPhotoCategories(categories);
  const { company } = useParams<{ company: string }>();
  const { user } = useUser();
  const userId = user?.user_id;
  const activeWorkDay = useActiveWorkDay();
  const [storeName, setStoreName] = useState<string | null>(null);

  const isQuarterPhoto = isQuarterPhotoType(photoType);
  const quarterOptions = useMemo(() => getQuarterOptions(), []);
  const [selectedQuarter, setSelectedQuarter] = useState(() => {
    const { year, quarter } = getCurrentQuarter();
    return getQuarterValue(year, quarter);
  });

  // Quarterly photos keep the product category picked before this page and
  // send the reporting quarter alongside it.
  const resolvedCategories = categories.length ? categories : [photoType];
  const resolvedCategory = joinPhotoCategories(resolvedCategories);

  useEffect(() => {
    if (!storeId) return;
    storeServices.getStoreById(Number(storeId)).then((res) => {
      setStoreName(res.store_name);
    });
  }, [storeId]);

  const handleSubmit = async () => {
    if (isLoading) return;
    if (!file || !storeId || !userId) {
      toast.error("Ju lutem plotësoni të gjitha fushat.");
      return;
    }
    setIsLoading(true);
    const safeName = sanitizeFilename(String(storeName));
    const customName = `${safeName}-${resolvedCategories.join("-")}${
      isQuarterPhoto ? `-${selectedQuarter}` : ""
    }-${company}-${uuidv4()}`.toLowerCase();

    const compressedFile = await imageCompression(file, {
      maxSizeMB: 0.4,
      maxWidthOrHeight: 1280,
      useWebWorker: true,
    });

    const formData = new FormData();
    formData.append("photo", compressedFile, customName);
    formData.append("photo_type", photoType);
    formData.append("category", resolvedCategory);
    formData.append("categories", JSON.stringify(resolvedCategories));
    if (isQuarterPhoto) {
      formData.append("quarter", selectedQuarter);
    }
    formData.append("company", company || "podravka");
    formData.append("user_id", String(userId));
    formData.append("store_id", storeId.toString());
    formData.append("photo_description", photoDescription);
    if (activeWorkDay?.work_log_day_id) {
      formData.append("work_log_day_id", String(activeWorkDay.work_log_day_id));
    } else if (activeWorkDay?.work_date) {
      formData.append("work_date", activeWorkDay.work_date);
    }

    try {
      if (isOnline()) {
        await photoService.createPhoto(formData);
        toast.success("Fotoja u ngarkua me sukses");
      } else {
        await queuePhoto(formData);
        toast.info("Nuk ka internet. Fotoja u ruajt për ngarkim më vonë.");
      }
      navigate(-1);
      clearState();
    } catch (e) {
      toast.error("Fotoja nuk u ngarkua, provo perseri.");
      console.error("Error uploading photo:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const clearState = () => {
    setFile(null);
    setPhotoDescription("");
  };

  return (
    <div className="w-full flex items-center justify-center bg-black p-2 sm:p-0 overflow-auto">
      <div className="card sm:p-6 space-y-6 max-w-xl w-full max-h-[90vh] overflow-y-auto">
        {category && (
          <div className="text-lg font-medium pb-2 text-white">
            {categories.length > 1 ? "Kategoritë" : "Kategoria"}:{" "}
            <span className="text-blue-400">{category}</span>
          </div>
        )}{" "}
        {!category && (
          <div className="text-lg font-medium pb-2 text-white">
            Fotografia {PHOTO_TYPE_LABELS[photoType] ?? photoType}
          </div>
        )}
        {isQuarterPhoto && (
          <div className="space-y-2">
            <label className="block font-medium text-gray-200">
              Kvartali
            </label>
            <Select
              options={quarterOptions}
              value={
                quarterOptions.find(
                  (option) => option.value === selectedQuarter
                ) ?? null
              }
              onChange={(selected) =>
                setSelectedQuarter(selected?.value ?? selectedQuarter)
              }
              isClearable={false}
              isSearchable={false}
              className="react-select-container"
              classNamePrefix="react-select"
              styles={darkSelectStyles}
            />
          </div>
        )}
        <label className="block bg-neutral-800 text-center py-3 rounded border border-dashed border-neutral-700 cursor-pointer hover:bg-neutral-700 transition text-white">
          Krijo Foto
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="hidden"
          />
        </label>
        {file && (
          <div className="flex flex-col space-y-4">
            <div className="w-full">
              <img
                src={URL.createObjectURL(file)}
                alt="Preview"
                className="object-cover rounded border border-neutral-800 max-h-60 w-full"
              />
            </div>

            <textarea
              value={photoDescription}
              onChange={(e) => setPhotoDescription(e.target.value)}
              placeholder="Përshkrimi i fotos (opsionale)"
              className="w-full border border-neutral-700 bg-neutral-900 text-white rounded p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-neutral-600 placeholder-gray-500"
            />

            <ActionButton
              onClick={handleSubmit}
              disabled={isLoading}
              className="h-[41px]"
              fullWidth
            >
              {isLoading ? (
                <LoadingSpinner size="sm" text="" />
              ) : (
                `Dërgo ${PHOTO_TYPE_LABELS[photoType] ?? photoType}`
              )}
            </ActionButton>
            <ActionButton onClick={clearState} fullWidth>
              Largo foton
            </ActionButton>
          </div>
        )}
      </div>
    </div>
  );
};

export default PhotoUploadPage;
