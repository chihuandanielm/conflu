import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { IntakeFlow, INTAKE_KEY } from "./intake/IntakeFlow.tsx";
import type { Answers } from "./intake/model.ts";
import { ResultsPage } from "./results/ResultsPage.tsx";
import { Explore } from "./explore/Explore.tsx";
import { clearSaved, createSaved, isOutdated, loadSaved, persist, PLAN_KEY, refresh, type SavedPlan } from "./state/plan.ts";
import { remove, useOtherTabChanges } from "./state/storage.ts";
import { STEPS_KEY } from "./state/steps.ts";
import { COURSES_KEY } from "./requirements/requirements.ts";
import { parseShareHash } from "./state/share.ts";
import { todayISO } from "./today.ts";

type View = { name: "intake"; startAt?: "review" | "study"; key: number; shared?: Answers; brokenLink?: true } | { name: "results"; tab?: "map" } | { name: "explore" };

/** The "Not sure yet?" page has its own address, so a counselor can share it. It is the only hash that stays. */
const EXPLORE_HASH = "#explore";

/**
 * A shared link opens the review screen pre-filled. The hash is cleared at once so answers don't linger in the address bar.
 * A plan link that can't be read (cut off in a message, mistyped) opens the landing with a word that it didn't work.
 */
function initialView(): View {
  if (typeof window !== "undefined" && window.location.hash === EXPLORE_HASH) return { name: "explore" };
  const shared = typeof window !== "undefined" ? parseShareHash(window.location.hash) : null;
  const planLink = window.location.hash.startsWith("#plan=");
  if (window.location.hash) history.replaceState(null, "", window.location.pathname + window.location.search);
  if (shared) return { name: "intake", startAt: "review", key: 0, shared };
  return planLink ? { name: "intake", key: 0, brokenLink: true } : { name: "intake", key: 0 };
}
/**
 * The app: the landing and the questions (IntakeFlow), then the results. Screens change by fading (design/DESIGN.md §8).
 * The landing's "How it works" story ends on a frozen sample plan (landing/story/Story.tsx), held in memory only.
 */
export function App() {
  const [view, setView] = useState<View>(initialView);
  const [saved, setSaved] = useState<SavedPlan | null>(loadSaved);
  const reduce = useReducedMotion();

  const update = useCallback((s: SavedPlan) => { setSaved(s); persist(s); }, []);
  // Another tab saved (a goal marked done, a new plan, Start over): take its copy before this tab writes again.
  // If it started over there, this tab goes back to the landing too, rather than results with no plan.
  useOtherTabChanges(PLAN_KEY, () => {
    const next = loadSaved();
    setSaved(next);
    if (!next) setView((v) => (v.name === "results" ? { name: "intake", key: 1 } : v));
  });
  const startOver = useCallback(() => {
    // Ticked steps and courses go too, so the next student on a shared computer starts clean.
    remove(INTAKE_KEY); remove(STEPS_KEY); remove(COURSES_KEY); clearSaved(); setSaved(null);
    setView((v) => ({ name: "intake", key: (v.name === "intake" ? v.key : 0) + 1 }));
  }, []);

  // Keep the address in step: #explore while the page shows, nothing otherwise. Typing #explore opens it.
  useEffect(() => {
    const want = view.name === "explore" ? EXPLORE_HASH : "";
    if (window.location.hash !== want) history.replaceState(null, "", window.location.pathname + window.location.search + want);
  }, [view.name]);
  useEffect(() => {
    const onHash = () => { if (window.location.hash === EXPLORE_HASH) setView({ name: "explore" }); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const toLanding = useCallback(() => setView((v) => ({ name: "intake", key: (v.name === "intake" ? v.key : 0) + 1 })), []);
  // Browser Back from the plan or the Explore page (audit jkno-08): the questions' history entry is the one that pops,
  // so go to the landing, which offers "Continue your plan". The questions handle their own Back (IntakeFlow).
  const viewName = view.name;
  useEffect(() => {
    if (viewName === "intake") return;
    const onPop = () => { if (window.location.hash !== EXPLORE_HASH) toLanding(); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [viewName, toLanding]);

  let screen: ReactNode;
  if (view.name === "explore") {
    screen = <Explore onBack={toLanding} onBuild={() => setView({ name: "intake", startAt: "study", key: Date.now() })} />;
  } else if (view.name === "intake") {
    screen = (
      <IntakeFlow key={view.key} startAt={view.startAt} initialAnswers={view.shared}
        onBuild={(a: Answers) => { update(createSaved(a, todayISO(), saved)); setView({ name: "results" }); }}
        onContinuePlan={saved ? () => {
          // Same data: re-run for today's date so the current term stays right. Older data: show it as saved, with a refresh notice.
          if (!isOutdated(saved)) update(refresh(saved, todayISO()));
          // A finalized map: "See my map" opens the Map tab. Otherwise the plan opens where it always does.
          setView({ name: "results", ...(saved.finalized ? { tab: "map" as const } : {}) });
        } : undefined}
        mapReady={!!saved?.finalized} brokenLink={view.brokenLink}
        onExplore={() => setView({ name: "explore" })}
        onStartOver={startOver} />
    );
  } else if (!saved) {
    screen = <p role="status" className="sr-only">Building your plan</p>;
  } else {
    screen = (
      <ResultsPage saved={saved} onChange={update} initialTab={view.tab}
        onEdit={() => setView({ name: "intake", startAt: "review", key: Date.now() })}
        onStartOver={startOver} />
    );
  }
  // Between the questions and the results (both on sage) one screen fades out and the next fades in, 300ms each. The
  // landing's own exit has already faded it to sage by the time this runs.
  const key = view.name === "intake" ? `intake-${view.key}` : view.name;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.3, ease: [0.22, 0.61, 0.36, 1] }}>
        {screen}
      </motion.div>
    </AnimatePresence>
  );
}
