import {
  canReadCompanySalesTargets,
  canReadOwnSalesTargets,
  canReadTeamSalesTargets,
} from "./reportAccess.helpers";

const listSalesTargetsUsecase = ({
  reportModel,
  getPaginationMeta,
  AuthorizationError,
}: any) => {
  return async (filters: any, currentUser: any) => {
    const canReadCompany = canReadCompanySalesTargets(currentUser);
    const canReadTeam = canReadTeamSalesTargets(currentUser);
    const canReadOwn = canReadOwnSalesTargets(currentUser);

    if (!canReadCompany && !canReadTeam && !canReadOwn) {
      throw new AuthorizationError("You are not allowed to view sales targets");
    }

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const sortBy = filters.sortBy ?? "start_date";
    const sortOrder = filters.sortOrder ?? "desc";
    const result = canReadCompany
      ? await reportModel.listAllSalesTargets({
          ...filters,
          page,
          limit,
          sortBy,
          sortOrder,
        })
      : canReadTeam
        ? await reportModel.listAllSalesTargets({
            ...filters,
            related_user_id: currentUser.id,
            assigned_by_user_id: undefined,
            assigned_to_user_id: undefined,
            page,
            limit,
            sortBy,
            sortOrder,
          })
        : await reportModel.listAllSalesTargets({
            ...filters,
            assigned_to_user_id: currentUser.id,
            page,
            limit,
            sortBy,
            sortOrder,
          });

    return {
      targets: result.targets,
      pagination: getPaginationMeta(result.total, {
        page,
        limit,
        sortBy,
        sortOrder,
      }),
    };
  };
};

export default listSalesTargetsUsecase;
