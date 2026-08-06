import { useMutation } from "@tanstack/react-query";
import appToast from "@/components/common/toast";
import { getErrorMessageAsync } from "@/services/api";
import { api } from "../api";
import { certificateEndpoints } from "../endpoints";

export const useGenerateItrPdfMutation = () =>
  useMutation({
    mutationFn: async (projectId: string) => {
      const response = await api.post(
        certificateEndpoints.ITR_PDF,
        { project_id: projectId },
        { responseType: "blob" },
      );
      return new Blob([response.data as BlobPart], { type: "application/pdf" });
    },
    onError: async (error) => {
      appToast.error((await getErrorMessageAsync(error)) || "Failed to generate ITR PDF");
    },
  });
