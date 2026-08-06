import { ExpressValidatorWrapper } from '../validator/express-validator-wrapper';
import createUploadUrlEntityFactory from './createUploadUrl.entity';
import documentIdEntityFactory from './documentId.entity';
import listDocumentsEntityFactory from './listDocuments.entity';
import completeUploadEntityFactory from './completeUpload.entity';

const ExpressValidator = ExpressValidatorWrapper;

export const createUploadUrlEntity = createUploadUrlEntityFactory(ExpressValidator);
export const documentIdEntity = documentIdEntityFactory(ExpressValidator);
export const listDocumentsEntity = listDocumentsEntityFactory(ExpressValidator);
export const completeUploadEntity = completeUploadEntityFactory(ExpressValidator);
