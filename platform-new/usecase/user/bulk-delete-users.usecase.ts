const bulkDeleteUsersUsecase = ({ userModel, AuthorizationError }: any) => {
  return async ({ ids, currentUser }: any) => {
    const permissions = currentUser?.permissions || [];
    const canDeleteUsers =
      permissions.includes('*') ||
      permissions.includes('user:delete');

    if (!canDeleteUsers) {
      throw new AuthorizationError('Insufficient permissions to delete users');
    }

    if (ids.includes(currentUser.id)) {
      throw new AuthorizationError('Cannot delete your own account');
    }

    const result = await userModel.bulkDeleteUsers(ids);

    const failedDetails = result.failed.map((id: string) => ({
      id,
      message: 'Failed to delete user',
    }));

    return {
      success: result.failed.length === 0,
      message: `Successfully deleted ${result.success.length} users. ${result.failed.length} failed.`,
      processedCount: result.success.length,
      failed: failedDetails.length > 0 ? failedDetails : undefined,
    };
  };
};

export default bulkDeleteUsersUsecase;
