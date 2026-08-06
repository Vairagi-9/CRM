const getProfileUsecase = ({ userModel, NotFoundError }: any) => {
  return async ({ currentUser }: any) => {
    const user = await userModel.getUserById(currentUser.id);
    if (!user) {
      throw new NotFoundError('User');
    }
    return user;
  };
};

export default getProfileUsecase;
