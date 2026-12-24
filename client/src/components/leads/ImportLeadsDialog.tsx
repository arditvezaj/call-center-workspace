import { type ChangeEvent, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  MAX_IMPORT_ROWS,
  type ParsedImport,
  parseLeadsCsv,
  readCsvFile,
} from "@/lib/importLeads";
import { importLeads } from "@/services/api";

const PREVIEW_ROWS = 5;

export function ImportLeadsDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [parsed, setParsed] = useState<ParsedImport | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const importMutation = useMutation({
    mutationFn: ({ rows }: ParsedImport) =>
      importLeads(rows.map(({ lead }) => lead)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["leads"] }),
  });
  const result = importMutation.data;
  const error =
    fileError ??
    (importMutation.error
      ? `Failed to import leads. ${importMutation.error.message}`
      : null);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    importMutation.reset();
    setParsed(null);
    setFileError(null);
    try {
      setParsed(parseLeadsCsv(await readCsvFile(file)));
    } catch (cause) {
      setFileError(
        cause instanceof Error ? cause.message : "Unable to read the file.",
      );
      // Lets the same file be chosen again after it is fixed.
      input.value = "";
    }
  }

  return (
    <div className="fixed inset-0 z-10 grid place-items-center bg-slate-950/40 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-leads-title"
        className="grid max-h-[calc(100vh-2rem)] w-full max-w-2xl gap-4 overflow-y-auto rounded-lg bg-white p-5 shadow-xl"
      >
        <div>
          <h2
            id="import-leads-title"
            className="text-lg font-semibold text-slate-950"
          >
            Import leads
          </h2>
          <p className="text-sm text-slate-500">
            Choose a CSV file with a header row and up to {MAX_IMPORT_ROWS}{" "}
            leads. Name is required. Company, email, phone, status, opportunity
            value, and last contact are optional. Duplicates are skipped.
          </p>
        </div>

        {result ? null : (
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            CSV file
            <input
              type="file"
              accept=".csv,text/csv"
              disabled={importMutation.isPending}
              onChange={handleFile}
              className="rounded-md border border-slate-300 p-2 text-sm font-normal"
            />
          </label>
        )}

        {error ? (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        ) : null}

        {parsed && !result ? <ImportPreview parsed={parsed} /> : null}

        {parsed && result ? (
          <div className="grid gap-3 text-sm">
            <p role="status" className="font-semibold text-slate-950">
              Imported {result.created} of {parsed.rows.length} leads.
              {result.skipped.length > 0
                ? ` Skipped ${result.skipped.length}.`
                : ""}
            </p>
            {result.skipped.length > 0 ? (
              <ul className="grid max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200">
                {result.skipped.map(({ index, reason, message }) => (
                  <li key={index} className="px-3 py-2 text-slate-600">
                    <span className="font-medium text-slate-950">
                      Line {parsed.rows[index].line}:{" "}
                      {parsed.rows[index].lead.name ?? "No name"}
                    </span>{" "}
                    - {reason === "DUPLICATE" ? "Duplicate" : "Invalid"}:{" "}
                    {message}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={importMutation.isPending}
            className="h-10 rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            {result ? "Done" : "Cancel"}
          </button>
          {result ? null : (
            <button
              type="button"
              onClick={() => parsed && importMutation.mutate(parsed)}
              disabled={!parsed || importMutation.isPending}
              className="h-10 rounded-md bg-slate-950 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {importMutation.isPending ? "Importing..." : "Import"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function ImportPreview({ parsed }: { parsed: ParsedImport }) {
  const { rows, ignoredColumns } = parsed;

  return (
    <div className="grid gap-2 text-sm text-slate-600">
      <p className="font-semibold text-slate-950">
        {rows.length} {rows.length === 1 ? "lead" : "leads"} found
      </p>
      <div className="overflow-x-auto rounded-md border border-slate-200">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              {["Name", "Company", "Email", "Phone"].map((label) => (
                <th key={label} className="px-3 py-2 font-semibold">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.slice(0, PREVIEW_ROWS).map(({ line, lead }) => (
              <tr key={line}>
                {[lead.name, lead.company, lead.email, lead.phone].map(
                  (value, index) => (
                    <td key={index} className="px-3 py-2">
                      {value ?? "-"}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > PREVIEW_ROWS ? (
        <p>And {rows.length - PREVIEW_ROWS} more.</p>
      ) : null}
      {ignoredColumns.length > 0 ? (
        <p>Columns not imported: {ignoredColumns.join(", ")}</p>
      ) : null}
    </div>
  );
}
