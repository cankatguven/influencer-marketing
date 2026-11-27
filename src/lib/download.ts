export function DownloadCSV(
  filename: string,
  headers: string[],
  rows: (string | number)[][],
) {
  const text = [headers, ...rows]
    .map((row) =>
      row
        .map((value) => {
          let s = String(value);
          if (/^[=+@-]/.test(s)) s = "'" + s;
          return '"' + s.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\n");
  const url = URL.createObjectURL(
    new Blob([text], { type: "text/csv;charset=utf-8;" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
