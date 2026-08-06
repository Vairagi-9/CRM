const transferFileContactsToLeadController = ({
  transferFileContactsToLeadUsecase,
  ApiResponseHandler,
  asyncHandler,
}: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const result = await transferFileContactsToLeadUsecase(
      Array.isArray(req.body.contact_ids) ? req.body.contact_ids : [],
      req.body.contact_type,
      req.currentUser,
      {
        accessibility: req.body.accessibility,
        assigned_users: req.body.assigned_users,
      },
    );

    return ApiResponseHandler.success(res, result, "Contacts transferred to leads successfully");
  });
};

export default transferFileContactsToLeadController;
