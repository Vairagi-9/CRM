import { ApiResponseHandler } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { logger } from '../../utils/logger';
import { getPaginationParams } from '../../utils/pagination';
import * as documentUsecase from '../../usecase/document';

import createUploadUrlController from './createUploadUrl.controller';
import getDownloadUrlController from './getDownloadUrl.controller';
import listDocumentsController from './listDocuments.controller';
import getDocumentByIdController from './getDocumentById.controller';
import deleteDocumentController from './deleteDocument.controller';
import completeUploadController from './completeUpload.controller';

const dependencies = {
  ...documentUsecase,
  ApiResponseHandler,
  asyncHandler,
  getPaginationParams,
  logger,
};

export const createUploadUrl = createUploadUrlController(dependencies);
export const getDownloadUrl = getDownloadUrlController(dependencies);
export const listDocuments = listDocumentsController(dependencies);
export const getDocumentById = getDocumentByIdController(dependencies);
export const deleteDocument = deleteDocumentController(dependencies);
export const completeUpload = completeUploadController(dependencies);
