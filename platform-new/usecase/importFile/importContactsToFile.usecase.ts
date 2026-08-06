import xlsx from "xlsx";
import { Database } from "../../config/db";
import {
  FILE_CONTACT_IMPORT_HEADER_ALIASES,
  FILE_CONTACT_IMPORT_EMAIL_HEADERS,
  FILE_CONTACT_IMPORT_PHONE_HEADERS,
  FILE_CONTACT_IMPORT_KNOWN_HEADERS,
  FILE_CONTACT_METADATA_FIELD_ORDER_KEY,
} from "./importFile.constants";
import {
  type ImportHeaderDefinition,
  isEmptyImportRow,
  normalizeImportHeader,
  parseDelimitedList,
  parseMetadataValue,
  extractUnmatchedFields,
  stripHtml,
} from "./importFile.helpers";
import { isValidFileContactStatus } from "./importFileStatus";

const pickHeaderValue = (row: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return value;
    }
  }

  return undefined;
};

const getHeaderLabel = (value: unknown, fallback: string) => {
  const label = stripHtml(String(value ?? "").trim());
  return label || fallback;
};

const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

const getCanonicalHeaderKey = (key: string) => FILE_CONTACT_IMPORT_HEADER_ALIASES[key] ?? key;

const getColumnFallbackLabel = (index: number) => `Column ${xlsx.utils.encode_col(index)}`;

const getHeaderLabelByKey = (headers: ImportHeaderDefinition[], key: string, fallback: string) =>
  headers.find((header) => header.key === key)?.label || fallback;

const normalizeFileContactStatusValue = (value: unknown) => {
  const normalized = stripHtml(String(value ?? "").trim())
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/_{2,}/g, "_")
    .replace(/^_+|_+$/g, "");

  return normalized && isValidFileContactStatus(normalized) ? normalized : null;
};

const pushUnique = (items: string[], value: string) => {
  if (value && !items.includes(value)) {
    items.push(value);
  }
};

const getRowsFromSheet = (sheet: xlsx.WorkSheet) =>
  xlsx.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
    blankrows: false,
    raw: false,
    dateNF: "yyyy-mm-dd",
  });

const getSheetMaxColumnCount = (sheet: xlsx.WorkSheet, rows: unknown[][]) => {
  const ref = sheet["!ref"];
  if (ref) {
    const range = xlsx.utils.decode_range(ref);
    return range.e.c + 1;
  }

  return rows.reduce((max, row) => Math.max(max, Array.isArray(row) ? row.length : 0), 0);
};

const getNonEmptyCellCount = (row: unknown[]) =>
  row.filter((cell) => cell !== undefined && cell !== null && String(cell).trim() !== "").length;

