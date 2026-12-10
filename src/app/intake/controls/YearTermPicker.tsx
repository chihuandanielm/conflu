import { useEffect, useId, useRef, useState } from "react";
import { intake } from "../../data/dataset.ts";
import type { Answers } from "../model.ts";
import { SingleChoice } from "./SingleChoice.tsx";
import { midSentence } from "../../resources/format.ts";

type YearTerm = (typeof intake.yearTerms)[number];
const FIFTH = "5+";
/** "Second year, fall semester" → ["Second year", "Fall semester"]. Labels come from data/intake.json yearTerms. */
const split = (t: YearTerm) => { const [y, s = ""] = t.label.split(", "); return [y, s.charAt(0).toUpperCase() + s.slice(1)] as const; };
const YEARS = [...new Map(intake.yearTerms.map((t) => [t.id === FIFTH ? FIFTH : String(t.year), split(t)[0]])).entries()]
  .map(([value, label]) => ({ value, label }));

export type YearPatch = Pick<Answers, "year" | "semester" | "yearTerm">;

/**
 * Year and semester in two small steps instead of one list of nine: pick the year (5 choices), then that pick
 * collapses to a summary with "Change year" and fall/spring takes its place. "Fifth year or later" needs no semester.
 */
export function YearTermPicker({ a, onPick, invalid, describedBy }: {
  a: Answers; onPick: (patch: YearPatch) => void; invalid?: boolean; describedBy?: string;
}) {
  const yearValue = a.yearTerm === FIFTH ? FIFTH : a.year ? String(a.year) : undefined;
  const [editing, setEditing] = useState(!yearValue);
  const yearsId = useId(), semId = useId();
  const semGroup = useRef<HTMLDivElement>(null);
  const justPicked = useRef(false);
  const year = YEARS.find((y) => y.value === yearValue);
  const terms = intake.yearTerms.filter((t) => t.id !== FIFTH && String(t.year) === yearValue);

  // After a year is picked, the year list goes away; put focus on the semester choice that replaces it.
  useEffect(() => {
    if (justPicked.current && !editing) { justPicked.current = false; semGroup.current?.querySelector<HTMLButtonElement>("[role=radio]")?.focus(); }
  }, [editing]);

  const pickYear = (v: string) => {
    justPicked.current = true;
    setEditing(false);
    if (v === FIFTH) { const t = intake.yearTerms.find((x) => x.id === FIFTH)!; onPick({ yearTerm: t.id, year: t.year as 4, semester: t.semester as 2 }); return; }
    if (v === yearValue) return; // same year: keep the semester already picked
    onPick({ year: Number(v) as 1 | 2 | 3 | 4, semester: undefined, yearTerm: undefined });
  };

  if (editing || !year) {
    return (
      <div className="flex flex-col gap-2">
        <p id={yearsId} className="text-small">Which year are you in?</p>
        <SingleChoice labelledBy={yearsId} value={yearValue} onSelect={pickYear}
          choices={YEARS} invalid={invalid && !yearValue} describedBy={!yearValue ? describedBy : undefined} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {/* The picked year, kept as a selected (solid blue) row; "Change year" brings the list back. */}
      <div className="on-blue flex min-h-[54px] items-center gap-3 border-y-[1.5px] border-violet bg-violet px-3 py-1 text-sage">
        <span className="flex-1">{year.label}</span>
        <button type="button" onClick={() => setEditing(true)} className="btn btn--text">Change year</button>
      </div>
      {terms.length > 0 && (
        <div ref={semGroup} className="flex flex-col gap-2">
          <p id={semId} className="text-small">Which semester of your {midSentence(year.label)}?</p>
          <SingleChoice labelledBy={semId} value={a.yearTerm ?? terms.find((t) => t.semester === a.semester)?.id}
            onSelect={(id) => { const t = terms.find((x) => x.id === id)!; onPick({ yearTerm: t.id, year: t.year as 1 | 2 | 3 | 4, semester: t.semester as 1 | 2 }); }}
            choices={terms.map((t) => ({ value: t.id, label: split(t)[1] }))} invalid={invalid} describedBy={describedBy} />
        </div>
      )}
    </div>
  );
}
