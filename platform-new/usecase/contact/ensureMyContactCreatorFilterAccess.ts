const ensureMyContactCreatorFilterAccess = async ({
  AuthorizationError,
  canReadAll,
  currentUser,
  requestedCreatorId,
  userModel,
  unauthorizedMessage,
}: any) => {
  if (canReadAll || !requestedCreatorId) {
    return;
  }

  if (requestedCreatorId === currentUser.id) {
    return;
  }

  const canAccessManagedUser = await userModel.isUserInManagerChain(
    requestedCreatorId,
    currentUser.id,
  );

  if (!canAccessManagedUser) {
    throw new AuthorizationError(unauthorizedMessage);
  }
};

export default ensureMyContactCreatorFilterAccess;
