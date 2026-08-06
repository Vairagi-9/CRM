const completeDocumentUploadUsecase = ({
  documentModel,
  Database,
  logger,
  cacheDel,
  cacheDelByPattern,
}: any) => {
  return async (data: any, userId: string) => {
    const transaction = await Database.beginTransaction();
    try {
      const usage = data.usage ?? 'default';
      const isCommentAudio = usage === 'comment_audio';
      const isCommentFile = usage === 'comment_file';
      const isCommentAttachment = isCommentAudio || isCommentFile;
      const isProjectCertificate = usage === 'project_certificate';
      const isExpenseReceipt = usage === 'expense_receipt';
      const isExpenseContactFile = usage === 'expense_contact_file';
      const isExpenseAttachment = isExpenseReceipt || isExpenseContactFile;

      const document = await documentModel.create({
        file_name: data.file_name,
        file_type: data.file_type,
        file_size: data.file_size,
        file_path: data.file_key,
        uploaded_by: userId,
        project_id: data.project_id,
        company_id: data.company_id,
        order_id: data.order_id,
        ticket_id: data.ticket_id,
        activities_id: data.activities_id,
        task_id: data.task_id,
        is_deleted: false,
      }, transaction);

      if (data.task_id && document?.id && !isCommentAttachment) {
        await Database.query(
          `UPDATE tasks
           SET files = array_append(COALESCE(files, ARRAY[]::text[]), $1),
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $2`,
          [data.file_key, data.task_id],
          transaction
        );
      }

      if (data.project_id && !isCommentAttachment && !isProjectCertificate && !isExpenseAttachment) {
        await Database.query(
          `UPDATE projects
           SET files = array_append(COALESCE(files, '{}'), $1)
           WHERE id = $2`,
          [data.file_key, data.project_id],
          transaction
        );
      }

      if (data.project_id && isProjectCertificate) {
        await Database.query(
          `UPDATE projects
           SET certificate = array_prepend($1, array_remove(COALESCE(certificate, '{}'), $1)),
               updated_at = CURRENT_TIMESTAMP,
               updated_by = $2
           WHERE id = $3`,
          [data.file_key, userId, data.project_id],
          transaction
        );
      }

      if (data.ticket_id && !isCommentAttachment) {
        await Database.query(
          `UPDATE tickets
           SET attachments = array_append(COALESCE(attachments, '{}'), $1)
           WHERE id = $2`,
          [data.file_key, data.ticket_id],
          transaction
        );
      }

      if (data.order_id && !isCommentAttachment) {
        await Database.query(
          `UPDATE orders
           SET files = array_append(COALESCE(files, '{}'), $1),
               updated_at = CURRENT_TIMESTAMP,
               updated_by = $2
           WHERE id = $3`,
          [data.file_key, userId, data.order_id],
          transaction
        );
      }

      if (data.activities_id && !isCommentAttachment) {
        await Database.query(
          `UPDATE activities
           SET files = array_append(COALESCE(files, '{}'), $1)
           WHERE id = $2`,
          [data.file_key, data.activities_id],
          transaction
        );
      }

      await Database.commitTransaction(transaction);

      if (data.project_id) {
        await cacheDel(`project:detail:v2:${data.project_id}`);
        await cacheDelByPattern('project:list:*');
      }
      if (data.task_id) {
        await cacheDel(`task:${data.task_id}`);
      }

      if (data.ticket_id) {
        await cacheDel(`ticket:${data.ticket_id}`);
      }

      logger.info('Completed document upload', { documentId: document?.id, userId });
      return document;
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }
  };
};

export default completeDocumentUploadUsecase;
