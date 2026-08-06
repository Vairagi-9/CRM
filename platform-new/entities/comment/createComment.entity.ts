import { body } from 'express-validator';

const ALLOWED_ENTITY_NAMES = ['activity', 'ticket', 'announcement', 'follow_up', 'task'];

const createCommentEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator([
    {
      name: 'entity_name',
      mandatory: true,
      message: 'entity_name must be either activity, ticket, announcement, follow_up, or task',
      customValidators: [
        (value: string) => {
          if (!ALLOWED_ENTITY_NAMES.includes(String(value).trim().toLowerCase())) {
            throw new Error('entity_name must be either activity, ticket, announcement, follow_up, or task');
          }
          return true;
        },
      ],
    },
    {
      name: 'comment',
      nullable: true,
      minLength: 1,
      maxLength: 5000,
      message: 'Comment must be between 1 and 5000 characters',
      isHTML: true,
    },
  ], validations);

  ExpressValidator.uuidValidator([
    { name: 'entity_id', mandatory: true, message: 'Invalid entity_id format' },
  ], validations);

  validations.push(
    body('audio')
      .optional({ nullable: true })
      .custom((value) => {
        if (value === null) {
          return true;
        }

        if (typeof value !== 'object' || Array.isArray(value)) {
          throw new Error('audio must be an object');
        }

        if (typeof value.file_key !== 'string' || !value.file_key.trim()) {
          throw new Error('audio.file_key is required');
        }

        if (value.document_id !== undefined && value.document_id !== null) {
          const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
          if (!uuidRegex.test(String(value.document_id))) {
            throw new Error('audio.document_id must be a valid UUID');
          }
        } else {
          throw new Error('audio.document_id is required');
        }

        if (value.file_name !== undefined && value.file_name !== null && typeof value.file_name !== 'string') {
          throw new Error('audio.file_name must be a string');
        }

        if (value.mime_type !== undefined && value.mime_type !== null && typeof value.mime_type !== 'string') {
          throw new Error('audio.mime_type must be a string');
        }

        if (value.duration_seconds !== undefined && value.duration_seconds !== null) {
          if (!Number.isFinite(Number(value.duration_seconds)) || Number(value.duration_seconds) < 0) {
            throw new Error('audio.duration_seconds must be a non-negative number');
          }
        }

        return true;
      })
  );

  validations.push(
    body('files')
      .optional({ nullable: true })
      .custom((value) => {
        if (value === null) return true;

        if (!Array.isArray(value)) {
          throw new Error('files must be an array');
        }

        for (const file of value) {
          if (typeof file !== 'string' || !file.trim()) {
            throw new Error('Each file must be a non-empty string');
          }
        }

        return true;
      })
  );

  validations.push(
    body().custom((value) => {
      const hasComment = typeof value?.comment === 'string' && value.comment.trim().length > 0;
      const hasAudio = !!value?.audio;
      const hasFiles = Array.isArray(value?.files) && value.files.length > 0;

      if (!hasComment && !hasAudio && !hasFiles) {
        throw new Error('Provide comment text, audio, or files');
      }

      return true;
    })
  );

  return validations;
};

export default createCommentEntity;
