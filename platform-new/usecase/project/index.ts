import {
  documentModel,
  invoiceModel,
  orderModel,
  projectModel,
  activityModel,
  stageModel,
  companyModel,
  contactModel,
  userModel,
  projectTypeModel,
} from '../../models';
import { getPaginationMeta, logger, NotFoundError, AuthorizationError, ValidationError } from '../../utils';
import { sendNotificationsUsecase } from '../notification';
import createProjectUsecaseFactory from './createProject.usecase';
import getProjectByIdUsecaseFactory from './getProjectById.usecase';
import updateProjectUsecaseFactory from './updateProject.usecase';
import deleteProjectUsecaseFactory from './deleteProject.usecase';
import listProjectsUsecaseFactory from './listProjects.usecase';
import listProjectOptionsUsecaseFactory from './listProjectOptions.usecase';
import assignUsersUsecaseFactory from './assignUsers.usecase';
import unassignUserUsecaseFactory from './unassignUser.usecase';
import getProjectAssigneesUsecaseFactory from './getProjectAssignees.usecase';
import changeProjectStageUsecaseFactory from './changeProjectStage.usecase';
import getProjectsByStageUsecaseFactory from './getProjectsByStage.usecase';
import getProjectBoardUsecaseFactory from './getProjectBoard.usecase';
import getProjectProgressUsecaseFactory from './getProjectProgress.usecase';
import getProjectTimelineUsecaseFactory from './getProjectTimeline.usecase';
import updateProjectStagePlansUsecaseFactory from './updateProjectStagePlans.usecase';
import getProjectFilesUsecaseFactory from './getProjectFiles.usecase';
import importProjectsUsecaseFactory from './importProjects.usecase';
import listProjectTypesUsecaseFactory from './listProjectTypes.usecase';
import listProjectSubtypesUsecaseFactory from './listProjectSubtypes.usecase';
import reopenProjectStageUsecaseFactory from './reopenProjectStage.usecase';
import { createDownloadPresignedUrl } from '../../utils/s3';
import {
  buildProjectTimeline,
  normalizeProjectTimeline,
} from './projectTimeline';
import { notifyProjectUsers } from './projectNotifications';
import {
  canAssignProjectUsers,
  canChangeProjectStage,
  canDeleteProjects,
  canReadAllProjects,
  canReadProject,
  canUnassignProjectUsers,
  canUpdateProject,
  canUpdateProjectStagePlans,
} from './projectPermissions';

const shared = {
  projectModel,
  orderModel,
  activityModel,
  invoiceModel,
  stageModel,
  userModel,
  NotFoundError,
  AuthorizationError,
  ValidationError,
  sendNotificationsUsecase,
  buildProjectTimeline,
  normalizeProjectTimeline,
  notifyProjectUsers,
  canReadAllProjects,
  canReadProject,
  canUpdateProject,
  canAssignProjectUsers,
  canUnassignProjectUsers,
  canChangeProjectStage,
  canUpdateProjectStagePlans,
  canDeleteProjects,
  logger,
};

export const createProjectUsecase = createProjectUsecaseFactory(shared);
export const getProjectByIdUsecase = getProjectByIdUsecaseFactory(shared);
export const updateProjectUsecase = updateProjectUsecaseFactory(shared);
export const deleteProjectUsecase = deleteProjectUsecaseFactory(shared);
export const listProjectsUsecase = listProjectsUsecaseFactory({
  projectModel,
  getPaginationMeta,
  canReadAllProjects,
  logger,
});
export const listProjectOptionsUsecase = listProjectOptionsUsecaseFactory({
  projectModel,
  getPaginationMeta,
  logger,
});
export const assignUsersUsecase = assignUsersUsecaseFactory(shared);
export const unassignUserUsecase = unassignUserUsecaseFactory(shared);
export const getProjectAssigneesUsecase = getProjectAssigneesUsecaseFactory(shared);
export const changeProjectStageUsecase = changeProjectStageUsecaseFactory(shared);
export const reopenProjectStageUsecase = reopenProjectStageUsecaseFactory(shared);
export const getProjectsByStageUsecase = getProjectsByStageUsecaseFactory({
  listProjectsUsecase,
  stageModel,
  NotFoundError,
  logger,
});
export const getProjectBoardUsecase = getProjectBoardUsecaseFactory({
  projectModel,
  stageModel,
  getPaginationMeta,
  canReadAllProjects,
  logger,
});
export const getProjectProgressUsecase = getProjectProgressUsecaseFactory({
  normalizeProjectTimeline,
  getProjectByIdUsecase,
  stageModel,
  logger,
});
export const getProjectTimelineUsecase = getProjectTimelineUsecaseFactory({
  normalizeProjectTimeline,
  getProjectByIdUsecase,
  stageModel,
  userModel,
  logger,
});
export const getProjectFilesUsecase = getProjectFilesUsecaseFactory({
  getProjectByIdUsecase,
  documentModel,
  createDownloadPresignedUrl,
  logger,
});
export const updateProjectStagePlansUsecase =
  updateProjectStagePlansUsecaseFactory(shared);
export const importProjectsUsecase = importProjectsUsecaseFactory({
  projectModel,
  companyModel,
  contactModel,
  stageModel,
  projectTypeModel,
  userModel,
  buildProjectTimeline,
  ValidationError,
  logger,
});
export const listProjectTypesUsecase = listProjectTypesUsecaseFactory({
  projectTypeModel,
  logger,
});
export const listProjectSubtypesUsecase = listProjectSubtypesUsecaseFactory({
  projectTypeModel,
  NotFoundError,
  logger,
});
