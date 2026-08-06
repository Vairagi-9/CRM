const listAssignableUsersUsecase = ({ taskModel, logger }: any) => {
  return async () => {
    const users = await taskModel.listAssignableUsers();
    logger.info('Assignable users fetched', { count: users.length });
    return users;
  };
};

export default listAssignableUsersUsecase;
