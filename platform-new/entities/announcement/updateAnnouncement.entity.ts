import { body } from 'express-validator';
import {
  AnnouncementAudienceMatchType,
  AnnouncementPriority,
  AnnouncementVisibilityType,
  Department,
  UserRole,
} from '../../enums';

const ALLOWED_VISIBILITY_TYPES: string[] = [
  AnnouncementVisibilityType.ALL,
  AnnouncementVisibilityType.TARGETED,
];
const ALLOWED_PRIORITIES: string[] = [
  AnnouncementPriority.LOW,
  AnnouncementPriority.NORMAL,
  AnnouncementPriority.HIGH,
];
const ALLOWED_AUDIENCE_ROLES: string[] = [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.USER];
const ALLOWED_AUDIENCE_DEPARTMENTS: string[] = [
  Department.SALES,
  Department.INSTALLATION,
  Department.TECHNICAL,
  Department.AFTER_SALES_SUPPORT,
  Department.ACCOUNT_FINANCE,
  Department.MANAGEMENT,
  Department.OTHER,
];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const updateAnnouncementEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: 'title',
        nullable: true,
        minLength: 3,
        maxLength: 255,
        message: 'title must be between 3 and 255 characters',
        isHTML: true,
      },
      {
        name: 'content',
        nullable: true,
        minLength: 3,
        maxLength: 10000,
        message: 'content must be between 3 and 10000 characters',
        isHTML: true,
      },
      {
        name: 'visibility_type',
        nullable: true,
        message: 'visibility_type must be either all or targeted',
        customValidators: [
          (value: string) => {
            if (value && !ALLOWED_VISIBILITY_TYPES.includes(String(value).trim().toLowerCase())) {
              throw new Error('visibility_type must be either all or targeted');
            }
            return true;
          },
        ],
      },
      {
        name: 'priority',
        nullable: true,
        message: 'priority must be low, normal, or high',
        customValidators: [
          (value: string) => {
            if (value && !ALLOWED_PRIORITIES.includes(String(value).trim().toLowerCase())) {
              throw new Error('priority must be low, normal, or high');
            }
            return true;
          },
        ],
      },
      {
        name: 'starts_at',
        nullable: true,
        message: 'starts_at must be a valid ISO date',
        customValidators: [
          (value: string) => {
            if (value && Number.isNaN(new Date(value).getTime())) {
              throw new Error('starts_at must be a valid ISO date');
            }
            return true;
          },
        ],
      },
      {
        name: 'expires_at',
        nullable: true,
        message: 'expires_at must be a valid ISO date',
        customValidators: [
          (value: string) => {
            if (value && Number.isNaN(new Date(value).getTime())) {
              throw new Error('expires_at must be a valid ISO date');
            }
            return true;
          },
        ],
      },
    ],
    validations,
  );

  ExpressValidator.arrayValidator(
    [
      {
        name: 'files',
        nullable: true,
        message: 'files must be an array of non-empty strings',
        customValidators: [
          (value: unknown[]) => {
            if (!Array.isArray(value)) {
              throw new Error('files must be an array');
            }

            const normalized = value.map((item) => String(item ?? '').trim());
            if (normalized.some((item) => !item)) {
              throw new Error('files must contain only non-empty strings');
            }

            if (new Set(normalized).size !== normalized.length) {
              throw new Error('files must not contain duplicates');
            }

            return true;
          },
        ],
      },
    ],
    validations,
  );

  validations.push(
    body('audience')
      .optional()
      .custom((value) => {
        if (value === undefined || value === null) {
          return true;
        }

        if (typeof value !== 'object' || Array.isArray(value)) {
          throw new Error('audience must be an object');
        }

        const matchType = value.match_type == null
          ? AnnouncementAudienceMatchType.ALL
          : String(value.match_type).trim().toLowerCase();
        if (matchType !== AnnouncementAudienceMatchType.ALL) {
          throw new Error('audience.match_type must be all');
        }

        if (value.roles !== undefined) {
          if (!Array.isArray(value.roles)) {
            throw new Error('audience.roles must be an array');
          }
          const normalizedRoles = value.roles
            .map((role: unknown) => String(role ?? '').trim().toLowerCase())
            .filter(Boolean);
          if (new Set(normalizedRoles).size !== normalizedRoles.length) {
            throw new Error('audience.roles must not contain duplicates');
          }
          if (normalizedRoles.some((role: string) => !ALLOWED_AUDIENCE_ROLES.includes(role))) {
            throw new Error('audience.roles contains an invalid role');
          }
        }

        if (value.departments !== undefined) {
          if (!Array.isArray(value.departments)) {
            throw new Error('audience.departments must be an array');
          }
          const normalizedDepartments = value.departments
            .map((department: unknown) => String(department ?? '').trim().toLowerCase())
            .filter(Boolean);
          if (new Set(normalizedDepartments).size !== normalizedDepartments.length) {
            throw new Error('audience.departments must not contain duplicates');
          }
          if (normalizedDepartments.some((department: string) => !ALLOWED_AUDIENCE_DEPARTMENTS.includes(department))) {
            throw new Error('audience.departments contains an invalid department');
          }
        }

        if (value.user_ids !== undefined) {
          if (!Array.isArray(value.user_ids)) {
            throw new Error('audience.user_ids must be an array');
          }
          const normalizedUserIds = value.user_ids
            .map((userId: unknown) => String(userId ?? '').trim())
            .filter(Boolean);
          if (new Set(normalizedUserIds).size !== normalizedUserIds.length) {
            throw new Error('audience.user_ids must not contain duplicates');
          }
          if (normalizedUserIds.some((userId: string) => !UUID_REGEX.test(userId))) {
            throw new Error('audience.user_ids contains an invalid UUID');
          }
        }

        return true;
      }),
  );

  validations.push(
    body().custom((value) => {
      const visibilityType = String(value?.visibility_type || AnnouncementVisibilityType.ALL).trim().toLowerCase();
      const startsAt = value?.starts_at ? new Date(value.starts_at) : null;
      const expiresAt = value?.expires_at ? new Date(value.expires_at) : null;

      if (
        visibilityType === AnnouncementVisibilityType.TARGETED
        && Object.prototype.hasOwnProperty.call(value || {}, 'visibility_type')
        && (!value?.audience
          || (
            (!Array.isArray(value.audience.roles) || value.audience.roles.length === 0)
            && (!Array.isArray(value.audience.departments) || value.audience.departments.length === 0)
            && (!Array.isArray(value.audience.user_ids) || value.audience.user_ids.length === 0)
          ))
      ) {
        throw new Error('Targeted announcements must include at least one audience filter');
      }

      if (
        startsAt
        && expiresAt
        && !Number.isNaN(startsAt.getTime())
        && !Number.isNaN(expiresAt.getTime())
        && expiresAt < startsAt
      ) {
        throw new Error('expires_at cannot be earlier than starts_at');
      }

      return true;
    }),
  );

  return validations;
};

export default updateAnnouncementEntity;
