import { ExpressValidatorWrapper } from "../validator/express-validator-wrapper";
import createProjectEntityFactory from "./createProject.entity";
import updateProjectEntityFactory from "./updateProject.entity";
import projectIdEntityFactory from "./projectId.entity";
import stageIdEntityFactory from "./stageId.entity";
import projectFiltersEntityFactory from "./projectFilters.entity";
import assignUsersEntityFactory from "./assignUsers.entity";
import assigneeUserIdEntityFactory from "./assigneeUserId.entity";
import changeProjectStageEntityFactory from "./changeProjectStage.entity";
import stagePlansEntityFactory from "./stagePlans.entity";
import projectTypeIdEntityFactory from "./projectTypeId.entity";
import reopenProjectStageEntityFactory from "./reopenProjectStage.entity";
import { companyModel, contactModel, projectTypeModel, userModel } from "../../models";

const ExpressValidator = ExpressValidatorWrapper;
const projectEntityDependencies = {
  companyModel,
  contactModel,
  projectTypeModel,
  userModel,
};

export const createProjectEntity = createProjectEntityFactory(
  ExpressValidator,
  projectEntityDependencies,
);
export const updateProjectEntity = updateProjectEntityFactory(
  ExpressValidator,
  projectEntityDependencies,
);
export const projectIdEntity = projectIdEntityFactory(ExpressValidator);
export const stageIdEntity = stageIdEntityFactory(ExpressValidator);
export const projectFiltersEntity =
  projectFiltersEntityFactory(ExpressValidator);
export const assignUsersEntity = assignUsersEntityFactory(ExpressValidator);
export const assigneeUserIdEntity =
  assigneeUserIdEntityFactory(ExpressValidator);
export const changeProjectStageEntity =
  changeProjectStageEntityFactory(ExpressValidator);
export const stagePlansEntity = stagePlansEntityFactory(ExpressValidator);
export const projectTypeIdEntity = projectTypeIdEntityFactory();
export const reopenProjectStageEntity = reopenProjectStageEntityFactory(ExpressValidator);