const getHeaderDetection = (
  rows: unknown[][],
  knownHeaderSet: Set<string>,
): {
  headerRowIndex: number;
  knownHeaderCount: number;
  nonEmptyCount: number;
  dataRowCount: number;
} => {
  const maxHeaderScan = Math.min(15, rows.length - 1);
  let headerRowIndex = 0;
  let bestKnownHeaderCount = 0;
  let bestNonEmptyCount = 0;
  let bestScore = Number.NEGATIVE_INFINITY;
  let firstUsefulHeaderIndex: number | null = null;

  for (let index = 0; index < maxHeaderScan; index += 1) {
    const candidate = rows[index];
    if (!Array.isArray(candidate)) continue;

    const nonEmptyCount = getNonEmptyCellCount(candidate);
    if (nonEmptyCount === 0) continue;

    if (firstUsefulHeaderIndex === null && nonEmptyCount > 1) {
      firstUsefulHeaderIndex = index;
    }

    const normalizedHeaders = candidate
      .map((cell) => getCanonicalHeaderKey(normalizeImportHeader(cell)))
      .filter(Boolean);
    const knownHeaderCount = normalizedHeaders.filter((header) => knownHeaderSet.has(header)).length;
    const uniqueHeaderCount = new Set(normalizedHeaders).size;
    const nextRows = rows
      .slice(index + 1, Math.min(rows.length, index + 6))
      .filter((row) => Array.isArray(row) && getNonEmptyCellCount(row) > 0);

    const score =
      knownHeaderCount * 100 +
      Math.min(nonEmptyCount, uniqueHeaderCount) * 3 +
      nextRows.length * 2 -
      index;

    if (
      score > bestScore ||
      (score === bestScore && knownHeaderCount > bestKnownHeaderCount) ||
      (score === bestScore &&
        knownHeaderCount === bestKnownHeaderCount &&
        nonEmptyCount > bestNonEmptyCount)
    ) {
      bestScore = score;
      bestKnownHeaderCount = knownHeaderCount;
      bestNonEmptyCount = nonEmptyCount;
      headerRowIndex = index;
    }
  }

  if (bestKnownHeaderCount === 0 && firstUsefulHeaderIndex !== null) {
    headerRowIndex = firstUsefulHeaderIndex;
    bestNonEmptyCount = getNonEmptyCellCount(rows[headerRowIndex] ?? []);
  }

  return {
    headerRowIndex,
    knownHeaderCount: bestKnownHeaderCount,
    nonEmptyCount: bestNonEmptyCount,
    dataRowCount: rows.slice(headerRowIndex + 1).filter((row) => Array.isArray(row) && getNonEmptyCellCount(row) > 0)
      .length,
  };
};

const getBestWorksheet = (workbook: xlsx.WorkBook, knownHeaderSet: Set<string>) => {
  const candidates = workbook.SheetNames.map((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    const rows = getRowsFromSheet(sheet);
    const detection = getHeaderDetection(rows, knownHeaderSet);
    const score =
      detection.knownHeaderCount * 1000 +
      detection.nonEmptyCount * 10 +
      detection.dataRowCount;

    return {
      sheetName,
      sheet,
      rows,
      detection,
      score,
    };
  }).filter((candidate) => candidate.rows.length >= 2);

  return candidates.sort((left, right) => right.score - left.score)[0] ?? null;
};

