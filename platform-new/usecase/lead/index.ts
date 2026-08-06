import { getPaginationMeta } from "../../utils/pagination";
import { logger } from "../../utils/logger";
import { AuthorizationError, ValidationError, NotFoundError } from "../../utils/errors";
import { contactModel, fileContactModel, leadModel, userModel } from "../../models";
import { sendNotificationsUsecase } from "../notification";
import transferFileContactsToLeadUsecaseFactory from "./transferFileContactsToLead.usecase";
import listLeadsUsecaseFactory from "./listLeads.usecase";
import updateLeadUsecaseFactory from "./updateLead.usecase";
import getLeadByIdUsecaseFactory from "./getLeadById.usecase";
import bulkDeleteLeadsUsecaseFactory from "./bulkDeleteLeads.usecase";

const shared = {
  fileContactModel,
  contactModel,
  leadModel,
  userModel,
  sendNotificationsUsecase,
  AuthorizationError,
  ValidationError,
  NotFoundError,
  logger,
};

export const transferFileContactsToLeadUsecase = transferFileContactsToLeadUsecaseFactory(shared);
export const listLeadsUsecase = listLeadsUsecaseFactory({
  ...shared,
  getPaginationMeta,
});
export const updateLeadUsecase = updateLeadUsecaseFactory(shared);
export const getLeadByIdUsecase = getLeadByIdUsecaseFactory(shared);
export const bulkDeleteLeadsUsecase = bulkDeleteLeadsUsecaseFactory(shared);
