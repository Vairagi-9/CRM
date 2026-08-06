const sanitizeFileName = (name: string) => {
  const trimmed = String(name || '').trim();
  if (!trimmed) return 'file';
  return trimmed.replace(/[\\/?%*:|"<>]/g, '_').replace(/\s+/g, '_');
};

const createDocumentUploadUrlUsecase = ({ createUploadPresignedUrl, logger, uuidv7 }: any) => {
  return async (data: any, userId: string) => {
    const safeName = sanitizeFileName(data.file_name);
    const ext = safeName.includes('.') ? safeName.split('.').pop() : '';
    const extension = ext ? `.${ext}` : '';
    const fileBase = safeName.replace(extension, '');
    const usage = data.usage ?? 'default';
    const isCommentAudio = usage === 'comment_audio';
    const isCommentFile = usage === 'comment_file';
    const isAvatar = usage === 'avatar';
    const isAnnouncementFile = usage === 'announcement_file';
    const isProjectCertificate = usage === 'project_certificate';
    const isProjectFile = usage === 'project_file' || usage === 'default';
    const isExpenseReceipt = usage === 'expense_receipt';
    const isExpenseContactFile = usage === 'expense_contact_file';
    const isFollowUpFile = usage === 'follow_up_file';
    let scopeSegment = 'general';

    if (isAvatar) {
      scopeSegment = 'avatars';
    } else if (isFollowUpFile) {
      scopeSegment = data.follow_up_id
        ? `follow-ups/${data.follow_up_id}`
        : 'follow-ups';
    } else if (isAnnouncementFile) {
      scopeSegment = 'announcements';
    } else if (isProjectCertificate && data.project_id) {
      scopeSegment = `projects/${data.project_id}/certificates`;
    } else if (isExpenseReceipt && data.project_id) {
      scopeSegment = `projects/${data.project_id}/expenses/receipts`;
    } else if (isExpenseContactFile && data.project_id) {
      scopeSegment = `projects/${data.project_id}/expenses/contacts`;
    } else if (isProjectFile && data.order_id && data.project_id) {
      scopeSegment = `projects/${data.project_id}/orders`;
    } else if (isProjectFile && data.project_id) {
      scopeSegment = `projects/${data.project_id}/files`;
    } else if (data.company_id) {
      scopeSegment = 'companies';
    } else if (data.order_id) {
      scopeSegment = `orders/${data.order_id}`;
    } else if (data.task_id) {
      scopeSegment = `tasks/${data.task_id}`;
    } else if (data.project_id) {
      scopeSegment = `projects/${data.project_id}/files`;
    } else if (data.ticket_id) {
      scopeSegment = isCommentAudio
        ? `audio/ticket-comments/${data.ticket_id}`
        : isCommentFile
          ? `comments/ticket-comments/${data.ticket_id}`
          : `tickets/${data.ticket_id}`;
    } else if (data.activities_id) {
      scopeSegment = isCommentAudio
        ? `audio/activity-comments/${data.activities_id}`
        : isCommentFile
          ? `comments/activity-comments/${data.activities_id}`
          : `activities/${data.activities_id}`;
    } else if (data.announcement_id) {
      scopeSegment = isCommentAudio
        ? `audio/announcement-comments/${data.announcement_id}`
        : isCommentFile
          ? `comments/announcement-comments/${data.announcement_id}`
          : `announcements/${data.announcement_id}`;
    } else if (isCommentAudio) {
      scopeSegment = 'audio/announcement-comments';
    } else if (isCommentFile) {
      scopeSegment = 'comments/announcement-comments';
    }

    const key = isAvatar
      ? `${scopeSegment}/${uuidv7()}-${fileBase}${extension}`
      : `documents/${scopeSegment}/${uuidv7()}-${fileBase}${extension}`;

    logger.info('Generated document upload URL', { userId, key });
    const uploadUrl = await createUploadPresignedUrl(key, data.file_type, data.file_size);

    return { uploadUrl, file_key: key };
  };
};

export default createDocumentUploadUrlUsecase;
