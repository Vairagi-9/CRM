const listCreatedByMeUsecase = ({ activityModel, getPaginationParams, getPaginationMeta, logger }: any) => {
  return async (userId: string, filters: any) => {
    logger.info('Listing activities created by user', { userId, filters: { ...filters, search: filters.search ? '[REDACTED]' : undefined } });

    // STEP 1: Validate user ID
    if (!userId) {
      throw new Error('User ID is required');
    }

    // STEP 2: Extract and validate pagination params using common utility (platform-new pattern)
    const paginationParams = getPaginationParams(filters);
    
    // STEP 3: Merge pagination with filters (platform folder pattern)
    const queryFilters = {
      ...filters,
      page: paginationParams.page,
      limit: paginationParams.limit,
      sortBy: paginationParams.sortBy,
      sortOrder: paginationParams.sortOrder,
    };

    // STEP 4: Fetch activities created by user from database (platform folder pattern)
    const { data: activities, total } = await activityModel.listCreatedByUser(
      userId,
      queryFilters
    );

    // STEP 5: Calculate pagination details using common utility (platform-new pattern)
    const pagination = getPaginationMeta(total, paginationParams);

    logger.info('Activities created by user retrieved', { 
      userId, 
      total, 
      returned: activities.length 
    });

    // STEP 6: Return in standard format (platform folder pattern)
    return {
      data: activities,
      meta: pagination,
    };
  };
};

export default listCreatedByMeUsecase;
