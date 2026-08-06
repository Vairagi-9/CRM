/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useEffect, useState, useCallback, useRef } from "react";
import { useWindowSize } from "usehooks-ts";
import { useSelector } from "react-redux";
import { useForm, useFieldArray, Controller, useWatch, type FieldPath } from "react-hook-form";
import {
  Building2,
  CheckSquare,
  Globe,
  Hash,
  Home,
  Mail,
  MapPin,
  Phone,
  Plus,
  Shield,
  Trash2,
  User,
} from "lucide-react";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import AsyncSelect, { type Option } from "@/components/common/AsyncSelect";
import { api } from "@/services/api";
import { userEndpoints } from "@/services/endpoints";
import {
  useCreateUserMutation,
  useGetUserByIdQuery,
  useUpdateUserMutation,
  type GetUsersResponse,
  type User as UserType,
} from "@/services/operations/userAPI";
import { useGetBackendPermissionsQuery } from "@/services/operations/permissionAPI";
import { INDIAN_STATES_AND_UTS } from "@/utils/indianStates";
import { validateIndianPhoneNumber } from "@/utils/validateIndianPhoneNumber";
import {
  PERMISSION_GROUPS,
  MODULE_PERMISSION_BY_GROUP,
  ROLE_OPTIONS,
  DEPT_OPTIONS,
  FORM_STEPS,
  defaultPermissions,
  getDefaultPermissionKeysForRole,
  getVisiblePermissionGroups,
  type FormValues,
  type PermissionGroup,
} from "@/pages/User/formConfig";

// ── Props ─────────────────────────────────────────────────────────────────────

interface UserFormProps {
  open: boolean;
  onClose: () => void;
  editUser?: UserType | null;
}


// ── Component ─────────────────────────────────────────────────────────────────

