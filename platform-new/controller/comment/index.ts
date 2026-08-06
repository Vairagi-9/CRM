import { ApiResponseHandler } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import { logger } from '../../utils/logger';
import { getPaginationParams } from '../../utils/pagination';
import * as commentUsecase from '../../usecase/comment';
import { ticketModel } from '../../models';

import createCommentController from './createComment.controller';
import listCommentsController from './listComments.controller';
import updateCommentController from './updateComment.controller';
import createCommentOfIntellisolarController from './create-comment-of-intellisolar.controller';
import updateCommentOfIntellisolarController from './update-comment-of-intellisolar.controller';

const dependencies = {
  ...commentUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
  logger,
  ticketModel,
};

export const createComment = createCommentController(dependencies);
export const listComments = listCommentsController(dependencies);
export const updateComment = updateCommentController(dependencies);
export const createCommentOfIntellisolar = createCommentOfIntellisolarController(dependencies);
export const updateCommentOfIntellisolar = updateCommentOfIntellisolarController(dependencies);
