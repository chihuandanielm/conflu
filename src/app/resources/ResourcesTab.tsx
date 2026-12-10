import { cardIdentity } from "../data/resources.ts";
import { useId, useMemo, useState, type ReactNode } from "react";
import type { Plan, PlanInput } from "../../engine/types.ts";
import { SectionHead } from "../results/SectionHead.tsx";
import { ResourceCard } from "./ResourceCard.tsx";
import { applyFilters, byGroup, emptyActions, filterOptions, isNow, noFilters, startHere, startHereLead, tailoredResources, thisSemester, whyListed, type ResourceFilters } from "./tailor.ts";

const PER_GROUP = 6;

/**
 * A text toggle: plain blue text, solid blue while on (design/DESIGN.md §7.4b filters), with the number of resources it
 * would show beside its name (audit 2026-12-07). One that would show nothing says 0 and can't be pressed.
 */
function Toggle({ on, onClick, children, label, disabled, count }: { on: boolean; onClick: () => void; children: ReactNode; label?: string; disabled?: boolean; count?: number }) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} disabled={disabled} onClick={onClick}
      className={`min-h-12 border-[1.5px] px-3 transition-colors duration-[140ms] ease-confluence disabled:cursor-not-allowed disabled:border-dashed disabled:border-blue
        ${on ? "border-blue bg-blue text-sage" : "border-transparent bg-sage text-blue hover:border-blue"}`}>
      {children}{count !== undefined && <>{" "}<span className="ml-1 font-mono text-fact">{count}</span></>}
    </button>
  );
}

/**
 * All resources (design/DESIGN.md §7.4b): filters as rows of text toggles, each with its count, and "Clear"; then the
 * boxes in a grid, grouped by data/ui/resources.json, each group under a heading with its count and a shore above. The
 * filter logic is in tailor.ts. It opens on this semester (thisSemester), with Start here on top (docs/RESOURCES_PLAN.md).
 */