const UserForm: React.FC<UserFormProps> = ({ open, onClose, editUser }) => {
  const { width = 0 } = useWindowSize();
  const isMobile = width > 0 && width < 640;
  const authUser = useSelector((state: any) => state.auth.user);
  const rawAuthPermissions: string[] | null | undefined =
    useSelector((state: any) => state.auth.permissions ?? state.auth.user?.permissions);
  const authPermissions = React.useMemo<string[]>(
    () => rawAuthPermissions || [],
    [rawAuthPermissions],
  );
  const isSuperAdmin = authUser?.role === "super_admin";
  const hasPermission = (perm: string) => isSuperAdmin || authPermissions.includes("*") || authPermissions.includes(perm);
  const canAssignAllPermissions = isSuperAdmin || authPermissions.includes("*");
  const canManagePermissions = isSuperAdmin || hasPermission("user:update") || hasPermission("user:create");

  const isEdit = !!editUser;
  const [activeStep, setActiveStep] = useState(0);
  const initialRoleRef = React.useRef<string | null>(null);

  const handleClose = () => { setActiveStep(0); onClose(); };

  const createMutation = useCreateUserMutation();
  const updateMutation = useUpdateUserMutation();
  const isPending      = createMutation.isPending || updateMutation.isPending;
  const { data: backendPermNames } = useGetBackendPermissionsQuery();
  const backendPermissionSet = React.useMemo(
    () => new Set(backendPermNames ?? []),
    [backendPermNames],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    trigger,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    mode: "onBlur",
    defaultValues: {
      firstName: "", lastName: "", email: "", designation: "",
      roleName: "", department: "", isActive: true,
      phoneNumbers: [{ value: "" }],
      street: "", city: "", state: "", country: "", zipCode: "",
      managerId: "",
      permissions: defaultPermissions(),
    },
  });

  const { fields: phoneFields, append: appendPhone, remove: removePhone } =
    useFieldArray({ control, name: "phoneNumbers" });
  const phoneFieldNames = phoneFields.map((_, index) => `phoneNumbers.${index}.value` as const);
  const watchedManagerId = useWatch({ control, name: "managerId" });

  const watchedRoleForSteps = useWatch({ control, name: "roleName" });
  const watchedDept = useWatch({ control, name: "department" });
  const managerDetailQuery = useGetUserByIdQuery(watchedManagerId || null);
  const visibleSteps = (canManagePermissions || watchedRoleForSteps === "client") ? FORM_STEPS : FORM_STEPS.filter((s) => s.id !== "permissions");

  const autoFillRoleRef = React.useRef<string | null>(null);

  // Populate form when opening
  useEffect(() => {
    if (!open) return;
    if (editUser) {
      initialRoleRef.current = editUser.roleName ?? "";
      const perms = defaultPermissions();
      editUser.permissions.forEach((p) => { if (p in perms) perms[p] = true; });
      // Some backends don't persist `module:*` permissions consistently (or at all).
      // Keep module toggles in sync based on granted group permissions so edit mode
      // never shows a module as unselected when its permissions are present.
      PERMISSION_GROUPS.forEach((group) => {
        const modulePermission = MODULE_PERMISSION_BY_GROUP[group.key];
        if (!modulePermission) return;
        if (group.permissions.some((p) => perms[p])) perms[modulePermission] = true;
      });
      reset({
        firstName:    editUser.firstName,
        lastName:     editUser.lastName,
        email:        editUser.email,
        employeeId:   (editUser as any).employeeId ?? "",
        designation:  editUser.designation ?? "",
        roleName:     editUser.roleName ?? "",
        department:   editUser.department ?? "",
        isActive:     editUser.isActive,
        phoneNumbers: editUser.phoneNumbers?.length
          ? editUser.phoneNumbers.map((v) => ({ value: v }))
          : [{ value: "" }],
        street:  (editUser.address as any)?.street  ?? "",
        city:    (editUser.address as any)?.city    ?? "",
        state:   (editUser.address as any)?.state   ?? "",
        country: (editUser.address as any)?.country ?? "",
        zipCode: (editUser.address as any)?.zipCode ?? "",
        managerId: editUser.managerId ?? "",
        permissions: perms,
      });
    } else {
      initialRoleRef.current = null;
      reset({
        firstName: "", lastName: "", email: "", employeeId: "", designation: "",
        roleName: "", department: "", isActive: true,
        phoneNumbers: [{ value: "" }],
        street: "", city: "", state: "", country: "", zipCode: "",
        managerId: "",
        permissions: defaultPermissions(),
      });
    }
  }, [open, editUser, reset]);

  useEffect(() => {
    if (watchedRoleForSteps === "client") {
      setValue("managerId", "");
    }
  }, [setValue, watchedRoleForSteps]);

  // Validate step 1 before advancing — never submits the form
  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (activeStep === 0) {
      const fieldsToValidate: FieldPath<FormValues>[] = ["firstName", "lastName", "email", "roleName"];
      if (watchedRoleForSteps && watchedRoleForSteps !== "client") {
        fieldsToValidate.push("department", "managerId");
      }
      fieldsToValidate.push(...phoneFieldNames);
      trigger(fieldsToValidate).then((valid) => {
        if (valid && activeStep < visibleSteps.length - 1) setActiveStep((p) => p + 1);
      });
    } else if (activeStep === 1) {
      trigger(["street", "city", "state", "country", "zipCode"]).then((valid) => {
        if (valid && activeStep < visibleSteps.length - 1) setActiveStep((p) => p + 1);
      });
    } else if (activeStep < visibleSteps.length - 1) {
      setActiveStep((p) => p + 1);
    }
  };

  const handleFinalSubmit = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handleSubmit(onSubmit)();
  };

  const collectPermissions = (permissions: Record<string, boolean>, allowedKeys: string[]) =>
    allowedKeys.filter((key) => {
      if (!permissions[key]) return false;
      if (!key.startsWith("module:")) return true;

      const groupsForModule = PERMISSION_GROUPS.filter(
        (group) => MODULE_PERMISSION_BY_GROUP[group.key] === key,
      );
      if (groupsForModule.length === 0) return true;

      return groupsForModule.some((group) =>
        group.permissions.some((permission) => permissions[permission]),
      );
    });

  const onSubmit = (values: FormValues) => {
    const phones      = values.phoneNumbers.map((p) => p.value.trim()).filter(Boolean);
    const collectedPerms = collectPermissions(values.permissions, visiblePermissionKeys);
    const activePerms = backendPermissionSet.size > 0
      ? collectedPerms.filter((permission) => backendPermissionSet.has(permission))
      : collectedPerms;
    const addrFields  = { street: values.street, city: values.city, state: values.state, country: values.country, zipCode: values.zipCode };
    const hasAddress  = Object.values(addrFields).some((v) => v.trim());
    const address     = hasAddress
      ? Object.fromEntries(Object.entries(addrFields).filter(([, v]) => v.trim()))
      : undefined;

    if (isEdit && editUser) {
      const payload: Record<string, unknown> = {
        firstName:  values.firstName.trim(),
        lastName:   values.lastName.trim(),
        roleName:   values.roleName,
        isActive:   values.isActive,
      };
      if (values.department)           payload.department   = values.department;
      if (values.designation.trim())   payload.designation  = values.designation.trim();
      if (phones.length > 0)           payload.phoneNumbers = phones;
      if (address)                     payload.address      = address;
      if (canManagePermissions)        payload.permissions  = activePerms;
      payload.managerId = values.roleName === "client" ? null : values.managerId || null;

      updateMutation.mutate({ id: editUser.id, payload }, { onSuccess: handleClose });
    } else {
      const payload: Record<string, unknown> = {
        firstName: values.firstName.trim(),
        lastName:  values.lastName.trim(),
        email:     values.email.trim(),
        roleName:  values.roleName,
      };
      if (values.employeeId?.trim())   payload.employeeId   = values.employeeId.trim();
      if (values.department)           payload.department   = values.department;
      if (values.designation.trim())   payload.designation  = values.designation.trim();
      if (phones.length > 0)           payload.phoneNumbers = phones;
      if (address)                     payload.address      = address;
      if (canManagePermissions)        payload.permissions  = activePerms;
      if (values.roleName !== "client") {
        payload.managerId = values.managerId || null;
      }

      createMutation.mutate(payload as any, { onSuccess: handleClose });
    }
  };

  const loadManagerOptions = React.useCallback(
    async (inputValue: string): Promise<Option[]> => {
      const { data } = await api.get<GetUsersResponse>(userEndpoints.GET_USER_LIST, {
        params: {
          limit: 25,
          search: inputValue?.trim() || undefined,
          isActive: "true",
        },
      });

      return (data.data ?? [])
        .filter((user) => user.roleName !== "client")
        .filter((user) => !editUser || user.id !== editUser.id)
        .map((user) => ({
          value: user.id,
          label: `${user.fullName} (${user.email})`,
        }));
    },
    [editUser],
  );

  const loadRoleOptions = useCallback(async (inputValue: string): Promise<Option[]> => {
    const normalized = inputValue.trim().toLowerCase();
    const options = ROLE_OPTIONS
      .filter((o) => o.value !== "super_admin")
      .map((option) => ({ value: option.value, label: option.label }));

    if (!normalized) return options;
    return options.filter((option) =>
      option.label.toLowerCase().includes(normalized) || option.value.toLowerCase().includes(normalized),
    );
  }, []);

  const loadDepartmentOptions = useCallback(async (inputValue: string): Promise<Option[]> => {
    const normalized = inputValue.trim().toLowerCase();
    const options = DEPT_OPTIONS.map((option) => ({ value: option.value, label: option.label }));

    if (!normalized) return options;
    return options.filter((option) =>
      option.label.toLowerCase().includes(normalized) || option.value.toLowerCase().includes(normalized),
    );
  }, []);

  const loadStateOptions = useCallback(async (inputValue: string): Promise<Option[]> => {
    const normalized = inputValue.trim().toLowerCase();
    const options = INDIAN_STATES_AND_UTS.map((option) => ({ value: option.value, label: option.label }));

    if (!normalized) return options;
    return options.filter((option) =>
      option.label.toLowerCase().includes(normalized) || option.value.toLowerCase().includes(normalized),
    );
  }, []);

  // ── Step 1: Basic Info ──────────────────────────────────────────────────────

  const renderStep1 = () => (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label="First name" star
          placeholder="John"
          labelClassName="dark:text-white"
          startIcon={<User className="h-4 w-4 text-neutral-400" />}
          errors={errors.firstName}
          {...register("firstName", { required: "First name is required", minLength: { value: 2, message: "Min 2 characters" } })}
        />
        <Input
          label="Last name" star
          placeholder="Doe"
          labelClassName="dark:text-white"
          startIcon={<User className="h-4 w-4 text-neutral-400" />}
          errors={errors.lastName}
          {...register("lastName", { required: "Last name is required", minLength: { value: 2, message: "Min 2 characters" } })}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label="Email" star type="email"
          placeholder="john@example.com"
          labelClassName="dark:text-white"
          startIcon={<Mail className="h-4 w-4 text-neutral-400" />}
          errors={errors.email}
          disabled={isEdit}
          {...register("email", {
            required: "Email is required",
            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Invalid email" },
          })}
        />
        <Input
          label="Employee ID"
          placeholder="e.g. EMP-001"
          labelClassName="dark:text-white"
          startIcon={<Hash className="h-4 w-4 text-neutral-400" />}
          errors={(errors as any).employeeId}
          disabled={isEdit}
          {...register("employeeId")}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 grid-cols-1">
        <Input
          label="Designation"
          placeholder="e.g. Software Engineer"
          labelClassName="dark:text-white"
          startIcon={<Building2 className="h-4 w-4 text-neutral-400" />}
          {...register("designation")}
        />
      <div className="space-y-1">
        <label className="text-neutral-800 dark:text-white font-medium text-sm">Phone numbers</label>
        {phoneFields.map((field, i) => (
          <div key={field.id} className="flex gap-2">
            <Input
              startIcon={<Phone className="h-4 w-4 text-neutral-400" />}
              placeholder="+1234567890"
              className="flex-1"
              errors={errors.phoneNumbers?.[i]?.value}
              {...register(`phoneNumbers.${i}.value`, {
                validate: validateIndianPhoneNumber,
                onChange: (e) => {
                  e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
                }
              })}
            />
            {phoneFields.length > 1 && (
              <button type="button" onClick={() => removePhone(i)}
                className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
        <button type="button" onClick={() => appendPhone({ value: "" })}
          className="flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:text-brand-700 mt-1">
          <Plus className="h-3.5 w-3.5" /> Add phone
        </button>
      </div>
      </div>


      {watchedRoleForSteps !== "client" && (
        <div className="flex flex-col gap-1">
          <Controller
            control={control}
            name="managerId"
            rules={{
              validate: (value) =>
                !watchedRoleForSteps || watchedRoleForSteps === "client" || value
                  ? true
                  : "Manager is required",
            }}
            render={({ field }) => (
              <AsyncSelect
                label="Manager" star
                placeholder="Search and select manager"
                value={
                  watchedManagerId
                    ? {
                        value: watchedManagerId,
                        label:
                          editUser?.managerId === watchedManagerId
                            ? (editUser.managerName || editUser.managerEmail || watchedManagerId)
                            : (managerDetailQuery.data?.data?.fullName ||
                              managerDetailQuery.data?.data?.email ||
                              watchedManagerId),
                      }
                    : null
                }
                loadOptions={loadManagerOptions}
                menuPortalTarget={undefined}
                isClearable
                onChange={(selected) => {
                  const option = (selected as Option | null) ?? null;
                  field.onChange(option?.value ?? "");
                }}
                errors={errors.managerId as { message?: string } | undefined}
              />
            )}
          />
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <Controller
            control={control}
            name="roleName"
            rules={{ required: "Role is required" }}
            render={({ field }) => (
              <AsyncSelect
                label="Role" star
                placeholder="Search and select role"
                value={field.value ? { value: field.value, label: ROLE_OPTIONS.find((o) => o.value === field.value)?.label ?? field.value } : null}
                loadOptions={loadRoleOptions}
                menuPortalTarget={undefined}
                isClearable={false}
                onChange={(selected) => {
                  const option = (selected as Option | null) ?? null;
                  field.onChange(option?.value ?? "");
                }}
                errors={errors.roleName as { message?: string } | undefined}
              />
            )}
          />
        </div>
        {watchedRoleForSteps !== "client" && (
        <div className="flex flex-col gap-1">
          <Controller
            control={control}
            name="department"
            rules={{ required: watchedRoleForSteps !== "client" ? "Department is required" : false }}
            render={({ field }) => (
              <AsyncSelect
                label="Department" star
                placeholder="Search and select department"
                value={field.value ? { value: field.value, label: DEPT_OPTIONS.find((o) => o.value === field.value)?.label ?? field.value } : null}
                loadOptions={loadDepartmentOptions}
                menuPortalTarget={undefined}
                isClearable={false}
                onChange={(selected) => {
                  const option = (selected as Option | null) ?? null;
                  field.onChange(option?.value ?? "");
                }}
                errors={errors.department as { message?: string } | undefined}
              />
            )}
          />
        </div>
        )}
      </div>

    </div>
  );

  // ── Step 2: Address ─────────────────────────────────────────────────────────

  const renderStep2 = () => (
    <div className="space-y-5">
      <Input label="Street" labelClassName="dark:text-white" startIcon={<Home className="h-4 w-4 text-neutral-400" />} placeholder="123 Main St" errors={errors.street} {...register("street")} />
      <div className="grid gap-4 md:grid-cols-2">
        <Input label="City" labelClassName="dark:text-white" startIcon={<MapPin className="h-4 w-4 text-neutral-400" />} placeholder="Mumbai" errors={errors.city} {...register("city")} />
        <div className="flex flex-col gap-1">
          <Controller
            control={control}
            name="state"
            render={({ field }) => (
              <AsyncSelect
                label="State"
                placeholder="Search and select state"
                value={field.value ? { value: field.value, label: INDIAN_STATES_AND_UTS.find((s) => s.value === field.value)?.label ?? field.value } : null}
                loadOptions={loadStateOptions}
                // menuPortalTarget={undefined}
                isClearable
                onChange={(selected) => {
                  const option = (selected as Option | null) ?? null;
                  field.onChange(option?.value ?? "");
                }}
                errors={errors.state as { message?: string } | undefined}
              />
            )}
          />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Input label="Country" labelClassName="dark:text-white" startIcon={<Globe className="h-4 w-4 text-neutral-400" />} placeholder="India" errors={errors.country} {...register("country")} />
        <Input label="Zip code" labelClassName="dark:text-white" startIcon={<Hash className="h-4 w-4 text-neutral-400" />} placeholder="400001" errors={errors.zipCode} {...register("zipCode")} />
      </div>
    </div>
  );

  // ── Step 3: Permissions ─────────────────────────────────────────────────────

  // For super_admin: show ALL backend permissions (including report etc.)
  // For admin/user: show only permissions the current user can assign
  const targetRole = (watchedRoleForSteps ?? "").trim();
  const canAssignToRole = targetRole === "admin" || targetRole === "user" || targetRole === "client";

  const baseVisibleGroups = getVisiblePermissionGroups(watchedRoleForSteps, watchedDept);
  const alwaysVisibleGroupKeys = React.useMemo(() => new Set<string>(), []);
  const hiddenBackendPermissionKeys = React.useMemo(
    () => new Set(["contact:or:delete"]),
    [],
  );

  // Merge backend-only permissions (e.g. report:*) into existing groups or a misc group
  const mergedGroups: PermissionGroup[] = React.useMemo(() => {
    if (!backendPermNames || backendPermNames.length === 0) return baseVisibleGroups;
    const frontendKeys = new Set(PERMISSION_GROUPS.flatMap((g) => g.permissions));
    const moduleKeys = new Set(Object.values(MODULE_PERMISSION_BY_GROUP));
    const backendOnly = backendPermNames.filter(
      (n) =>
        !frontendKeys.has(n) &&
        !moduleKeys.has(n) &&
        n !== "module:dashboard" &&
        !hiddenBackendPermissionKeys.has(n),
    );
    const backendBackedGroups = baseVisibleGroups
      .map((group) => ({
        ...group,
        permissions: group.permissions.filter((permission) => backendPermissionSet.has(permission)),
      }))
      .filter((group) => group.permissions.length > 0);
    if (backendOnly.length === 0) return backendBackedGroups;
    return [
      ...backendBackedGroups,
      { key: "__backend_extra", label: "Additional Permissions", permissions: backendOnly },
    ];
  }, [baseVisibleGroups, backendPermNames, backendPermissionSet, hiddenBackendPermissionKeys]);

  const visibleGroups = React.useMemo(
    () =>
      canAssignAllPermissions
        ? mergedGroups
        : canAssignToRole
        ? mergedGroups
            .map((group) => ({
              ...group,
              permissions: group.permissions.filter((permission) => authPermissions.includes(permission)),
            }))
            .filter((group) => group.permissions.length > 0)
        : [],
    [canAssignAllPermissions, canAssignToRole, mergedGroups, authPermissions, alwaysVisibleGroupKeys],
  );

  const watchedPerms = useWatch({ control, name: "permissions" });

  const assignableModulePermissions = React.useMemo(() => {
    const modules = Array.from(
      new Set(
        visibleGroups
          .map((group) => MODULE_PERMISSION_BY_GROUP[group.key])
          .filter(Boolean),
      ),
    ) as string[];
    if (canAssignAllPermissions) return modules;
    return modules.filter((modulePermission) => {
      // const moduleGroup = visibleGroups.find(
      //   (group) => MODULE_PERMISSION_BY_GROUP[group.key] === modulePermission,
      // );
      if (authPermissions.includes(modulePermission)) return true;
      const groupsForModule = visibleGroups.filter(
        (group) => MODULE_PERMISSION_BY_GROUP[group.key] === modulePermission,
      );
      return groupsForModule.some((group) =>
        group.permissions.some((permission) => authPermissions.includes(permission)),
      );
    });
  }, [visibleGroups, canAssignAllPermissions, authPermissions]);

  const moduleSelectedSet = React.useMemo(
    () =>
      new Set(
        assignableModulePermissions.filter((permission) => watchedPerms?.[permission]),
      ),
    [assignableModulePermissions, watchedPerms],
  );

  // Selecting a detailed permission should reveal its module, but an empty
  // module can still be intentionally selected while the user is deciding.
  useEffect(() => {
    assignableModulePermissions.forEach((modulePermission) => {
      const groupsForModule = visibleGroups.filter(
        (group) => MODULE_PERMISSION_BY_GROUP[group.key] === modulePermission,
      );
      const hasAnyChecked = groupsForModule.some((group) =>
        group.permissions.some((p) => watchedPerms?.[p]),
      );
      if (hasAnyChecked && !watchedPerms?.[modulePermission]) {
        setValue(`permissions.${modulePermission}`, true);
        return;
      }
    });
  }, [watchedPerms, assignableModulePermissions, visibleGroups, setValue]);

  const filteredVisibleGroups = visibleGroups.filter((group) => {
    const modulePermission = MODULE_PERMISSION_BY_GROUP[group.key];
    if (!modulePermission) return true;
    return moduleSelectedSet.has(modulePermission);
  });

  const visiblePermissionKeys = [
    ...assignableModulePermissions,
    ...filteredVisibleGroups.flatMap((group) => group.permissions),
  ];

  useEffect(() => {
    if (isEdit) return;
    const role = (watchedRoleForSteps ?? "").trim();
    if (!role) {
      autoFillRoleRef.current = null;
      return;
    }

    const autoFillKey = `${role}:${watchedDept ?? ""}`;
    if (autoFillRoleRef.current === autoFillKey) return;
    autoFillRoleRef.current = autoFillKey;

    const defaultKeys = new Set(getDefaultPermissionKeysForRole(role));
    const allKnownPerms = [
      ...PERMISSION_GROUPS.flatMap((g) => g.permissions),
      ...(backendPermNames ?? []),
    ];
    allKnownPerms.forEach((perm) => {
      const shouldCheck = role === "super_admin" || defaultKeys.has(perm);
      setValue(`permissions.${perm}`, shouldCheck);
    });
  }, [
    watchedRoleForSteps,
    watchedDept,
    backendPermNames,
    setValue,
    isEdit,
  ]);

  const allPermKeys = visiblePermissionKeys;
  const allGranted = allPermKeys.length > 0 && allPermKeys.every((k) => watchedPerms?.[k]);

  const permGroupRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const permScrollRef = useRef<HTMLDivElement | null>(null);

  const scrollToGroup = useCallback((modulePermission: string) => {
    const group = visibleGroups.find((g) => MODULE_PERMISSION_BY_GROUP[g.key] === modulePermission);
    if (!group) return;
    const el = permGroupRefs.current[group.key];
    const container = permScrollRef.current;
    if (!el || !container) return;
    const containerTop = container.getBoundingClientRect().top;
    const elTop = el.getBoundingClientRect().top;
    container.scrollBy({ top: elTop - containerTop - 8, behavior: "smooth" });
  }, [visibleGroups]);

  const toggleAll = (checked: boolean) => {
    if (allPermKeys.length === 0) return;
    allPermKeys.forEach((k) => setValue(`permissions.${k}`, checked));
  };

  const toggleGroup = (group: PermissionGroup, checked: boolean) => {
    group.permissions.forEach((p) => setValue(`permissions.${p}`, checked));
  };

  const MODULE_LABELS: Record<string, string> = {
    "module:project": "Projects",
    "module:task": "Tasks",
    "module:activity": "Activities",
    "module:inventory": "Inventory",
    "module:ticket": "Tickets",
    "module:order": "Order",
    "module:stage": "Stages",
    "module:document": "Documents",
    "module:expense": "Expense",
    "module:contact": "Contacts",
    "module:company": "Companies",
    "module:invoice": "Invoices",
    "module:comment": "Comments",
    "module:report": "Reports",
    "module:announcement": "Announcements",
    "module:testing": "Testing",
    "module:user": "Users",
    "module:import-file": "Import File",
    "module:file-contact": "File Contact",
    "module:lead": "Lead Contact",
  };

  const renderStep3 = () => (
    <div className="flex flex-col gap-6">
      <div className="relative overflow-hidden rounded-2xl border border-brand-200 bg-gradient-to-r from-brand-50 to-white px-5 py-4 shadow-sm dark:border-brand-900/50 dark:from-brand-950/40 dark:to-neutral-900">
        <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-brand-900 dark:text-brand-100">
              <Shield className="h-4 w-4 text-brand-500" /> Master Access Control
            </h3>
            <p className="mt-1 text-xs text-brand-700/80 dark:text-brand-300/70">
              Grant or revoke all assignable permissions for this user in one click.
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggleAll(!allGranted)}
            className={`flex h-10 min-w-[140px] items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
              allGranted
                ? "bg-brand-500 text-white shadow-md shadow-brand-500/20 hover:bg-brand-600"
                : "border border-neutral-200 bg-white text-neutral-700 shadow-sm hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
            }`}
          >
            {allGranted ? <CheckSquare className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
            {allGranted ? "All Granted" : "Grant All"}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        {assignableModulePermissions.length > 0 && (
          <div className="space-y-3 md:w-1/3 flex-shrink-0">
            <h3 className="flex items-center gap-2 px-1 text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-neutral-100 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">1</span>
              Enable Modules
            </h3>
            <div className="flex flex-col gap-2 max-h-[400px] overflow-y-auto pr-2 hide-scrollbar">
              {assignableModulePermissions.map((permission) => (
                <Controller
                  key={permission}
                  control={control}
                  name={`permissions.${permission}`}
                  render={({ field }) => (
                    <div
                      className={`group relative flex cursor-default items-center justify-between overflow-hidden rounded-xl border p-5 transition-all duration-200 ${
                        field.value
                          ? "border-brand-500 bg-brand-50 dark:border-brand-500/50 dark:bg-brand-500/10"
                          : "border-neutral-200 bg-white hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
                      }`}
                    >
                      <button
                        type="button"
                        className={`text-left text-sm font-medium transition-colors flex-1 ${
                          field.value ? "text-brand-700 dark:text-brand-300" : "text-neutral-700 group-hover:text-neutral-900 dark:text-neutral-300 dark:group-hover:text-white"
                        }`}
                        onClick={() => {
                          if (field.value) scrollToGroup(permission);
                        }}
                      >
                        {MODULE_LABELS[permission] ?? permission.replace("module:", "")}
                      </button>
                      <div
                        role="checkbox"
                        aria-checked={Boolean(field.value)}
                        tabIndex={0}
                        onClick={() => {
                          const checked = !field.value;
                          field.onChange(checked);
                          if (checked) {
                            setTimeout(() => scrollToGroup(permission), 50);
                          } else {
                            visibleGroups
                              .filter((group) => MODULE_PERMISSION_BY_GROUP[group.key] === permission)
                              .forEach((group) => {
                                group.permissions.forEach((p) => setValue(`permissions.${p}`, false));
                              });
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === " " || e.key === "Enter") {
                            e.preventDefault();
                            const checked = !field.value;
                            field.onChange(checked);
                            if (checked) setTimeout(() => scrollToGroup(permission), 50);
                            else {
                              visibleGroups
                                .filter((group) => MODULE_PERMISSION_BY_GROUP[group.key] === permission)
                                .forEach((group) => {
                                  group.permissions.forEach((p) => setValue(`permissions.${p}`, false));
                                });
                            }
                          }
                        }}
                        className={`flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border transition-all duration-300 ${
                          field.value
                            ? "scale-110 border-brand-500 bg-brand-500 text-white"
                            : "border-neutral-300 bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-800"
                        }`}
                      >
                        {field.value && <CheckSquare className="h-3 w-3" />}
                      </div>
                    </div>
                  )}
                />
              ))}
            </div>
          </div>
        )}

        <div className="flex-1 space-y-3">
          <h3 className="flex items-center gap-2 px-1 text-sm font-semibold text-neutral-800 dark:text-neutral-200">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-neutral-100 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">2</span>
            Fine-tune Permissions
          </h3>
          
          <div ref={permScrollRef} className="max-h-[400px] overflow-y-auto pr-2 hide-scrollbar">
            {filteredVisibleGroups.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-10 text-center dark:border-neutral-800 dark:bg-neutral-900/50">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800">
                  <Shield className="h-6 w-6 text-neutral-400" />
                </div>
                <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">No modules selected</p>
                <p className="mt-1 max-w-[250px] text-xs text-neutral-500">
                  Enable at least one module on the left to configure detailed access here.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 grid-cols-1">
                {filteredVisibleGroups.map((group) => {
                  const groupKeys = group.permissions;
                  const groupAll  = groupKeys.every((k) => watchedPerms?.[k]);
                  return (
                    <div
                      key={group.key}
                      ref={(el) => { permGroupRefs.current[group.key] = el; }}
                      className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900"
                    >
                      <div className="flex items-center justify-between border-b border-neutral-100 bg-neutral-50/50 px-4 py-3 dark:border-neutral-800/50 dark:bg-neutral-900/50">
                        <div>
                          <h4 className="text-sm font-bold text-neutral-800 dark:text-neutral-100">{group.label}</h4>
                          <p className="text-[11px] text-neutral-500">
                            {group.permissions.length} specific rules
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleGroup(group, !groupAll)}
                          className={`text-xs font-semibold hover:underline ${
                            groupAll ? "text-brand-600 dark:text-brand-400" : "text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-300"
                          }`}
                        >
                          {groupAll ? "Deselect All" : "Select All"}
                        </button>
                      </div>
                      
                      <div className="flex flex-col p-2">
                        {group.permissions.map((permission) => (
                          <Controller
                            key={permission}
                            control={control}
                            name={`permissions.${permission}`}
                            render={({ field }) => {
                              const labelRaw = permission.includes(":") ? permission.split(":").slice(1).join(" ") : permission;
                              const labelCapitalized = labelRaw.charAt(0).toUpperCase() + labelRaw.slice(1);
                              return (
                                <label className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                                  <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                                    {labelCapitalized}
                                  </span>
                                  <div className="relative inline-flex items-center">
                                    <input
                                      type="checkbox"
                                      className="peer sr-only"
                                      checked={Boolean(field.value)}
                                      onChange={(e) => field.onChange(e.target.checked)}
                                    />
                                    <div className="h-5 w-9 rounded-full bg-neutral-200 after:absolute after:left-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-brand-500 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none dark:border-neutral-600 dark:bg-neutral-700"></div>
                                  </div>
                                </label>
                              );
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  // ── Modal ───────────────────────────────────────────────────────────────────

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/20 dark:bg-black/60 backdrop-blur-sm px-4 py-8" role="dialog" aria-modal="true">
      <div className={`w-full max-w-3xl rounded-2xl card text-sm shadow-2xl ${isMobile ? "px-4 py-4 h-full overflow-y-auto rounded-none" : "px-6 py-6"}`}>

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-white">
              {isEdit ? "Edit user" : "Add new user"}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Step {activeStep + 1} of {visibleSteps.length}
            </p>
          </div>
          <Button variant="outline" onClick={handleClose} className="shadow-none text-xs font-semibold">
            Cancel
          </Button>
        </div>

        {/* Progress stepper */}
        <div className="mt-6 flex items-start px-4">
          {visibleSteps.map((step, index) => {
            const showLabel = !isMobile;
            const isActive = index === activeStep;
            const isDone   = index < activeStep;
            const isLast   = index === visibleSteps.length - 1;
            return (
              <React.Fragment key={step.id}>
                <div className="flex flex-col items-center text-center">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center border-2 font-semibold text-sm mb-1.5 transition-all ${
                    isDone || isActive
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-400"
                  }`}>
                    {isDone ? "✓" : index + 1}
                  </div>
                  {showLabel && (
                  <p className={`text-[11px] font-semibold whitespace-nowrap ${
                    isActive || isDone ? "text-brand-700 dark:text-white" : "text-neutral-400 dark:text-neutral-500"
                  }`}>
                    {step.title}
                  </p>
                  )}
                </div>
                {!isLast && (
                  <div className="flex-1 mt-[18px] mx-2 h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-brand-600 transition-all duration-500"
                      style={{ width: isDone ? "100%" : "0%" }}
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Step content */}
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="mt-6 space-y-5">
            {activeStep === 0 && renderStep1()}
            {activeStep === 1 && renderStep2()}
            {activeStep === 2 && renderStep3()}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {activeStep < visibleSteps.length - 1 ? "Fill required fields to continue" : "Review and submit"}
            </p>
            <div className="flex gap-2">
              {activeStep > 0 && (
                <Button type="button" variant="outline" onClick={() => setActiveStep((p) => p - 1)} className="text-xs font-semibold">
                  Back
                </Button>
              )}
              {activeStep < visibleSteps.length - 1 ? (
                <Button type="button" onClick={handleNext} className="text-xs font-semibold">
                  Next
                </Button>
              ) : (
                <Button type="button" disabled={isPending} onClick={handleFinalSubmit} className="text-xs font-semibold">
                  {isPending ? (isEdit ? "Saving..." : "Creating...") : (isEdit ? "Save changes" : "Create User")}
                </Button>
              )}
            </div>
          </div>
        </form>

      </div>
    </div>
  );
};

export default UserForm;
