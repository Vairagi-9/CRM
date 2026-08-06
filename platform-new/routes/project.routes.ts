import { Router } from "express";
import { authenticate, validate, isAuthorizedAny, projectImportLimiter } from "../middleware";
import { handleProjectImportUpload } from "../utils/projectImportUpload";
import {
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
  listProjects,
  listProjectOptions,
  getProjectBoard,
  getProjectProgress,
  getProjectTimeline,
  getProjectFiles,
  getProjectsByStage,
  assignUsers,
  unassignUser,
  getProjectAssignees,
  changeProjectStage,
  reopenProjectStage,
  updateProjectStagePlans,
  importProjects,
  listProjectTypes,
  listProjectSubtypes,
} from "../controller/project";
import {
  createProjectEntity,
  updateProjectEntity,
  projectIdEntity,
  stageIdEntity,
  projectFiltersEntity,
  assignUsersEntity,
  assigneeUserIdEntity,
  changeProjectStageEntity,
  stagePlansEntity,
  projectTypeIdEntity,
  reopenProjectStageEntity,
} from "../entities/project";

const router = Router();
const PROJECT_READ_PERMISSIONS = [
  "project:create",
  "project:read:all",
  "project:read:assigned",
  "project:read:own",
  "project:update:all",
  "project:update:assigned",
  "project:update:own",
];

router.use(authenticate);

// Root project types used by the project create/edit dropdown.
router.get(
  "/types",
  isAuthorizedAny(PROJECT_READ_PERMISSIONS),
  listProjectTypes,
);

// Child subtypes for the selected project type.
router.get(
  "/types/:id/subtypes",
  isAuthorizedAny(PROJECT_READ_PERMISSIONS),
  validate(projectTypeIdEntity),
  listProjectSubtypes,
);

// Lightweight lookup for async project selectors.
router.get(
  "/options",
  validate(projectFiltersEntity),
  listProjectOptions,
);

// Main project listing with filters, search, sorting, and pagination.
router.get(
  "/",
  isAuthorizedAny([
    "project:read:all",
    "project:read:assigned",
    "project:read:own",
  ]),
  validate(projectFiltersEntity),
  listProjects,
);

// Stage board data for the kanban-style project view.
router.get(
  "/board",
  isAuthorizedAny([
    "project:read:all",
    "project:read:assigned",
    "project:read:own",
  ]),
  validate(projectFiltersEntity),
  getProjectBoard,
);

// Small progress summary used on the project detail page.
router.get(
  "/:id/progress",
  isAuthorizedAny([
    "project:read:all",
    "project:read:assigned",
    "project:read:own",
  ]),
  validate(projectIdEntity),
  getProjectProgress,
);

// Full stage timeline state for timeline UI and stage-planning form.
router.get(
  "/:id/timeline",
  isAuthorizedAny([
    "project:read:all",
    "project:read:assigned",
    "project:read:own",
  ]),
  validate(projectIdEntity),
  getProjectTimeline,
);

// Signed download URLs for all files attached to one project.
router.get(
  "/:id/files",
  isAuthorizedAny([
    "project:read:all",
    "project:read:assigned",
    "project:read:own",
  ]),
  validate(projectIdEntity),
  getProjectFiles,
);

// Projects for one specific stage, mainly for stage-wise views.
router.get(
  "/stage/:stageId",
  isAuthorizedAny([
    "project:read:all",
    "project:read:assigned",
    "project:read:own",
  ]),
  validate([...stageIdEntity, ...projectFiltersEntity]),
  getProjectsByStage,
);

// Create a new project and place it in the first active stage automatically.
router.post(
  "/",
  isAuthorizedAny(["project:create"]),
  validate(createProjectEntity),
  createProject,
);

// Bulk import projects from CSV/XLSX.
router.post(
  "/import",
  isAuthorizedAny(["project:create"]),
  projectImportLimiter,
  handleProjectImportUpload,
  importProjects,
);

// Single project detail with company, contacts, assignees, and timeline data.
router.get(
  "/:id",
  isAuthorizedAny([
    "project:read:all",
    "project:read:assigned",
    "project:read:own",
  ]),
  validate(projectIdEntity),
  getProjectById,
);

// General project update for non-stage fields.
router.put(
  "/:id",
  isAuthorizedAny([
    "project:update:all",
    "project:update:assigned",
    "project:update:own",
  ]),
  validate([...projectIdEntity, ...updateProjectEntity]),
  updateProject,
);

// Move a project to another stage and update timeline history.
router.put(
  "/:id/stage",
  isAuthorizedAny(["project:change-stage"]),
  validate([...projectIdEntity, ...changeProjectStageEntity]),
  changeProjectStage,
);

// Reopen a completed project stage with a required reason.
router.post(
  "/:id/reopen-stage",
  isAuthorizedAny(["project:reopen-stage"]),
  validate([...projectIdEntity, ...reopenProjectStageEntity]),
  reopenProjectStage,
);

// Save expected dates for current and future stages in one go.
router.put(
  "/:id/stage-plans",
  isAuthorizedAny(["project:update-stage-plans"]),
  validate([...projectIdEntity, ...stagePlansEntity]),
  updateProjectStagePlans,
);

// Soft delete a project.
router.delete(
  "/:id",
  isAuthorizedAny(["project:delete"]),
  validate(projectIdEntity),
  deleteProject,
);

// Get the users currently assigned to a project.
router.get(
  "/:id/assign",
  isAuthorizedAny([
    "project:read:all",
    "project:read:assigned",
    "project:read:own",
  ]),
  validate(projectIdEntity),
  getProjectAssignees,
);

// Assign one or more users to a project.
router.post(
  "/:id/assign",
  isAuthorizedAny(["project:assign"]),
  validate(assignUsersEntity),
  assignUsers,
);

// Remove one assigned user from a project.
router.put(
  "/:id/unassign/:userId",
  isAuthorizedAny(["project:unassign"]),
  validate(assigneeUserIdEntity),
  unassignUser,
);

export default router;
