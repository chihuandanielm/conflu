import { useState } from "react";
import { rankOptions, type ChecklistOption } from "../model.ts";
import { ChipList } from "./ChipChecklist.tsx";

/**
 * Skills or certifications: one list, most relevant first, then a "+" chip for the rest. With `order` (the skills
 * step, M04) the first part is `order.first`; without it, the first `initial` of the track-and-major ranking.
 * A picked chip always stays in view.
 */
export function RankedChips({ options, majorId, trackId, selected, onToggle, label, initial = 8, order }: {
  options: ChecklistOption[]; majorId?: string; trackId?: string; selected: string[]; onToggle: (id: string) => void; label: string; initial?: number;
  order?: { first: ChecklistOption[]; rest: ChecklistOption[] } | null;
}) {
  const ranked = order ? [...order.first, ...order.rest] : rankOptions(options, majorId, trackId);
  const lead = order ? order.first.length : initial;
  const [expanded, setExpanded] = useState(false);
  const [focusId, setFocusId] = useState<string | null>(null);
  const shown = expanded ? ranked : ranked.filter((o, i) => i < lead || selected.includes(o.id));
  const hidden = ranked.filter((o) => !shown.includes(o));
  return (
    <ChipList label={label} chips={shown} selected={selected} onToggle={onToggle} focusId={focusId}
      more={hidden.length ? { count: hidden.length, label, onExpand: () => { setExpanded(true); setFocusId(hidden[0].id); } } : undefined} />
  );
}
