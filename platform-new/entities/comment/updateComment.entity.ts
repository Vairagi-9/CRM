import { body } from 'express-validator';

const updateCommentEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator([
    {
      name: 'comment',
      nullable: true,
      minLength: 1,
      maxLength: 5000,
      message: 'Comment must be between 1 and 5000 characters',
      isHTML: true,
    },
  ], validations);

  validations.push(
    body('audio')
      .optional({ nullable: true })
      .custom((value) => {
        if (value === null) {
          return true;
        }

        if (typeof value !== 'object' || Array.isArray(value)) {
          throw new Error('audio must be an object or null');
        }

        if (typeof value.file_key !== 'string' || !value.file_key.trim()) {
          throw new Error('audio.file_key is required');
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
      const hasAudioField = Object.prototype.hasOwnProperty.call(value || {}, 'audio');
      const hasFilesField = Object.prototype.hasOwnProperty.call(value || {}, 'files');

      if (!hasComment && !hasAudioField && !hasFilesField) {
        throw new Error('Provide comment text, audio removal, or files');
      }

      return true;
    })
  );

  return validations;
};

export default updateCommentEntity;
