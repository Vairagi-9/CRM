import { ApiResponseHandler, getPaginationParams, asyncHandler, logger, ValidationError } from '../../utils';
import * as projectUsecase from '../../usecase/project';

import createProjectController from './createProject.controller';
import getProjectByIdController from './getProjectById.controller';
import updateProjectController from './updateProject.controller';
import deleteProjectController from './deleteProject.controller';
import listProjectsController from './listProjects.controller';
import listProjectOptionsController from './listProjectOptions.controller';
import assignUsersController from './assignUsers.controller';
import unassignUserController from './unassignUser.controller';
import getProjectAssigneesController from './getProjectAssignees.controller';
import changeProjectStageController from './changeProjectStage.controller';
import updateProjectStagePlansController from './updateProjectStagePlans.controller';
import getProjectsByStageController from './getProjectsByStage.controller';
import getProjectBoardController from './getProjectBoard.controller';
import getProjectProgressController from './getProjectProgress.controller';
import getProjectTimelineController from './getProjectTimeline.controller';
import getProjectFilesController from './getProjectFiles.controller';
import importProjectsController from './importProjects.controller';
import listProjectTypesController from './listProjectTypes.controller';
import listProjectSubtypesController from './listProjectSubtypes.controller';
import reopenProjectStageController from './reopenProjectStage.controller';

const dependencies = {
  ...projectUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  ValidationError,
  logger,
};

export const createProject = createProjectController(dependencies);
export const getProjectById = getProjectByIdController(dependencies);
export const updateProject = updateProjectController(dependencies);
export const deleteProject = deleteProjectController(dependencies);
export const listProjects = listProjectsController(dependencies);
export const listProjectOptions = listProjectOptionsController(dependencies);
export const assignUsers = assignUsersController(dependencies);
export const unassignUser = unassignUserController(dependencies);
export const getProjectAssignees = getProjectAssigneesController(dependencies);
export const changeProjectStage = changeProjectStageController(dependencies);
export const reopenProjectStage = reopenProjectStageController(dependencies);
export const updateProjectStagePlans =
  updateProjectStagePlansController(dependencies);
export const getProjectsByStage = getProjectsByStageController(dependencies);
export const getProjectBoard = getProjectBoardController(dependencies);
export const getProjectProgress = getProjectProgressController(dependencies);
export const getProjectTimeline = getProjectTimelineController(dependencies);
export const getProjectFiles = getProjectFilesController(dependencies);
export const importProjects = importProjectsController(dependencies);
export const listProjectTypes = listProjectTypesController(dependencies);
export const listProjectSubtypes = listProjectSubtypesController(dependencies);
