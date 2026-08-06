import { documentModel } from '../../models';
import { logger } from '../../utils/logger';
import { NotFoundError } from '../../utils/errors';
import { createUploadPresignedUrl, createDownloadPresignedUrl, createPublicUrl, deleteS3Object } from '../../utils/s3';
import { getPaginationMeta } from '../../utils/pagination';
import { v7 as uuidv7 } from 'uuid';
import { Database } from '../../config/db';
import { cacheDel, cacheDelByPattern } from '../../config/redis';
import createDocumentUploadUrlUsecaseFactory from './createDocumentUploadUrl.usecase';
import completeDocumentUploadUsecaseFactory from './completeDocumentUpload.usecase';
import getDocumentDownloadUrlUsecaseFactory from './getDocumentDownloadUrl.usecase';
import listDocumentsUsecaseFactory from './listDocuments.usecase';
import getDocumentByIdUsecaseFactory from './getDocumentById.usecase';
import deleteDocumentUsecaseFactory from './deleteDocument.usecase';

export const createDocumentUploadUrlUsecase = createDocumentUploadUrlUsecaseFactory({
  createUploadPresignedUrl,
  logger,
  uuidv7,
});

export const completeDocumentUploadUsecase = completeDocumentUploadUsecaseFactory({
  documentModel,
  Database,
  logger,
  cacheDel,
  cacheDelByPattern,
});

export const getDocumentDownloadUrlUsecase = getDocumentDownloadUrlUsecaseFactory({
  documentModel,
  createDownloadPresignedUrl,
  createPublicUrl,
  NotFoundError,
  logger,
});

export const listDocumentsUsecase = listDocumentsUsecaseFactory({
  documentModel,
  getPaginationMeta,
  logger,
});

export const getDocumentByIdUsecase = getDocumentByIdUsecaseFactory({
  documentModel,
  NotFoundError,
  logger,
});

export const deleteDocumentUsecase = deleteDocumentUsecaseFactory({
  documentModel,
  NotFoundError,
  logger,
  Database,
  deleteS3Object,
  cacheDel,
  cacheDelByPattern,
});
