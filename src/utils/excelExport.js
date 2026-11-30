import * as XLSX from "xlsx";

function sanitizeCell(value) {
  const str = String(value ?? "");
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : value;
}

/**
 * Generates and downloads a multi-sheet .xlsx workbook with formula-injection protection.
 */
export function downloadExcel(filename, sheets) {
  const workbook = XLSX.utils.book_new();

  sheets.forEach(({ name, headers, rows }) => {
    const safeRows = rows.map((row) => row.map(sanitizeCell));
    const data = [headers.map(sanitizeCell), ...safeRows];
    const worksheet = XLSX.utils.aoa_to_sheet(data);

    worksheet["!cols"] = headers.map((header, colIdx) => {
      const maxLen = Math.max(
        String(header ?? "").length,
        ...safeRows.map((row) => String(row[colIdx] ?? "").length)
      );
      return { wch: Math.min(Math.max(maxLen + 3, 12), 48) };
    });

    XLSX.utils.book_append_sheet(workbook, worksheet, name.slice(0, 31));
  });

  const finalName = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
  XLSX.writeFile(workbook, finalName);
}
