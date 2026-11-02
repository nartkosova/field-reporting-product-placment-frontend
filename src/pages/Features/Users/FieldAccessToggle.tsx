import { useState } from "react";
import { AxiosError } from "axios";
import { toast } from "../../../components/Toast/toast";
import userService from "../../../services/userService";

const FieldAccessToggle = ({
  userId,
  initialValue,
}: {
  userId: number;
  initialValue: boolean;
}) => {
  const [enabled, setEnabled] = useState(initialValue);
  const [isSaving, setIsSaving] = useState(false);

  const toggle = async (next: boolean) => {
    setEnabled(next);
    setIsSaving(true);

    try {
      await userService.updateFieldAccess(userId, next);
      toast.success("Qasja në terren u ruajt. Vlen pas kyçjes së radhës.");
    } catch (error) {
      setEnabled(!next);
      const axiosError = error as AxiosError<{ error?: string }>;
      toast.error(
        axiosError.response?.data?.error ||
          "Ndryshimi nuk u ruajt. Provo përsëri.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="card w-full" aria-label="Qasja në terren">
      <label className="flex min-h-12 cursor-pointer items-center gap-3 text-white">
        <input
          type="checkbox"
          checked={enabled}
          disabled={isSaving}
          onChange={(event) => toggle(event.target.checked)}
          className="h-5 w-5 shrink-0"
        />
        <span>
          <span className="block font-semibold">Punon edhe në terren</span>
          <span className="block text-sm text-neutral-400">
            Administratori përdor edhe ditën e punës, check-in, PPL dhe fotot.
          </span>
        </span>
      </label>
    </section>
  );
};

export default FieldAccessToggle;
