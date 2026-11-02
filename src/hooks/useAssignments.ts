import { useCallback, useEffect, useReducer, useState } from "react";
import { AxiosError } from "axios";
import {
  AssignmentItem,
  AssignmentOperation,
  assignmentReducer,
  initialAssignmentState,
} from "../components/AssignmentPicker/assignmentState";
import { toast } from "../components/Toast/toast";

type Options = {
  loadAssigned: () => Promise<AssignmentItem[]>;
  loadOptions: () => Promise<AssignmentItem[]>;
  onAdd: (id: number) => Promise<unknown>;
  onRemove: (id: number) => Promise<unknown>;
};

export const useAssignments = ({
  loadAssigned,
  loadOptions,
  onAdd,
  onRemove,
}: Options) => {
  const [state, dispatch] = useReducer(
    assignmentReducer,
    initialAssignmentState,
  );
  const [options, setOptions] = useState<AssignmentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setHasLoadError(false);

    try {
      const [assigned, available] = await Promise.all([
        loadAssigned(),
        loadOptions(),
      ]);
      dispatch({ type: "loaded", items: assigned });
      setOptions(available);
    } catch (error) {
      console.error("Failed to load assignments:", error);
      setHasLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, [loadAssigned, loadOptions]);

  useEffect(() => {
    load();
  }, [load]);

  const change = async (
    operation: AssignmentOperation,
    item: AssignmentItem,
  ) => {
    dispatch({ type: "start", operation, item });

    try {
      await (operation === "add" ? onAdd(item.id) : onRemove(item.id));
      dispatch({ type: "succeed", id: item.id });
      toast.success(
        operation === "add"
          ? `${item.label} u shtua.`
          : `${item.label} u largua.`,
      );
    } catch (error) {
      dispatch({ type: "fail", operation, item });
      const axiosError = error as AxiosError<{ error?: string }>;
      toast.error(
        axiosError.response?.data?.error ||
          `Ndryshimi për ${item.label} nuk u ruajt. Provo përsëri.`,
      );
    }
  };

  return { ...state, options, isLoading, hasLoadError, reload: load, change };
};
