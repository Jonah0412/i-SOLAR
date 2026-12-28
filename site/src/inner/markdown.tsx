// Just enough markdown for the articles and legal pages: headings, paragraphs
// and lists.
import React from "react";

export function Markdown({ source }: { source: string }) {
  return (
    <>
      {source.trim().split(/\n\s*\n|\n(?=## )|(?<=^## .*)\n/m).map((block, i) => {
        const lines = block.trim().split("\n");
        if (lines[0].startsWith("## ")) return <h2 key={i}>{lines[0].slice(3)}</h2>;
        const first = lines.findIndex((line) => line.startsWith("- "));
        if (first === -1) return <p key={i}>{lines.join(" ")}</p>;
        const rest = lines.slice(first);
        const items = rest.filter((line) => line.startsWith("- "));
        const after = rest.filter((line) => !line.startsWith("- "));
        return (
          <React.Fragment key={i}>
            {first > 0 && <p>{lines.slice(0, first).join(" ")}</p>}
            <ul>
              {items.map((line, j) => (
                <li key={j}>{line.slice(2)}</li>
              ))}
            </ul>
            {after.length > 0 && <p>{after.join(" ")}</p>}
          </React.Fragment>
        );
      })}
    </>
  );
}
