import { useEffect, useState } from "react";
import { Download } from "lucide-react";

// A hosted demo runs inside another page's frame, where the browser blocks file
// downloads and printing. There, exports are copied as a table instead.
export const framed = window.self !== window.top;

export function ExportButton({
  name,
  rows,
  label = "Export CSV",
}: {
  name: string;
  rows: () => (string | number)[][];
  label?: string;
}) {
  const [note, setNote] = useState("");
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(""), 4000);
    return () => clearTimeout(timer);
  }, [note]);

  function run() {
    const table = rows();
    if (framed) {
      // Tabs, so that pasting into Excel fills separate columns.
      const text = table.map((r) => r.join("\t")).join("\n");
      Promise.resolve()
        .then(() => navigator.clipboard.writeText(text))
        .then(
          () => setNote("Copied. Paste into Excel"),
          () => setNote("Copying is blocked here"),
        );
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([table.map((r) => r.join(",")).join("\r\n")], {
        type: "text/csv",
      }),
    );
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <button className="outline" onClick={run} aria-live="polite">
      <Download />
      {note || (framed ? "Copy table" : label)}
    </button>
  );
}
