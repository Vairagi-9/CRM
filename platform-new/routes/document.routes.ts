import { Router } from 'express';
import { authenticate, validate, isAuthorized } from '../middleware';
import { createUploadUrl, getDownloadUrl, listDocuments, getDocumentById, deleteDocument, completeUpload } from '../controller/document';
import { createUploadUrlEntity, documentIdEntity, listDocumentsEntity, completeUploadEntity } from '../entities/document';

const router = Router();

router.use(authenticate);

router.post('/upload-url',
  isAuthorized('documents:create'),
  validate(createUploadUrlEntity),
  createUploadUrl
);

router.post('/complete',
  isAuthorized('documents:create'),
  validate(completeUploadEntity),
  completeUpload
);

router.get('/',
  isAuthorized('documents:read'),
  validate(listDocumentsEntity),
  listDocuments
);

router.get('/:id',
  isAuthorized('documents:read'),
  validate(documentIdEntity),
  getDocumentById
);

router.get('/:id/download-url',
  isAuthorized('documents:read'),
  validate(documentIdEntity),
  getDownloadUrl
);

router.delete('/:id',
  isAuthorized('documents:delete'),
  validate(documentIdEntity),
  deleteDocument
);

export default router;
