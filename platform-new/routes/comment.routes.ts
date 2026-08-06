import { Router } from 'express';
import { authenticate, isAuthorized, validate } from '../middleware';
import { createComment, createCommentOfIntellisolar, listComments, updateComment, updateCommentOfIntellisolar } from '../controller/comment';
import { commentFiltersEntity, createCommentEntity, commentIdEntity, updateCommentEntity } from '../entities/comment';

const router = Router();

router.use(authenticate);

router.get('/comments',
  validate(commentFiltersEntity),
  listComments
);

router.post('/comments',
  validate(createCommentEntity),
  createComment
);

router.patch('/comments/:id',
  validate([...commentIdEntity, ...updateCommentEntity]),
  updateComment
);

router.post('/createCommentOfIntellisolar',
  isAuthorized(['sync:intellisolar:comment-create']),
  createCommentOfIntellisolar
);

router.patch('/updateCommentOfIntellisolar',
  isAuthorized(['sync:intellisolar:comment-update']),
  updateCommentOfIntellisolar
);

export default router;
