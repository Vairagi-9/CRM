import type { MyFollowUpsFilters } from "../../types/followUp.types";

const listMyFollowUpsUsecase = ({
  followUpModel,
  userModel,
  NotFoundError,
  getPaginationMeta,
}: any) => {
  const getCreatedAtTime = (followUp: any) => {
    const time = new Date(followUp?.created_at ?? 0).getTime();
    return Number.isFinite(time) ? time : 0;
  };

  return async (
    filters: MyFollowUpsFilters,
    currentUser: { id: string; role?: string; permissions?: string[] },
  ) => {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;

    let createdBy: string | undefined;

    if (filters.created_by) {
      const targetUser = await userModel.getUserById(filters.created_by);
      if (!targetUser) {
        throw new NotFoundError("User");
      }
      createdBy = filters.created_by;
    }

    const { followUps, total } = await followUpModel.listByUser({
      user_id: currentUser.id,
      userRole: currentUser.role,
      userPermissions: currentUser.permissions,
      search: filters.search,
      created_by: createdBy,
      status: filters.status,
      contact_type: filters.contact_type,
      follow_up_type: filters.follow_up_type,
      follow_up_date: filters.follow_up_date,
      next_follow_up_date: filters.next_follow_up_date,
      closing_date: filters.closing_date,
      created_at: filters.created_at,
      updated_at: filters.updated_at,
      page,
      limit,
    });

    const sortedFollowUps = [...followUps].sort(
      (a, b) => getCreatedAtTime(b) - getCreatedAtTime(a),
    );

    return {
      followUps: sortedFollowUps,
      pagination: getPaginationMeta(total, {
        page,
        limit,
        sortBy: "created_at",
        sortOrder: "desc",
      }),
    };
  };
};

export default listMyFollowUpsUsecase;
