import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api, getErrorMessage } from "../api";
import { stageEndpoints } from "../endpoints";
import type {
  Stage,
  StageWithProjects,
  Project,
  AssignedUser,
  CreateStagePayload,
  CreateStageDefaultActivityPayload,
  UpdateStagePayload,
  UpdateStageDefaultActivityPayload,
  ReorderStagesPayload,
  StagesListResponse,
  StageResponse,
  ProjectBoardResponse,
  StageDefaultActivityTemplate,
} from "@/types/stage";

export type {
  Stage,
  StageWithProjects,
  Project,
  AssignedUser,
  CreateStagePayload,
  CreateStageDefaultActivityPayload,
  UpdateStagePayload,
  UpdateStageDefaultActivityPayload,
  ReorderStagesPayload,
  StagesListResponse,
  StageResponse,
  ProjectBoardResponse,
  StageDefaultActivityTemplate,
};

// ── Queries ───────────────────────────────────────────────────────────────────

export const useGetStagesQuery = (options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ["stages"],
    queryFn: async () => {
      const { data } = await api.get<StagesListResponse>(stageEndpoints.GET_STAGES);
      return data.data;
    },
    staleTime: 5 * 60 * 1000,
    enabled: options?.enabled ?? true,
  });
};

export const useGetProjectBoardQuery = (options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ["project-board"],
    queryFn: async () => {
      const { data } = await api.get<ProjectBoardResponse>(stageEndpoints.GET_PROJECT_BOARD);
      return data.data;
    },
    staleTime: 2 * 60 * 1000,
    enabled: options?.enabled ?? true,
  });
};

export const useGetStageByIdQuery = (id: string) => {
  return useQuery({
    queryKey: ["stage", id],
    queryFn: async () => {
      const { data } = await api.get<StageResponse>(stageEndpoints.GET_STAGE_BY_ID(id));
      return data.data;
    },
    enabled: !!id,
  });
};

// ── Mutations ─────────────────────────────────────────────────────────────────

export const useCreateStageMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateStagePayload) => {
      const { data } = await api.post<StageResponse>(stageEndpoints.CREATE_STAGE, payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stages"] });
      queryClient.invalidateQueries({ queryKey: ["project-board"] });
      toast.success("Stage created successfully");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error) || "Failed to create stage");
    },
  });
};

export const useUpdateStageMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpdateStagePayload }) => {
      const { data } = await api.put<StageResponse>(stageEndpoints.UPDATE_STAGE(id), payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stages"] });
      queryClient.invalidateQueries({ queryKey: ["project-board"] });
      toast.success("Stage updated successfully");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error) || "Failed to update stage");
    },
  });
};

export const useReorderStagesMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ReorderStagesPayload) => {
      const { data } = await api.put<{ success: boolean; data: Stage[]; message: string }>(
        stageEndpoints.REORDER_STAGES,
        payload
      );
      return data;
    },
    onError: (error) => {
      queryClient.invalidateQueries({ queryKey: ["project-board"] });
      toast.error(getErrorMessage(error) || "Failed to reorder stages");
    },
  });
};

export const useDeleteStageMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<{ success: boolean; message: string }>(
        stageEndpoints.DELETE_STAGE(id)
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stages"] });
      queryClient.invalidateQueries({ queryKey: ["project-board"] });
      toast.success("Stage deleted successfully");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error) || "Failed to delete stage");
    },
  });
};

export const useCreateStageDefaultActivityMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      stageId,
      payload,
    }: {
      stageId: string;
      payload: CreateStageDefaultActivityPayload;
    }) => {
      const { data } = await api.post<{ success: boolean; data: StageDefaultActivityTemplate[] }>(
        stageEndpoints.CREATE_STAGE_DEFAULT_ACTIVITY(stageId),
        payload,
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stages"] });
      queryClient.invalidateQueries({ queryKey: ["project-board"] });
      toast.success("Stage template created successfully");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error) || "Failed to create stage template");
    },
  });
};

export const useUpdateStageDefaultActivityMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      stageId,
      templateId,
      payload,
    }: {
      stageId: string;
      templateId: string;
      payload: UpdateStageDefaultActivityPayload;
    }) => {
      const { data } = await api.put<{ success: boolean; data: StageDefaultActivityTemplate[] }>(
        stageEndpoints.UPDATE_STAGE_DEFAULT_ACTIVITY(stageId, templateId),
        payload,
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stages"] });
      queryClient.invalidateQueries({ queryKey: ["project-board"] });
      toast.success("Stage template updated successfully");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error) || "Failed to update stage template");
    },
  });
};

export const useDeleteStageDefaultActivityMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ stageId, templateId }: { stageId: string; templateId: string }) => {
      const { data } = await api.delete<{ success: boolean; data: StageDefaultActivityTemplate[] }>(
        stageEndpoints.DELETE_STAGE_DEFAULT_ACTIVITY(stageId, templateId),
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stages"] });
      queryClient.invalidateQueries({ queryKey: ["project-board"] });
      toast.success("Stage template deleted successfully");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error) || "Failed to delete stage template");
    },
  });
};
