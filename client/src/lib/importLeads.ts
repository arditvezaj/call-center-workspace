import type { ImportLeadRow } from "@/types/lead";

export const MAX_IMPORT_ROWS = 1000;

export type ParsedImport = {
  /** `line` is where the row starts in the file. */
  rows: { line: number; lead: ImportLeadRow }[];
  ignoredColumns: string[];
};

const FIELD_HEADERS: Record<keyof ImportLeadRow, string[]> = {
  name: ["name", "fullname", "leadname", "contactname", "lead", "contact"],
  company: ["company", "companyname", "organization", "organisation", "account"],
  email: ["email", "emailaddress", "mail"],
  phone: ["phone", "phonenumber", "telephone", "tel", "mobile", "mobilephone"],
  status: ["status", "leadstatus"],
  opportunityValue: ["opportunityvalue", "opportunity", "value", "dealvalue"],
  lastContactAt: ["lastcontact", "lastcontactat", "lastcontacted"],
};

/** Reads UTF-8, falling back to the encoding older Excel versions save. */
export async function readCsvFile(file: File) {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export function parseLeadsCsv(source: string): ParsedImport {
  const text = source.replace(/^\uFEFF/, "");
  const [header, ...records] = parseCsv(text, detectDelimiter(text)).filter(
    ({ cells }) => cells.some((cell) => cell.trim()),
  );

  if (!header) throw new Error("The file is empty.");

  const fields = header.cells.map(findField);
  if (!fields.includes("name")) {
    throw new Error('The file needs a header row with a "Name" column.');
  }
  if (records.length === 0) {
    throw new Error("The file has a header row but no leads.");
  }
  if (records.length > MAX_IMPORT_ROWS) {
    throw new Error(
      `The file has ${records.length} leads. Import up to ${MAX_IMPORT_ROWS} at a time.`,
    );
  }

  return {
    rows: records.map(({ line, cells }) => {
      const lead: ImportLeadRow = {};
      fields.forEach((field, index) => {
        const value = cleanValue(field, cells[index] ?? "");
        if (field && value && !lead[field]) lead[field] = value;
      });
      return { line, lead };
    }),
    ignoredColumns: header.cells.filter(
      (cell, index) => cell.trim() && !fields[index],
    ),
  };
}

function findField(header: string) {
  const key = header.toLowerCase().replace(/[^a-z0-9]/g, "");
  return (Object.keys(FIELD_HEADERS) as (keyof ImportLeadRow)[]).find((field) =>
    FIELD_HEADERS[field].includes(key),
  );
}

function cleanValue(field: keyof ImportLeadRow | undefined, cell: string) {
  // Our export prefixes formula-like text with an apostrophe.
  const value = cell.trim().replace(/^'(?=\s*[=+\-@])/, "");

  if (field === "status") return value.toUpperCase().replace(/[\s-]+/g, "_");
  if (field === "opportunityValue") {
    const amount = value.replace(/[$€£\s]/g, "");
    return /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(amount)
      ? amount.replaceAll(",", "")
      : amount;
  }
  return value;
}

/** Excel separates cells with semicolons in many European locales. */
function detectDelimiter(text: string) {
  const header = text.trimStart().split(/\r|\n/, 1)[0];
  const count = (delimiter: string) => header.split(delimiter).length;
  return [",", ";", "\t"].reduce((best, delimiter) =>
    count(delimiter) > count(best) ? delimiter : best,
  );
}

function parseCsv(text: string, delimiter: string) {
  const records: { line: number; cells: string[] }[] = [];
  let line = 1;
  let record = { line, cells: [] as string[] };
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const isNewline =
      char === "\n" || (char === "\r" && text[i + 1] !== "\n");
    if (isNewline) line++;

    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && !cell.trim()) {
      cell = "";
      quoted = true;
    } else if (char === delimiter) {
      record.cells.push(cell);
      cell = "";
    } else if (isNewline) {
      record.cells.push(cell);
      records.push(record);
      record = { line, cells: [] };
      cell = "";
    } else if (char !== "\r") cell += char;
  }

  if (quoted) {
    throw new Error(
      `The file has an unclosed quote in the row starting on line ${record.line}.`,
    );
  }
  record.cells.push(cell);
  records.push(record);
  return records;
}
