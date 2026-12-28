import React, { useEffect, useRef, useState } from "react";
import { Search as Glass, CornerDownLeft } from "lucide-react";

export type Item = {
  group: string;
  label: string;
  hint: string;
  // Extra words that find the item without being shown.
  also?: string;
  icon: React.ComponentType;
  run: () => void;
};

// One box that finds machines, pages, people and actions.
export default function Search({
  items,
  close,
}: {
  items: Item[];
  close: () => void;
}) {
  const [q, Q] = useState(""),
    [k, K] = useState(0),
    list = useRef<HTMLDivElement>(null),
    // Read before the input takes focus, so closing can hand focus back.
    [before] = useState(() => document.activeElement as HTMLElement | null);
  useEffect(() => () => before?.focus?.(), []);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  // Each word must start a word of the result; a single letter must be a whole
  // word, so "factory b" does not match every "battery".
  const found = items
    .filter((it) => {
      const tokens = [it.label, it.hint, it.group, it.also || ""]
        .join(" ")
        .toLowerCase()
        .split(/[^a-z0-9]+/);
      return words.every((w) =>
        tokens.some((k) => (w.length > 1 ? k.startsWith(w) : k === w)),
      );
    })
    .slice(0, 40);
  const at = Math.min(k, found.length - 1);
  useEffect(() => {
    list.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [at, q]);
  function pick(it: Item) {
    close();
    it.run();
  }
  return (
    <>
      <div className="veil dim" onClick={close} />
      <div className="palette" role="dialog" aria-label="Search everything">
        <label>
          <Glass />
          <input
            autoFocus
            placeholder="Try “chiller”, “factory b battery”, “bill” or a name"
            aria-label="Search everything"
            value={q}
            onChange={(e) => {
              Q(e.target.value);
              K(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") close();
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                K(
                  Math.max(
                    0,
                    Math.min(
                      found.length - 1,
                      at + (e.key === "ArrowDown" ? 1 : -1),
                    ),
                  ),
                );
              }
              if (e.key === "Enter" && found[at]) {
                // Otherwise the same key press clicks whatever gets focus next.
                e.preventDefault();
                pick(found[at]);
              }
              if (e.key === "Tab") e.preventDefault();
            }}
          />
        </label>
        <div className="results" role="listbox" ref={list}>
          {found.map((it, i) => {
            const Icon = it.icon;
            return (
              <React.Fragment key={it.group + it.label + it.hint}>
                {it.group !== found[i - 1]?.group && <h4>{it.group}</h4>}
                <button
                  role="option"
                  aria-selected={i === at}
                  onPointerMove={() => K(i)}
                  onClick={() => pick(it)}
                >
                  <Icon />
                  {it.label}
                  <span className="fill" />
                  <small>{it.hint}</small>
                  {i === at && <CornerDownLeft />}
                </button>
              </React.Fragment>
            );
          })}
          {!found.length && <p>Nothing matches “{q}”.</p>}
        </div>
      </div>
    </>
  );
}