const importContactsToFileUsecase = ({
  importFileModel,
  fileContactModel,
  companyCrudModel,
  ValidationError,
  AuthorizationError,
  logger,
}: any) => {
  return async (
    buffer: Buffer,
    originalFileName: string,
    requestedImportName: string | undefined,
    requestedImportState: string | undefined,
    currentUser: any,
  ) => {
    const userId = currentUser?.id;
    const permissions = currentUser?.permissions || [];

    if (!userId) {
      throw new AuthorizationError("Authentication required");
    }

    const canCreate =
      permissions.includes("*") ||
      permissions.includes("import-file:create") ||
      permissions.includes("import-file:manage");

    if (!canCreate) {
      throw new AuthorizationError("You do not have permission to import files");
    }

    const importFileName = String(requestedImportName ?? "").trim() || originalFileName;
    const requestedState = String(requestedImportState ?? "").trim();

    if (!buffer?.length) {
      throw new ValidationError("Import file is required");
    }

    const workbook = xlsx.read(buffer, {
      type: "buffer",
      cellDates: true,
      cellText: true,
      dense: false,
    });
    if (!workbook.SheetNames.length) {
      throw new ValidationError("Import file has no worksheets");
    }

    const knownHeaderSet = new Set(FILE_CONTACT_IMPORT_KNOWN_HEADERS);
    const selectedWorksheet = getBestWorksheet(workbook, knownHeaderSet);
    if (!selectedWorksheet) {
      throw new ValidationError("Import file has no data rows");
    }

    const { sheet, rows } = selectedWorksheet;

    if (rows.length < 2) {
      throw new ValidationError("Import file has no data rows");
    }

    const { headerRowIndex } = selectedWorksheet.detection;
    // Data rows start right after the detected header row
    const dataStartIndex = headerRowIndex + 1;

    const rawHeaderRow = rows[headerRowIndex] as unknown[];
    const maxColumnCount = Math.max(getSheetMaxColumnCount(sheet, rows), rawHeaderRow.length);
    const headerDefinitions = Array.from({ length: maxColumnCount }).reduce<ImportHeaderDefinition[]>(
      (acc, _unused, index) => {
        const rawHeader = rawHeaderRow[index];
        const originalLabel = getHeaderLabel(rawHeader, getColumnFallbackLabel(index));
        const normalizedHeader = normalizeImportHeader(rawHeader);
        const baseKey = normalizedHeader
          ? getCanonicalHeaderKey(normalizedHeader)
          : `column_${xlsx.utils.encode_col(index).toLowerCase()}`;

        const hasAnyValue = rows
          .slice(dataStartIndex)
          .some((cells) => Array.isArray(cells) && String(cells[index] ?? "").trim() !== "");
        if (!hasAnyValue && !normalizedHeader) {
          return acc;
        }

        let key = baseKey;
        let duplicateCounter = 2;
        while (acc.some((header) => header.key === key)) {
          key = `${baseKey}_${duplicateCounter}`;
          duplicateCounter += 1;
        }

        acc.push({
          key,
          label: originalLabel,
          index,
        });
        return acc;
      },
      [],
    );

    const parsedRows = rows.slice(dataStartIndex).map((cells, rowIndex) => {
      const normalizedRow = headerDefinitions.reduce<Record<string, unknown>>(
        (acc, header) => {
          acc[header.key] = Array.isArray(cells) ? cells[header.index] : "";
          return acc;
        },
        {},
      );

      return {
        rowNumber: dataStartIndex + rowIndex + 1, // 1-based row number in the original file
        values: normalizedRow,
      };
    });

    const dataRows = parsedRows.filter((row) => !isEmptyImportRow(row.values));
    if (!dataRows.length) {
      throw new ValidationError("Import file has no valid data rows");
    }

    // Validate maximum row limit to prevent memory issues
    const MAX_IMPORT_ROWS = 10000;
    if (dataRows.length > MAX_IMPORT_ROWS) {
      throw new ValidationError(
        `Import file cannot exceed ${MAX_IMPORT_ROWS.toLocaleString()} rows. ` +
        `Your file has ${dataRows.length.toLocaleString()} rows. ` +
        `Please split into smaller files.`
      );
    }

    const errors: Array<{ row: number; message: string }> = [];
    const rowsToCreate: Array<Record<string, unknown>> = [];

    for (const row of dataRows) {
      // Only exact-match column names fill the standard DB columns.
      // Everything else goes into metadata preserving the file's original field names.
      const name = stripHtml(String(row.values.name ?? "").trim());

      const emails = parseDelimitedList(pickHeaderValue(row.values, FILE_CONTACT_IMPORT_EMAIL_HEADERS));
      const phoneNumbers = parseDelimitedList(pickHeaderValue(row.values, FILE_CONTACT_IMPORT_PHONE_HEADERS));
      const rawStatusValue = row.values.status;
      const rawStatusText = stripHtml(String(rawStatusValue ?? "").trim());
      const normalizedStatus = normalizeFileContactStatusValue(rawStatusValue);

      const companyId = stripHtml(String(row.values.company_id ?? "").trim());
      if (companyId && !isUuid(companyId)) {
        errors.push({ row: row.rowNumber, message: `Invalid company_id: ${companyId}` });
        continue;
      }

      const companyName = stripHtml(String(row.values.company_name ?? "").trim());
      const company = !companyId && companyName ? await companyCrudModel.findByName(companyName) : null;

      // Collect ALL unmatched fields into metadata (preserves original file field names)
      const unmatchedFields = extractUnmatchedFields(
        row.values,
        FILE_CONTACT_IMPORT_KNOWN_HEADERS,
        headerDefinitions,
        { includeEmpty: true },
      );

      // Parse explicit metadata column value (if the file has a "metadata" column)
      const explicitMetadata = parseMetadataValue(row.values.metadata);
      const statusMetadataLabel = getHeaderLabelByKey(headerDefinitions, "status", "status");
      const metadataFieldOrder: string[] = [];

      headerDefinitions.forEach((header) => {
        if (header.key === "metadata") {
          Object.keys(explicitMetadata).forEach((key) => pushUnique(metadataFieldOrder, key));
          return;
        }

        if (header.key === "status" && !normalizedStatus) {
          pushUnique(metadataFieldOrder, statusMetadataLabel);
          return;
        }

        if (!FILE_CONTACT_IMPORT_KNOWN_HEADERS.includes(header.key) && Object.prototype.hasOwnProperty.call(unmatchedFields, header.label)) {
          pushUnique(metadataFieldOrder, header.label);
        }
      });

      if (companyName) {
        pushUnique(metadataFieldOrder, "company_name");
      }
      pushUnique(metadataFieldOrder, "import_file_name");

      // Merge: explicit metadata + all unmatched file fields + system fields
      const metadata = {
        ...explicitMetadata,
        ...unmatchedFields,
        ...(!normalizedStatus && Object.prototype.hasOwnProperty.call(row.values, "status")
          ? { [statusMetadataLabel]: rawStatusText }
          : {}),
        ...(companyName ? { company_name: companyName } : {}),
        import_file_name: originalFileName,
        [FILE_CONTACT_METADATA_FIELD_ORDER_KEY]: metadataFieldOrder,
      };

      rowsToCreate.push({
        name: name || `Contact-${row.rowNumber}`,
        notes: stripHtml(String(row.values.notes ?? row.values.description ?? "").trim()) || null,
        company_id: companyId || company?.id || null,
        email: emails,
        phone_no: phoneNumbers,
        designation: stripHtml(String(row.values.designation ?? "").trim()) || null,
        city: stripHtml(String(row.values.city ?? "").trim()) || null,
        state: stripHtml(String(row.values.state ?? "").trim()) || null,
        pin: stripHtml(String(row.values.pin ?? row.values.pin_code ?? "").trim()) || null,
        metadata,
        status: normalizedStatus ?? "new",
      });
    }

    if (errors.length) {
      throw new ValidationError(
        errors
          .map((error) => `Row ${error.row}: ${error.message}`)
          .join("\n"),
      );
    }

    const derivedState = (() => {
      const distinctStates = new Set(
        rowsToCreate
          .map((row) => String(row.state ?? "").trim())
          .filter((state) => state.length > 0),
      );

      if (distinctStates.size === 1) {
        return Array.from(distinctStates)[0] ?? null;
      }

      return null;
    })();

    const importFileState = requestedState || derivedState;

    const transaction = await Database.beginTransaction();
    let importFile: any = null;

    try {
      importFile = await importFileModel.create(
        {
          name: importFileName,
          state: importFileState || null,
          created_by: currentUser.id,
        },
        transaction,
      );

      await fileContactModel.createMany(
        rowsToCreate.map((row) => ({
          ...row,
          import_file_id: importFile.id,
          created_by: currentUser.id,
          updated_by: currentUser.id,
        })),
        transaction,
      );

      await Database.commitTransaction(transaction);

      logger.info("File contacts imported successfully", {
        importFileId: importFile.id,
        importedCount: rowsToCreate.length,
        userId: currentUser.id,
      });
    } catch (error) {
      await Database.rollbackTransaction(transaction);
      throw error;
    }

    return {
      import_file: await importFileModel.findById(importFile.id),
      imported_count: rowsToCreate.length,
      failed_count: 0,
      imported_names: rowsToCreate.map((row) => String(row.name ?? "")),
      fields: {
        standard: headerDefinitions
          .filter((header) => knownHeaderSet.has(header.key))
          .map((header) => header.key),
        metadata: headerDefinitions
          .filter((header) => !knownHeaderSet.has(header.key))
          .map((header) => header.label),
      },
    };
  };
};

export default importContactsToFileUsecase;
