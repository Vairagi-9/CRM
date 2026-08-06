/**
 * Builds a query params object that adds a fields/selected_fields parameter
 * for list APIs that support field selection.
 * @param queryKey - The query parameter name (e.g. 'selected_fields', 'fields')
 * @param fields - Array of field names to request
 * @returns Object to merge into request params, or empty object if fields is empty
 */
export function buildFieldsQuery(
  queryKey: string,
  fields: string[],
): Record<string, string> {
  if (!fields?.length) return {};
  return { [queryKey]: fields.join(",") };
}