export function ResourcesTab({ plan, input }: { plan: Plan; input: PlanInput }) {
  const all = useMemo(() => tailoredResources(plan, input), [plan, input]);
  const now = useMemo(() => thisSemester(plan), [plan]);
  const hasNow = all.some((t) => isNow(t, now));
  const [f, setF] = useState<ResourceFilters>(() => ({ ...noFilters, now: hasNow ? now : null }));
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const filtersId = useId();
  const shown = applyFilters(all, f);
  const groups = byGroup(shown);
  const rows = filterOptions(all, f, hasNow ? now : null);
  const hasIdentity = all.some((t) => t.forYou) || (input.identity ?? []).length > 0;
  const filtered = f.group !== "all" || f.scope !== "all" || f.pay !== "all" || f.forYou;
  const thisTerm = !!f.now;
  const forYouCount = applyFilters(all, { ...f, forYou: true }).length;
  // A button that is on turns its row back to "all" when pressed again, as before.
  const press = (rowId: string, o: { id: string; on: boolean; patch: Partial<ResourceFilters> }) =>
    setF({ ...f, ...(o.on && rowId !== "when" && o.id !== "all" ? (rowId === "type" ? { group: "all" } : rowId === "where" ? { scope: "all" } : { pay: "all" }) : o.patch) });
  const rowView = (name: string, children: ReactNode) => (
    <div role="group" aria-label={name} className="flex items-start gap-2">
      <span className="fact w-14 flex-none pt-[15px]">{name}</span>
      <div className="flex flex-wrap items-center gap-1">{children}</div>
    </div>
  );
  const toggles = (r: (typeof rows)[number]) => r.options.map((o) => (
    <Toggle key={o.id} on={o.on} disabled={o.disabled} count={o.count} onClick={() => press(r.id, o)}>{o.label}</Toggle>
  ));
  const when = rows.find((r) => r.id === "when");

  return (
    <section aria-labelledby="res-h" className="flex flex-col gap-6">
      <div>
        <h2 id="res-h" className="text-h2">{thisTerm ? "Resources for this semester" : "All resources for your plan"}</h2>
        {/* Two short lines (owner, 2026-12-10), then the dates caveat as a small fact. */}
        <p className="mt-2 max-w-[44em]">
          {thisTerm ? "What you can use or apply to this semester: what this semester's steps need, and the programs, scholarships, clubs, and research open to your year, path, and major."
            : "Everything for your plan, including what later semesters' steps will need."}
        </p>
        <p className="mt-2 max-w-[44em]">Best for you first: what your steps need {thisTerm ? "now" : "soonest"}, then your path and major{input.school !== "other" ? ", your Rutgers campus" : ""}, what is open now, and what pays.</p>
        <p className="fact mt-2 max-w-[44em]">Dates are the usual ones. Check each program's site for this year's dates and eligibility.</p>
      </div>

      {/* On a phone the filters fold behind one button, so the first resource is on the first screen; wide screens show them. */}
      <button type="button" aria-expanded={showFilters} aria-controls={filtersId} onClick={() => setShowFilters((x) => !x)}
        className="btn btn--tight self-start min-[720px]:hidden">
        {showFilters ? "Hide filters" : `Filter${filtered ? " (on)" : ""}`}
      </button>
      {/* When: always visible, phone included, because it decides how long the list is. */}
      {when && rowView("When", toggles(when))}
      <div id={filtersId} className={`flex-col gap-2 min-[720px]:flex ${showFilters ? "flex" : "hidden"}`}>
        {rows.filter((r) => r.id !== "when").map((r) => <div key={r.id}>{rowView(r.label, toggles(r))}</div>)}
        {rowView("You", <>
          <Toggle on={f.forYou} disabled={!hasIdentity || (forYouCount === 0 && !f.forYou)} count={hasIdentity ? forYouCount : undefined}
            label={hasIdentity ? `For students like me ${forYouCount}` : "For students like me"} onClick={() => setF({ ...f, forYou: !f.forYou })}>For students like me</Toggle>
          {filtered && <button type="button" className="btn btn--text ml-2" onClick={() => setF({ ...noFilters, now: f.now })}>Clear</button>}
        </>)}
        {!hasIdentity && <p className="text-small">“For students like me” uses the optional questions about you, which you skipped. Edit your answers to use it.</p>}
      </div>

      <p className="fact" aria-live="polite">Showing {shown.length} of {all.length} resources.</p>

      {/* Start here (docs/RESOURCES_PLAN.md D): the best of each key kind, on the "look here first" panel. Shown while the
          list is long enough to need it and no single type is picked; each one is also listed under its type below. */}
      {f.group === "all" && shown.length > 6 && (
        <section aria-labelledby="res-start" className="flex flex-col gap-4 border-[1.5px] border-ochre bg-sand p-4 text-ink min-[720px]:p-5">
          <div>
            <h2 id="res-start" className="text-h2">Start here</h2>
            <p className="mt-1 text-small">{startHereLead(thisTerm)} Each one is also listed under its type below.</p>
          </div>
          <ul className="grid grid-cols-1 gap-4 min-[720px]:grid-cols-[repeat(auto-fill,minmax(340px,1fr))]">
            {startHere(shown).map((t) => <li key={t.resource.id}><ResourceCard t={t} identity={cardIdentity(input)} why={whyListed(t, input)} /></li>)}
          </ul>
        </section>
      )}

      {groups.length === 0 ? (
        <div className="notice flex flex-col gap-2">
          <p>Nothing matches these filters. These would show some:</p>
          <div className="flex flex-wrap gap-2">
            {emptyActions(all, f).map((w) => (
              <button key={w.label} type="button" className="btn btn--text" onClick={() => setF({ ...f, ...w.patch })}>
                {w.label}: show {w.count}
              </button>
            ))}
          </div>
        </div>
      ) : groups.map((g) => {
        const expanded = open.has(g.id);
        const items = expanded ? g.items : g.items.slice(0, PER_GROUP);
        return (
          <section key={g.id} aria-labelledby={`rg-${g.id}`} className="flex flex-col gap-4">
            <SectionHead id={`rg-${g.id}`} title={g.label} count={`${g.items.length}`} />
            <ul className="grid grid-cols-1 gap-4 min-[720px]:grid-cols-[repeat(auto-fill,minmax(340px,1fr))]">
              {items.map((t) => <li key={t.resource.id}><ResourceCard t={t} identity={cardIdentity(input)} why={whyListed(t, input)} /></li>)}
            </ul>
            {g.items.length > PER_GROUP && !expanded && (
              <button type="button" aria-expanded={false} onClick={() => setOpen(new Set(open).add(g.id))} className="btn btn--text self-start">
                Show all {g.items.length}
              </button>
            )}
          </section>
        );
      })}
    </section>
  );
}
