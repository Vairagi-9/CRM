import { getPaginationMeta } from "../../utils/pagination";
import { logger } from "../../utils/logger";
import { NotFoundError, ValidationError, AuthorizationError } from "../../utils/errors";
import { companyCrudModel, contactModel, followUpModel, userModel } from "../../models";
import { sendNotificationsUsecase } from "../notification";
import createContactUsecaseFactory from "./createContact.usecase";
import getContactByIdUsecaseFactory from "./getContactById.usecase";
import listContactsUsecaseFactory from "./listContacts.usecase";
import updateContactUsecaseFactory from "./updateContact.usecase";
import getContactsCountUsecaseFactory from "./getContactsCount.usecase";
import getContactSummaryUsecaseFactory from "./getContactSummary.usecase";
import importContactsUsecaseFactory from "./importContacts.usecase";
import deleteContactUsecaseFactory from "./deleteContact.usecase";
 
const shared = {
  contactModel,
  followUpModel,
  companyCrudModel,
  userModel,
  sendNotificationsUsecase,
  NotFoundError,
  ValidationError,
  AuthorizationError,
  logger,
};
 
export const createContactUsecase = createContactUsecaseFactory(shared);
export const getContactByIdUsecase = getContactByIdUsecaseFactory(shared);
export const listContactsUsecase = listContactsUsecaseFactory({
  contactModel,
  userModel,
  AuthorizationError,
  getPaginationMeta,
  logger,
});
export const updateContactUsecase = updateContactUsecaseFactory(shared);
export const getContactsCountUsecase = getContactsCountUsecaseFactory({
  contactModel,
  userModel,
  AuthorizationError,
});
export const getContactSummaryUsecase = getContactSummaryUsecaseFactory({
  contactModel,
  userModel,
  AuthorizationError,
});
export const importContactsUsecase = importContactsUsecaseFactory(shared);
export const deleteContactUsecase = deleteContactUsecaseFactory(shared);
