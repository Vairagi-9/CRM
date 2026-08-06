import { ExpressValidatorWrapper } from '../validator/express-validator-wrapper';
import createCommentEntityFactory from './createComment.entity';
import commentFiltersEntityFactory from './commentFilters.entity';
import updateCommentEntityFactory from './updateComment.entity';
import commentIdEntityFactory from './commentId.entity';

const ExpressValidator = ExpressValidatorWrapper;

export const createCommentEntity = createCommentEntityFactory(ExpressValidator);
export const commentFiltersEntity = commentFiltersEntityFactory(ExpressValidator);
export const updateCommentEntity = updateCommentEntityFactory(ExpressValidator);
export const commentIdEntity = commentIdEntityFactory(ExpressValidator);
