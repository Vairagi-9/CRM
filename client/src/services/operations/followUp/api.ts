import { useQuery } from "@tanstack/react-query";
import { useAppSelector } from "@/store/hooks";
import { api } from "@/services/api";
import { followUpEndpoints, documentEndpoints } from "@/services/endpoints";

export interface FollowUpItem {
  id: string;
  contact_type: string;
  contact_id: string | null;
  reference_contact_id: string | null;
  contact_name: string | null;
  status: string;
  follow_up_date: string | null;
  next_follow_up_date: string | null;
  follow_up_type: string | null;
  closing_date: string | null;
  title: string | null;
  description: string | null;
  files: string[] | null;
  import_file_id: string | null;
  created_at: string;
  updated_at: string | null;
  created_by: string | null;
  created_by_name: string | null;
  updated_by: string | null;
  updated_by_name: string | null;
}

export interface FollowUpGroup {
  contact_id: string;
  contact_name: string | null;
  contact_type: string | null;
  follow_ups: FollowUpItem[];
}

export interface MyFollowUpsFilters {
  search?: string;
  created_by?: string;
  status?: string;
  contact_type?: string;
  follow_up_type?: string;
  follow_up_date?: string;
  next_follow_up_date?: string;
  closing_date?: string;
  created_at?: string;
  updated_at?: string;
  page?: number;
  limit?: number;
}

export interface MyFollowUpsResponse {
  success: boolean;
  data: FollowUpItem[] | FollowUpGroup[];
  message?: string;
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
}

const getCreatedAtTime = (followUp: FollowUpItem) => {
  const time = new Date(followUp.created_at ?? 0).getTime();
  return Number.isFinite(time) ? time : 0;
};

const isFollowUpGroup = (item: FollowUpItem | FollowUpGroup): item is FollowUpGroup =>
  Array.isArray((item as FollowUpGroup).follow_ups);

const normalizeFollowUps = (items: FollowUpItem[] | FollowUpGroup[]): FollowUpItem[] => {
  const followUps = items.flatMap((item) => {
    if (!isFollowUpGroup(item)) return [item];

    return item.follow_ups.map((followUp) => ({
      ...followUp,
      contact_id: followUp.contact_id ?? item.contact_id ?? null,
      contact_name: followUp.contact_name ?? item.contact_name ?? null,
      contact_type: followUp.contact_type ?? item.contact_type ?? "",
      reference_contact_id: followUp.reference_contact_id ?? item.contact_id ?? null,
    }));
  });

  return [...followUps].sort((a, b) => getCreatedAtTime(b) - getCreatedAtTime(a));
};

export const uploadFollowUpDocument = async (file: File): Promise<string> => {
  const { data: urlData } = await api.post<{ data: { uploadUrl: string; file_key: string } }>(
    documentEndpoints.GET_UPLOAD_URL,
    {
      file_name: file.name,
      file_type: file.type,
      file_size: file.size,
      usage: "follow_up_file",
    },
  );

  const { uploadUrl, file_key } = urlData.data;

  await fetch(uploadUrl, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type },
  });

  await api.post(documentEndpoints.COMPLETE_UPLOAD, {
    file_name: file.name,
    file_type: file.type,
    file_size: file.size,
    file_key,
    usage: "follow_up_file",
  });

  return file_key;
};

export const useGetMyFollowUpsQuery = (filters: MyFollowUpsFilters = {}) => {
  const currentUserId = useAppSelector((state) => state.auth.user?.id ?? "anonymous");
  const filterKey = JSON.stringify(filters);

  return useQuery({
    queryKey: ["follow-ups", "my", currentUserId, filterKey],
    queryFn: async () => {
      const params: Record<string, string | number> = {};
      if (filters.search?.trim()) params.search = filters.search.trim();
      if (filters.created_by) params.created_by = filters.created_by;
      if (filters.status) params.status = filters.status;
      if (filters.contact_type) params.contact_type = filters.contact_type;
      if (filters.follow_up_type) params.follow_up_type = filters.follow_up_type;
      if (filters.follow_up_date) params.follow_up_date = filters.follow_up_date;
      if (filters.next_follow_up_date) params.next_follow_up_date = filters.next_follow_up_date;
      if (filters.closing_date) params.closing_date = filters.closing_date;
      if (filters.created_at) params.created_at = filters.created_at;
      if (filters.updated_at) params.updated_at = filters.updated_at;
      if (filters.page) params.page = filters.page;
      if (filters.limit) params.limit = filters.limit;

      const { data } = await api.get<MyFollowUpsResponse>(
        followUpEndpoints.GET_MY_FOLLOW_UPS,
        { params },
      );

      return {
        followUps: normalizeFollowUps(data.data),
        pagination: data.meta?.pagination,
      };
    },
    staleTime: 30_000,
  });
};
