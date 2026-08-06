const deleteDocumentUsecase = ({
  documentModel,
  NotFoundError,
  logger,
  Database,
  deleteS3Object,
  cacheDel,
  cacheDelByPattern,
}: any) => {
  return async (documentId: string, userId: string) => {
    const document = await documentModel.findById(documentId);
    if (!document || document.is_deleted) {
      throw new NotFoundError('Document not found');
    }

    const transaction = await Database.beginTransaction();
    try {
      if (document.project_id) {
        await Database.query(
          `UPDATE projects
           SET files = array_remove(COALESCE(files, '{}'), $1)
           WHERE id = $2`,
          [document.file_path, document.project_id],
          transaction
        );
      }

      if (document.ticket_id) {
        await Database.query(
          `UPDATE tickets
           SET attachments = array_remove(COALESCE(attachments, '{}'), $1)
           WHERE id = $2`,
          [document.file_path, document.ticket_id],
          transaction
        );
      }

      if (document.activities_id) {
        await Database.query(
          `UPDATE activities
           SET files = array_remove(COALESCE(files, '{}'), $1)
           WHERE id = $2`,
          [document.file_path, document.activities_id],
          transaction
        );
      }

      if (document.order_id) {
        await Database.query(
          `UPDATE orders
           SET files = array_remove(COALESCE(files, '{}'), $1),
               updated_at = CURRENT_TIMESTAMP,
               updated_by = $2
           WHERE id = $3`,
          [document.file_path, userId, document.order_id],
          transaction
        );
      }

      await Database.query(
        `UPDATE tasks
         SET files = array_remove(COALESCE(files, ARRAY[]::text[]), $1),
             updated_at = CURRENT_TIMESTAMP
         WHERE $1 = ANY(COALESCE(files, ARRAY[]::text[]))`,
        [document.file_path],
        transaction
      );

      await documentModel.markDeleted(documentId, transaction);

      await deleteS3Object(document.file_path);

      await Database.commitTransaction(transaction);

      if (document.project_id) {
        await cacheDel(`project:detail:v2:${document.project_id}`);
        await cacheDelByPattern('project:list:*');
      }
      if (document.task_id) {
        await cacheDel(`task:${document.task_id}`);
      }

      if (document.ticket_id) {
        await cacheDel(`ticket:${document.ticket_id}`);
      }

      logger.info('Deleted document', { documentId, userId });
      return { success: true };
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };
};

export default deleteDocumentUsecase;
