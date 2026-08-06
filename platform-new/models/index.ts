import { Database } from '../config/db';
import { v7 as uuidv7 } from 'uuid';
import { cacheGet, cacheSet, cacheDel, cacheDelByPattern } from '../config/redis';
import makeTaskModelFactory from './task.model';
import makeActivityModel from './activity.model';
import makeProjectModelFactory from './project.model';
import makeStageModelFactory from './stage.model';
import makeInvoiceModelFactory from './invoice.model';
import makeAuthModel from './auth.model';
import makeUserModel from './user.model';
import makeCompanyModel from './company.model';
import { makeCompanyCrudModel } from './company.model';
import makeContactModelFactory from './contact.model';
import makeDocumentModel from './document.model';
import makeTicketModelFactory from './ticket.model';
import makeCommentModel from './comment.model';
import makeOrderModel from './order.model';
import makeInventoryModel from './inventory.model';
import makeInventoryTypesModel from './inventoryTypes.model';
import makeInventoryMovementsModel from './inventoryMovements.model';
import makeExpenseModel from './expense.model';
import makeNotificationModel from './notification.model';
import makeUserDeviceModel from './userDevice.model';
import makeReportModel from './report.model';
import makeAnnouncementModel from './announcement.model';
import makePermissionModel from './permission.model';
import makeProjectTypeModel from './projectType.model';
import makeFollowUpModel from './followUp.model';
import makeImportFileModel from './importFile.model';
import makeFileContactModel from './fileContact.model';
import makeLeadModel from './lead.model';
import makeTestingDeviceModel from './testingDevice.model';


export const taskModel = makeTaskModelFactory({ Database, uuidv7, cacheGet, cacheSet, cacheDel, cacheDelByPattern });
export const projectModel = makeProjectModelFactory({ Database, uuidv7, cacheGet, cacheSet, cacheDel, cacheDelByPattern,});
export const stageModel = makeStageModelFactory({ Database, uuidv7, cacheDelByPattern });
export const invoiceModel = makeInvoiceModelFactory({ Database });
export const AuthModel = makeAuthModel({ Database, cacheGet, cacheSet, cacheDel });
export const userModel = makeUserModel({ Database, cacheGet, cacheSet, cacheDel });
export const companyModel: any = makeCompanyModel({
  Database: Database as any,
  uuidv7,
  cacheGet,
  cacheSet,
  cacheDel,
  cacheDelByPattern,
});
export const companyCrudModel = makeCompanyCrudModel({
  Database: Database as any,
  uuidv7,
  cacheDel,
  cacheDelByPattern,
});
export const contactModel = makeContactModelFactory({
  Database,
  uuidv7,
  companyModel,
  cacheGet,
  cacheSet,
  cacheDel,
  cacheDelByPattern,
});
export const documentModel = makeDocumentModel({ Database, uuidv7 });
export const activityModel = makeActivityModel({ Database,uuidv7, cacheGet, cacheSet, cacheDel });
export const ticketModel = makeTicketModelFactory({ Database, uuidv7, cacheGet, cacheSet, cacheDel });
export const commentModel = makeCommentModel({ Database, uuidv7 });
export const orderModel = makeOrderModel({ Database, uuidv7, cacheGet, cacheSet, cacheDel });
export const inventoryModel = makeInventoryModel({ Database, uuidv7 });
export const inventoryTypesModel = makeInventoryTypesModel({ Database, uuidv7 });
export const inventoryMovementsModel = makeInventoryMovementsModel({ Database, uuidv7 });
export const expenseModel = makeExpenseModel({ Database, uuidv7 });
export const notificationModel = makeNotificationModel({ Database, uuidv7 });
export const userDeviceModel = makeUserDeviceModel({ Database, uuidv7 });
export const reportModel = makeReportModel({ Database, uuidv7 });
export const announcementModel = makeAnnouncementModel({ Database, uuidv7 });
export const permissionModel = makePermissionModel({ Database, cacheGet, cacheSet });
export const projectTypeModel = makeProjectTypeModel({ Database });
export const followUpModel: any = makeFollowUpModel({ Database, uuidv7, cacheDel, cacheDelByPattern });
export const importFileModel: any = makeImportFileModel({ Database, uuidv7 });
export const fileContactModel: any = makeFileContactModel({ Database, uuidv7 });
export const leadModel: any = makeLeadModel({ Database, uuidv7 });
export const testingDeviceModel = makeTestingDeviceModel({ Database, uuidv7 });
