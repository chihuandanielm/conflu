import { useId, useState } from "react";
import { pathChoices } from "../model.ts";
import { SingleChoice, type Choice } from "./SingleChoice.tsx";

/**
 * Enter in the search box picks the first match, as in the major list.
 * Paths common for the major first; every other path behind "See all paths", grouped by area (phase 4); a search box
 * that looks through all of them; "Still exploring" always last.
 */
export function TrackPicker({ majorId, value, onSelect, labelledBy, invalid, describedBy }: {
  majorId?: string; value?: string; onSelect: (id: string) => void; labelledBy: string; invalid?: boolean; describedBy?: string;
}) {
  const [q, setQ] = useState("");
  const inputId = useId();
  const [showAll, setShowAll] = useState(() => !!value && !pathChoices(majorId, "", false).choices.some((c) => c.id === value));
  const { choices: found, hidden } = pathChoices(majorId, q, showAll);
  const choices: Choice<string>[] = found.map((c) => ({ value: c.id, label: c.track.name, description: c.track.description, section: c.section }));
  const searching = q.trim().length > 0;
  const matches = found.filter((c) => c.id !== "exploring").length;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <label htmlFor={inputId} className="sr-only">Search paths</label>
        <input id={inputId} type="search" aria-describedby={labelledBy} value={q} autoComplete="off" placeholder="Search paths"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { const first = found.find((c) => c.id !== "exploring"); if (e.key === "Enter" && searching && first) { e.preventDefault(); e.stopPropagation(); onSelect(first.id); } }}
          className="min-h-12 w-full border-0 border-b-[1.5px] border-blue bg-sage px-0 text-body placeholder:text-blue" />
      </div>
      <p className="sr-only" aria-live="polite">{searching ? `${matches} paths match` : ""}</p>
      {(showAll || searching) && (
        <p className="text-small">Any path works from any major. Where yours doesn't usually lead there, the plan adds bridge steps.</p>
      )}
      {searching && matches === 0 && <p>No paths match. Try another word, or pick Still exploring.</p>}
      {/* No number keys: the list runs past nine, and the numbers stopped at 9. */}
      <SingleChoice labelledBy={labelledBy} numberKeys={false} invalid={invalid} describedBy={describedBy} value={value} onSelect={onSelect} choices={choices} />
      {hidden > 0 && (
        <button type="button" aria-expanded={false} onClick={() => setShowAll(true)}
          className="btn btn--text self-start">
          See all paths ({hidden} more)
        </button>
      )}
    </div>
  );
}
