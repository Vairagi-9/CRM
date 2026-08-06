const validateTaskAssigneeUsecase = ({ userModel, ValidationError }: any) => {
  return async (assigneeUserId?: string | null) => {
    const normalizedUserId = typeof assigneeUserId === 'string' ? assigneeUserId.trim() : '';

    if (!normalizedUserId) {
      return null;
    }

    const assignee = await userModel.findForAuth(normalizedUserId);

    if (!assignee || !assignee.is_active) {
      throw new ValidationError('assigned_to user does not exist or is inactive');
    }

    if (assignee.role === 'client') {
      throw new ValidationError('assigned_to must be an active internal user');
    }

    return assignee;
  };
};

export default validateTaskAssigneeUsecase;
