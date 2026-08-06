const padDatePart = (value: number) => String(value).padStart(2, "0");

const formatDateForInput = (date: Date) =>
  `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}-${padDatePart(date.getDate())}`;

export const getTodayDateInputValue = () => formatDateForInput(new Date());

export const toDateInputValue = (value?: string | Date | null) => {
  if (!value) return "";

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : formatDateForInput(value);
  }

  const trimmedValue = value.trim();
  if (!trimmedValue) return "";

  const isoDateMatch = trimmedValue.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoDateMatch) {
    return isoDateMatch[1];
  }

  const parsedDate = new Date(trimmedValue);
  return Number.isNaN(parsedDate.getTime()) ? "" : formatDateForInput(parsedDate);
};
