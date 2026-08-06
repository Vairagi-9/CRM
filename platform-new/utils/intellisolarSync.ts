import { logger } from './logger';

const getAccessToken = () => process.env.INTELLISOLAR_ACCESS_TOKEN;

const sendRequest = async (
  endpoint: string | undefined,
  method: 'POST' | 'PATCH',
  data: Record<string, unknown>,
  action: string
) => {
  const accessToken = getAccessToken();

  if (!endpoint || !accessToken) {
    logger.warn(`Intellisolar ${action} sync skipped: endpoint or access token not configured`);
    return;
  }

  const response = await fetch(endpoint, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Intellisolar ${action} sync failed with status ${response.status}: ${errorBody}`);
  }
};

export const syncTicketUpdateToIntellisolar = async (
  ticketId: string,
  data: Record<string, unknown>
) => {
  await sendRequest(
    process.env.INTELLISOLAR_UPDATE_TICKET_OF_CRM_ENDPOINT,
    'PATCH',
    { ticket_id: ticketId, ...data },
    'ticket update'
  );
};

export const syncCommentCreateToIntellisolar = async (
  data: Record<string, unknown>
) => {
  await sendRequest(
    process.env.INTELLISOLAR_CREATE_COMMENT_OF_CRM_ENDPOINT,
    'POST',
    data,
    'comment create'
  );
};

export const syncCommentUpdateToIntellisolar = async (
  data: Record<string, unknown>
) => {
  await sendRequest(
    process.env.INTELLISOLAR_UPDATE_COMMENT_OF_CRM_ENDPOINT,
    'PATCH',
    data,
    'comment update'
  );
};
