const createUserUsecase = ({ userModel, AuthModel, generateVerificationToken, storeVerificationToken, generateVerificationLink, sendEmail, emailTemplates, AuthorizationError, ValidationError, logger }: any) => {
  return async (params: any): Promise<any> => {
    const { currentUser, ...userData } = params;

    const permissions = currentUser?.permissions || [];
    const canCreateUsers =
      permissions.includes('*') ||
      permissions.includes('user:create');

    if (!canCreateUsers) {
      throw new AuthorizationError('Insufficient permissions to create users');
    }

    const isSuperAdmin =
      currentUser?.role === 'super_admin' ||
      permissions.includes('*');

    const resolvedRoleName = userData.roleName
      ? String(userData.roleName).trim().toLowerCase()
      : userData.roleId
        ? String((await userModel.getRoleNameById(userData.roleId)) || '').trim().toLowerCase()
        : '';

    if (resolvedRoleName === 'super_admin' && !isSuperAdmin) {
      throw new AuthorizationError('Cannot assign super admin role');
    }

    if (resolvedRoleName === 'client') {
      userData.managerId = null;
    }

    if (userData.managerId) {
      const manager = await userModel.getUserById(userData.managerId);
      if (!manager || !manager.isActive) {
        throw new ValidationError('Selected manager is not available');
      }
    }

    if (userData.employeeId) {
      const existingUser = await userModel.findByEmployeeId(userData.employeeId);
      if (existingUser) {
        throw new ValidationError('this employee id already exists');
      }
    }

    const allowedPermissions = isSuperAdmin ? null : permissions;

    const user = await userModel.createUser({
      ...userData,
      isActive: false,
      password: null,
    }, currentUser.id, allowedPermissions);

    const verificationToken = generateVerificationToken();
    await storeVerificationToken(user.id, user.email, verificationToken);

    const expiryDate = new Date();
    expiryDate.setHours(expiryDate.getHours() + 24);
    await AuthModel.setVerificationToken(user.id, verificationToken, expiryDate);

    const baseUrl = process.env.FRONTEND_URL as string;
    const verificationLink = generateVerificationLink(verificationToken, baseUrl);

    sendEmail({
      to: user.email,
      subject: emailTemplates.welcomeEmail(user.firstName, verificationLink).subject,
      html: emailTemplates.welcomeEmail(user.firstName, verificationLink).html,
    }).catch((err: any) => logger.error('Failed to send verification email', { error: err?.message }));

    return {
      ...user,
      message: 'User created successfully. Verification email sent.',
    };
  };
};

export default createUserUsecase;
