/**
 * Formats error responses from the API into user-friendly messages.
 * Handles both simple error messages and detailed error responses with parameter validation errors.
 */

export interface ErrorParameter {
  name: string;
  location: string;
  value: string | null;
  message: string;
}

export interface DetailedErrorResponse {
  success: false;
  code: number;
  message: string;
  details?: {
    parameters?: ErrorParameter[];
  };
}

interface ErrorResponsePayload {
  message?: unknown;
  error?: unknown;
  details?: {
    parameters?: ErrorParameter[];
    errors?: Array<{ field?: unknown; message?: unknown }>;
  };
  errors?: Array<{ field?: unknown; message?: unknown }>;
}

const getReadableMessage = (value: unknown): string | null => {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed || null;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const message = getReadableMessage(item);
      if (message) return message;
    }
    return null;
  }

  if (value && typeof value === "object") {
    if ("message" in value) {
      return getReadableMessage((value as { message?: unknown }).message);
    }

    if ("error" in value) {
      return getReadableMessage((value as { error?: unknown }).error);
    }
  }

  return null;
};

const getResponsePayload = (error: unknown): ErrorResponsePayload | null => {
  if (!(error && typeof error === "object" && "response" in error)) {
    return null;
  }

  const axiosError = error as { response?: { data?: unknown } };
  const responseData = axiosError.response?.data;

  if (!responseData || typeof responseData !== "object") {
    return null;
  }

  return responseData as ErrorResponsePayload;
};

const getParameterMessages = (payload: ErrorResponsePayload | null): string[] => {
  const detailedParameters = Array.isArray(payload?.details?.parameters)
    ? payload.details.parameters
    : [];
  const topLevelErrors = Array.isArray(payload?.errors)
    ? payload.errors
    : [];

  const parameterMessages = detailedParameters.map((param) => {
    const fieldName = param.name
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

    return `${fieldName}: ${param.message}`;
  });

  const topLevelErrorMessages = topLevelErrors
    .map((item) => {
      const message = getReadableMessage(item.message);
      if (!message) return null;

      const field = typeof item.field === "string" ? item.field.trim() : "";
      if (!field) return message;

      const fieldName = field
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");

      return `${fieldName}: ${message}`;
    })
    .filter((message): message is string => Boolean(message));

  return [...parameterMessages, ...topLevelErrorMessages];
};

const getPrimaryErrorMessage = (payload: ErrorResponsePayload | null): string | null => {
  if (!payload) return null;

  const topLevelErrorMessage = Array.isArray(payload.errors)
    ? payload.errors
        .map((item) => getReadableMessage(item.message))
        .find((message): message is string => Boolean(message))
    : null;

  if (
    topLevelErrorMessage &&
    ["validation failed", "validation errors occurred"].includes(
      String(getReadableMessage(payload.message) ?? "").trim().toLowerCase(),
    )
  ) {
    return topLevelErrorMessage;
  }

  return (
    getReadableMessage(payload.message) ||
    getReadableMessage(payload.details?.errors) ||
    topLevelErrorMessage ||
    getReadableMessage(payload.error)
  );
};

const getFallbackDetailMessage = (payload: ErrorResponsePayload | null): string | null => {
  if (!payload) return null;

  return (
    getReadableMessage(payload.details?.errors) ||
    getReadableMessage(payload.errors) ||
    getReadableMessage(payload.error)
  );
};

/**
 * Formats an error response into a user-friendly message string.
 * If the error has detailed parameter validation errors, it formats them nicely.
 * Otherwise, returns the main error message.
 */
export function formatErrorMessage(error: unknown): string {
  const payload = getResponsePayload(error);
  const parameterMessages = getParameterMessages(payload);

  if (parameterMessages.length > 0) {
    const baseMessage =
      getPrimaryErrorMessage(payload) ||
      getFallbackDetailMessage(payload) ||
      "Validation errors occurred";

    return `${baseMessage}:\n${parameterMessages.join("\n")}`;
  }

  const exactPayloadMessage =
    getPrimaryErrorMessage(payload) || getFallbackDetailMessage(payload);

  if (exactPayloadMessage) {
    return exactPayloadMessage;
  }

  const plainMessage = getReadableMessage(error);
  if (plainMessage) {
    return plainMessage;
  }

  return "Something went wrong";
}

/**
 * Formats an error response for toast notification.
 * Returns an array of messages - first element is the main message,
 * and subsequent elements are parameter-specific errors.
 */
export function formatErrorForToast(error: unknown): {
  mainMessage: string;
  parameterMessages: string[];
} {
  const payload = getResponsePayload(error);
  const parameterMessages = getParameterMessages(payload);

  if (payload) {
    const normalizedMainMessage = (
      getPrimaryErrorMessage(payload) ||
      getFallbackDetailMessage(payload) ||
      ""
    )
      .trim()
      .toLowerCase();
    const fallbackMainMessage =
      normalizedMainMessage === "validation failed" ||
      normalizedMainMessage === "validation errors occurred"
        ? parameterMessages[0]
        : undefined;

    return {
      mainMessage:
        fallbackMainMessage ||
        getPrimaryErrorMessage(payload) ||
        getFallbackDetailMessage(payload) ||
        "Validation errors occurred",
      parameterMessages,
    };
  }

  const plainMessage = getReadableMessage(error);
  if (plainMessage) {
    return {
      mainMessage: plainMessage,
      parameterMessages: [],
    };
  }

  return {
    mainMessage: "Something went wrong",
    parameterMessages: [],
  };
}
