import {
  canReadCompanySalesTargets,
  canReadOwnSalesTargets,
  canReadTeamSalesTargets,
} from "./reportAccess.helpers";

const listSalesTargetSummaryUsecase = ({
  reportModel,
  getPaginationMeta,
  AuthorizationError,
}: any) => {
  const inferParentIds = (targets: any[]) => {
    const byKey = (value: any) => String(value ?? "");
    return targets.map((target) => {
      if (target.parent_id) return target;
      const periodType = String(target.period_type ?? "").toLowerCase();
      const expectedParent =
        periodType === "quarter"
          ? "year"
          : periodType === "month"
            ? "quarter"
            : periodType === "week"
              ? "month"
              : null;

      if (!expectedParent) return target;

      const candidates = targets.filter((parent) => {
        if (String(parent.period_type ?? "").toLowerCase() !== expectedParent) return false;
        if (byKey(parent.assigned_to_user_id) !== byKey(target.assigned_to_user_id)) return false;
        if (byKey(parent.report_year) !== byKey(target.report_year)) return false;
        if (!parent.start_date || !parent.end_date || !target.start_date || !target.end_date) return false;
        if (target.start_date < parent.start_date || target.end_date > parent.end_date) return false;
        if (
          periodType === "month" &&
          target.quarter_number != null &&
          Number(parent.quarter_number ?? 0) !== Number(target.quarter_number)
        ) {
          return false;
        }
        return true;
      });

      if (candidates.length === 1) {
        return { ...target, parent_id: candidates[0].id };
      }

      return target;
    });
  };

  return async (filters: any, currentUser: any) => {
    const canReadCompany = canReadCompanySalesTargets(currentUser);
    const canReadTeam = canReadTeamSalesTargets(currentUser);
    const canReadOwn = canReadOwnSalesTargets(currentUser);

    if (!canReadCompany && !canReadTeam && !canReadOwn) {
      throw new AuthorizationError("You are not allowed to view sales target summary");
    }

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const sortBy = filters.sortBy ?? "start_date";
    const sortOrder = filters.sortOrder ?? "desc";
    const result = canReadCompany
      ? await reportModel.listAllSalesTargetSummary({
          ...filters,
          page,
          limit,
          sortBy,
          sortOrder,
        })
      : canReadTeam
        ? await reportModel.listAllSalesTargetSummary({
            ...filters,
            related_user_id: currentUser.id,
            assigned_by_user_id: undefined,
            assigned_to_user_id: undefined,
            page,
            limit,
            sortBy,
            sortOrder,
          })
        : await reportModel.listAllSalesTargetSummary({
            ...filters,
            assigned_to_user_id: currentUser.id,
            page,
            limit,
            sortBy,
            sortOrder,
          });

    const targets = inferParentIds(result.targets ?? []);
    return {
      targets,
      pagination: getPaginationMeta(result.total, {
        page,
        limit,
        sortBy,
        sortOrder,
      }),
    };
  };
};

export default listSalesTargetSummaryUsecase;
