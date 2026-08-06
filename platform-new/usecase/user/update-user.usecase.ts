const updateUserUsecase = ({ userModel, documentModel, deleteS3Object, NotFoundError, AuthorizationError, ValidationError, cacheDelByPattern, logger }: any) => {
  return async (params: any) => {
    const { id, currentUser, ...updates } = params;

    const existingUser = await userModel.getUserById(id);
    if (!existingUser) {
      throw new NotFoundError('User');
    }

    const isOwnProfile = currentUser.id === id;
    const permissions = currentUser?.permissions || [];
    const canUpdateUsers =
      permissions.includes('*') ||
      permissions.includes('user:update');
    if (!isOwnProfile && !canUpdateUsers) {
      throw new AuthorizationError('Insufficient permissions to update this user');
    }

    if (!canUpdateUsers) {
      if (updates.roleId || updates.roleName || updates.isActive !== undefined) {
        throw new AuthorizationError('Cannot modify role or account status');
      }
      if (Object.prototype.hasOwnProperty.call(updates, 'permissions')) {
        throw new AuthorizationError('Cannot modify permissions');
      }
      if (Object.prototype.hasOwnProperty.call(updates, 'managerId')) {
        throw new AuthorizationError('Cannot modify manager');
      }
    }

    if (updates.email && updates.email !== existingUser.email) {
      throw new ValidationError('Email cannot be changed directly');
    }

    if (Object.prototype.hasOwnProperty.call(updates, 'designation')) {
      updates.designation = String(updates.designation ?? '').trim() || null;
    }

    if (Object.prototype.hasOwnProperty.call(updates, 'phoneNumbers')) {
      updates.phoneNumbers = Array.isArray(updates.phoneNumbers)
        ? updates.phoneNumbers.map((phone: unknown) => String(phone).trim()).filter(Boolean)
        : [];
    }

    const targetRoleName = updates.roleName
      ? String(updates.roleName).trim().toLowerCase()
      : updates.roleId
        ? String((await userModel.getRoleNameById(updates.roleId)) || '').trim().toLowerCase()
        : String(existingUser.roleName || '').trim().toLowerCase();

    const isSuperAdmin =
      currentUser?.role === 'super_admin' ||
      permissions.includes('*');

    if (targetRoleName === 'super_admin' && !isSuperAdmin) {
      throw new AuthorizationError('Cannot assign super admin role');
    }

    if (targetRoleName === 'client') {
      if (Object.prototype.hasOwnProperty.call(updates, 'managerId') && updates.managerId) {
        throw new ValidationError('Client users cannot have a manager');
      }
      updates.managerId = null;
    }

    if (Object.prototype.hasOwnProperty.call(updates, 'managerId')) {
      if (!updates.managerId) {
        updates.managerId = null;
      } else {
        if (updates.managerId === id) {
          throw new ValidationError('A user cannot be their own manager');
        }

        const manager = await userModel.getUserById(updates.managerId);
        if (!manager || !manager.isActive) {
          throw new ValidationError('Selected manager is not available');
        }

        const createsCycle = await userModel.isManagerAssignmentCircular(
          id,
          updates.managerId,
        );

        if (createsCycle) {
          throw new ValidationError('Manager assignment would create a circular hierarchy');
        }
      }
    }

    const allowedPermissions = isSuperAdmin ? null : permissions;
    const updatedUser = await userModel.updateUser(id, updates, currentUser.id, allowedPermissions);

    if (updates.avatarUrl) {
      try {
        const extractKey = (value: string) => {
          if (!value || typeof value !== 'string') return null;
          if (value.startsWith('avatars/')) return value;
          if (!value.startsWith('http')) return null;
          try {
            const parsed = new URL(value);
            const key = parsed.pathname.replace(/^\/+/, '');
            return key.startsWith('avatars/') ? key : null;
          } catch {
            return null;
          }
        };

        const newAvatarKey = extractKey(updates.avatarUrl);
        if (newAvatarKey) {
          const documents = await documentModel.list({ uploaded_by: id, limit: 100, include_deleted: true });
          const avatarDocs = (documents?.documents ?? documents ?? []).filter(
            (doc: any) => doc?.file_path?.startsWith('avatars/')
          );

          const oldAvatars = avatarDocs.filter((doc: any) => doc.file_path !== newAvatarKey);
          await Promise.allSettled(
            oldAvatars.map(async (doc: any) => {
              await documentModel.markDeleted(doc.id);
              await deleteS3Object(doc.file_path);
            })
          );
        }
      } catch (error) {
        logger?.warn?.('Avatar cleanup failed', { userId: id, error });
      }
    }

    if (updates.avatarUrl && cacheDelByPattern) {
      await cacheDelByPattern('project:detail:*');
      await cacheDelByPattern('project:list:*');
    }

    if (updates.isActive === false) {
      await userModel.clearSessions(id);
      if (cacheDelByPattern) {
        await cacheDelByPattern(`session:${id}:*`);
      }
    }

    return updatedUser;
  };
};

export default updateUserUsecase;
