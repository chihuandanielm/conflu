import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import logoUrl from "../brand/conflu-logo.svg?url";
import { toTop } from "../ui/scroll.ts";
import {
  ACCOUNT_LABEL, COST_LABEL, forWhom, hasRutgers, NOT_RUTGERS, siteLabels, sitesIn, stages, stepLinks, steps, stepText, stepTitle,
  fits, type Shown, type Site, type StageId,
} from "./model.ts";

const EASE = [0.22, 0.61, 0.36, 1] as const;

/** Fade and rise 12px as it comes into view, once (design/DESIGN.md §8). With reduced motion it is simply there. */
function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }} transition={{ duration: 0.5, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

/** Small square labels: what a site costs, what it needs. */
const Labels = ({ items }: { items: (string | undefined)[] }) => (
  <ul className="flex flex-wrap gap-2" aria-label="Details">
    {items.filter(Boolean).map((t) => <li key={t} className="fact border-[1.5px] border-blue px-2 py-0.5">{t}</li>)}
  </ul>
);

const Out = ({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}<span className="sr-only"> (opens in a new tab)</span></a>
);

/**
 * A site as a card: its name plate (the site's address in the window bar, its name set large: the site's own logo when a
 * file for it is in public/logos), what it focuses on, what you get, the time, its labels, and the way in.
 */
function SiteCard({ s, cta }: { s: Site; cta: string }) {
  return (
    <article className="win flex h-full flex-col" aria-labelledby={`site-${s.id}`}>
      <div className="win-bar win-bar--quiet"><span className="fact">{s.host}</span></div>
      <div className="flex flex-1 flex-col gap-4 p-5 min-[760px]:p-6">
        <div>
          {s.logo && <img src={`${import.meta.env.BASE_URL}${s.logo}`} alt="" className="mb-3 h-10 w-auto" />}
          <h3 id={`site-${s.id}`} className="text-[1.75rem] leading-[1.05]">{s.name}</h3>
          <p className="fact mt-1">by {s.by}</p>
        </div>
        <p><span className="font-display font-bold">Focus. </span>{s.focus}</p>
        <p>{s.what}</p>
        <p className="fact">{s.time}</p>
        <Labels items={[...siteLabels(s), forWhom(s)]} />
        {s.note && <p className="notice">{s.note}</p>}
        <p className="mt-auto pt-2">
          <Out href={s.url} className="btn btn--tight inline-flex w-full items-center justify-between gap-4 min-[520px]:w-auto">
            {cta}<span aria-hidden="true" className="font-mono">-&gt;</span>
          </Out>
        </p>
      </div>
    </article>
  );
}

/** A link inside a step: the name (the link), where it is, one line on what it is, and its labels. */
const StepLink = ({ l }: { l: Shown }) => (
  <li className="border-t-[1.5px] border-dotted border-blue py-3 first:border-t-0">
    <Out href={l.url} className="font-display text-[1.125rem] font-bold">{l.name}</Out>
    {l.where && <span className="fact ml-2">{l.where}</span>}
    <p className="mt-1">{l.line}</p>
    {l.note && <p className="notice mt-2">{l.note}</p>}
  </li>
);

/**
 * "Not sure yet?" (docs/EXPLORE_DESIGN.md): the step before a plan, for students without a goal. One optional question
 * (where you are now) tailors a six-step plan to pick a direction; three career quizzes; five places to see the workday
 * and a longer list that opens row by row; the plan as a one-to-two page PDF; and the way on to "Build my plan".
 * Nothing is saved or sent: the stage and the ticks live in this page only.
 */
export function Explore({ onBack, onBuild }: { onBack: () => void; onBuild: () => void }) {
  const reduce = !!useReducedMotion();
  const h1 = useRef<HTMLHeadingElement>(null);
  const [stage, setStage] = useState<StageId | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [pdf, setPdf] = useState<"idle" | "busy" | "failed">("idle");
  useEffect(() => { toTop(); h1.current?.focus({ preventScroll: true }); }, []);

  const picked = stages.find((s) => s.id === stage);
  const toggle = (set: Set<string>, id: string) => { const n = new Set(set); if (n.has(id)) n.delete(id); else n.add(id); return n; };
  const more = sitesIn("more").filter((s) => fits(s, stage));
  const download = async () => {
    setPdf("busy");
    try { const { downloadExplorePdf } = await import("./download.ts"); await downloadExplorePdf(stage); setPdf("idle"); }
    catch { setPdf("failed"); }
  };

  return (
    <div className="mx-auto max-w-[1240px] px-5 min-[760px]:px-8">
      <nav className="flex items-center justify-between gap-4 border-b-[1.5px] border-blue py-4">
        <img src={logoUrl} alt="conflu" width={1940} height={1110} className="h-[46px] w-auto min-[760px]:h-[54px]" />
        <button type="button" onClick={onBack} className="btn btn--text"><span aria-hidden="true" className="font-mono">&lt;- </span>Back to the start</button>
      </nav>

      {/* The hero: the same frame as the landing's, with the band on "direction." */}
      <header className="py-10 min-[900px]:py-16">
        <p className="kicker">for students still deciding</p>
        <h1 ref={h1} tabIndex={-1} className="mt-5 max-w-[14em] text-[clamp(2.75rem,1.7rem+4.2vw,5rem)] leading-[0.92] tracking-[-0.01em] text-ink">
          Not sure yet? Find a{" "}<span className="mt-[0.06em] inline-block bg-sand px-[0.12em] pb-[0.08em] leading-[0.92] text-ink">direction.</span>
        </h1>
        <p className="mt-6 max-w-[34em] text-lead">A direction is where you look next, and you can change it. In about six weeks, a couple of hours a week, you go from no idea to a short list you've tested.</p>
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2" aria-label="On this page">
          {[["#plan", "The plan"], ["#quizzes", "Career quizzes"], ["#workday", "See the workday"], ["#pdf", "Download it"]].map(([h, t]) => (
            <li key={h}><a href={h} onClick={(e) => { e.preventDefault(); document.querySelector(h)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }}>{t}</a></li>
          ))}
        </ul>
      </header>

      {/* Where are you now? One optional answer, kept only on this page. */}
      <Reveal>
        <section aria-labelledby="stage-h" className="border-t-[1.5px] border-blue py-10">
          <h2 id="stage-h" className="text-h1">Where are you now?</h2>
          <p className="fact mt-2">Optional. It changes where you start and which links show. Nothing is saved.</p>
          <div role="group" aria-labelledby="stage-h" className="mt-6 grid gap-2.5 min-[760px]:grid-cols-3">
            {stages.map((s) => {
              const on = s.id === stage;
              return (
                <button key={s.id} type="button" aria-pressed={on} onClick={() => setStage(on ? null : s.id)}
                  className={`min-h-[54px] border-[1.5px] px-5 py-3 text-left transition-colors duration-[140ms] ${on ? "border-violet bg-violet text-sage" : "border-blue bg-sage text-ink hover:bg-blue hover:text-sage"}`}>
                  {s.label}
                </button>
              );
            })}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            {picked && (
              <motion.div key={picked.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.25, ease: EASE }} className="win mt-6" role="status">
                <div className="win-bar win-bar--now"><span className="font-display text-[1.125rem] font-bold">Start here</span></div>
                <div className="flex flex-col gap-3 p-5 min-[760px]:flex-row min-[760px]:items-baseline min-[760px]:justify-between min-[760px]:gap-10 min-[760px]:p-6">
                  <p className="text-lead">{picked.start}</p>
                  <p className="fact shrink-0">{picked.pace}, {picked.total}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </Reveal>

      {/* The direction plan: six steps on a line, each with a time, what to do, its links, and "Done when". */}
      <section id="plan" aria-labelledby="plan-h" className="scroll-mt-6 border-t-[1.5px] border-blue py-10">
        <Reveal>
          <h2 id="plan-h" className="text-h1">Six steps to a direction</h2>
          <p className="mt-2 max-w-[40em]">Tick each step as you finish it. {picked ? `For you: ${picked.pace}, ${picked.total} in all.` : "Most students take about six weeks at two hours a week."}</p>
        </Reveal>
        <ol className="mt-8">
          {steps.map((st, i) => {
            const links = stepLinks(st, stage);
            const isDone = done.has(st.id);
            const last = i === steps.length - 1;
            return (
              <li key={st.id} className="grid grid-cols-[44px_1fr] gap-x-4 min-[760px]:grid-cols-[64px_1fr] min-[760px]:gap-x-6">
                {/* The marker on the line: the step's number in a ring, filled verdigris once done. */}
                <div className="relative flex justify-center" aria-hidden="true">
                  {!last && <span className="absolute top-11 bottom-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-blue" />}
                  <span aria-hidden="true" className={`relative z-[1] grid h-11 w-11 place-items-center rounded-full border-[1.5px] font-mono text-fact transition-colors duration-300 ${isDone ? "border-green bg-green text-sage" : "border-blue bg-sage text-ink"}`}>{i + 1}</span>
                </div>
                <Reveal className={`pb-10 ${last ? "" : "min-[760px]:pb-14"}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <h3 className={`text-h2 ${isDone ? "line-through decoration-[1.5px]" : ""}`}>{stepTitle(st, stage)}</h3>
                    <span className="fact">{st.time}</span>
                  </div>
                  <p className="mt-3 max-w-[44em]">{stepText(st, stage)}</p>
                  {links.length > 0 && <ul className="mt-4 max-w-[44em] border-l-[3px] border-ochre pl-4">{links.map((l) => <StepLink key={l.key} l={l} />)}</ul>}
                  {stage !== "hs" && hasRutgers(st, stage) && <p className="fact mt-3 max-w-[44em]">{NOT_RUTGERS}</p>}
                  <label htmlFor={`done-${st.id}`} className="tick-row mt-4 flex max-w-[44em] cursor-pointer items-start gap-3">
                    <input id={`done-${st.id}`} type="checkbox" className="tick" checked={isDone} onChange={() => setDone((d) => toggle(d, st.id))} />
                    <span><span className="font-display font-bold">Done when: </span>{st.doneWhen}</span>
                  </label>
                </Reveal>
              </li>
            );
          })}
        </ol>
        <p className="fact" role="status">{done.size} of {steps.length} steps done</p>
      </section>

      {/* The three quizzes. */}
      <section id="quizzes" aria-labelledby="quiz-h" className="scroll-mt-6 border-t-[1.5px] border-blue py-10">
        <Reveal>
          <h2 id="quiz-h" className="text-h1">Three career quizzes</h2>
          <p className="mt-2 max-w-[40em]">Each asks what you enjoy and suggests careers. Take one; a second makes the overlap easier to see. None of them is a verdict.</p>
        </Reveal>
        <div className="mt-8 grid gap-6 min-[900px]:grid-cols-3">
          {sitesIn("quiz").filter((s) => fits(s, stage)).map((s, i) => <Reveal key={s.id} delay={reduce ? 0 : i * 0.06}><SiteCard s={s} cta="Take the quiz" /></Reveal>)}
        </div>
      </section>

      {/* See the workday: the featured ones, then the longer list; both only what fits the stage picked (audit H3-08). */}
      <section id="workday" aria-labelledby="work-h" className="scroll-mt-6 border-t-[1.5px] border-blue py-10">
        <Reveal>
          <h2 id="work-h" className="text-h1">See the workday</h2>
          <p className="mt-2 max-w-[40em]">A quiz says what might fit. These show what the job is like on a Tuesday: videos, the duties, a simulation, and a small paid project.</p>
        </Reveal>
        <div className="mt-8 grid gap-6 min-[760px]:grid-cols-2 min-[1100px]:grid-cols-3">
          {sitesIn("workday").filter((s) => fits(s, stage)).map((s, i) => <Reveal key={s.id} delay={reduce ? 0 : (i % 3) * 0.06}><SiteCard s={s} cta="Open it" /></Reveal>)}
        </div>

        <Reveal className="mt-12">
          <h3 className="text-h2">More places to see the work</h3>
          <p className="fact mt-1">{stage ? `${more.length} that fit where you are. ` : ""}Open a row to see what it focuses on.</p>
          <ul className="mt-4 border-t-[1.5px] border-blue">
            {more.map((s) => {
              const isOpen = open.has(s.id);
              return (
                <li key={s.id} className="border-b-[1.5px] border-blue">
                  <button type="button" aria-expanded={isOpen} aria-controls={`more-${s.id}`} onClick={() => setOpen((o) => toggle(o, s.id))}
                    className="flex min-h-[56px] w-full items-center justify-between gap-4 py-3 text-left transition-colors duration-[140ms] hover:bg-sand">
                    <span className="flex flex-wrap items-baseline gap-x-3">
                      <span className="font-display text-[1.25rem] font-bold">{s.name}</span>
                      <span className="fact">{COST_LABEL[s.cost]} · {ACCOUNT_LABEL[s.account]}</span>
                    </span>
                    <span aria-hidden="true" className="font-mono">{isOpen ? "−" : "+"}</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div id={`more-${s.id}`} key="body" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: reduce ? 0 : 0.28, ease: EASE }} className="overflow-hidden">
                        <div className="flex max-w-[44em] flex-col gap-3 pb-5">
                          <p><span className="font-display font-bold">Focus. </span>{s.focus}</p>
                          <p>{s.what}</p>
                          <p className="fact">{s.time}. {s.costNote}{forWhom(s) ? ` ${forWhom(s)}.` : ""}</p>
                          <p><Out href={s.url}>{s.name}, at {s.host}</Out></p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </section>

      {/* The PDF. */}
      <section id="pdf" aria-labelledby="pdf-h" className="scroll-mt-6 border-t-[1.5px] border-blue py-10">
        <Reveal className="grid items-center gap-6 min-[900px]:grid-cols-[1fr_auto]">
          <div>
            <h2 id="pdf-h" className="text-h1">Take the plan with you</h2>
            <p className="mt-2 max-w-[40em]">{picked ? `Your plan for "${picked.label.toLowerCase()}"` : "The plan"} on one to two pages: the six steps with boxes to tick, the links, and lines for your shortlist. Print it or keep it on your phone.</p>
          </div>
          <div className="flex flex-col gap-2">
            <button type="button" onClick={download} disabled={pdf === "busy"} className="btn btn--solid min-h-[54px] justify-between gap-6">
              {pdf === "busy" ? "Making your PDF" : "Download my direction plan (PDF)"}<span aria-hidden="true" className="font-mono">-&gt;</span>
            </button>
            {pdf === "failed" && <p role="alert" className="notice">The PDF didn't download. Try again, or print this page.</p>}
          </div>
        </Reveal>
      </section>

      {/* The way on. */}
      <Reveal>
        <section className="flex flex-wrap items-center justify-between gap-6 border-[1.5px] border-blue bg-sand px-5 py-10 text-ink min-[760px]:px-14 min-[760px]:py-16">
          <div>
            <h2 className="text-[2.5rem] leading-none min-[760px]:text-[3.5rem]">Picked a direction?</h2>
            <p className="mt-3 max-w-[30em]">{stage === "hs" ? "Once you're in college, Conflu builds a semester-by-semester plan for it." : "Conflu turns it into a semester-by-semester plan. Still between two? Choose Still exploring."}</p>
          </div>
          <button type="button" onClick={onBuild}
            className="flex min-h-[54px] w-full min-w-[260px] items-center justify-between gap-6 border-[1.5px] border-blue bg-blue px-5 font-display text-[1.125rem] font-bold text-sage transition-colors duration-[140ms] hover:bg-sage hover:text-ink min-[520px]:w-auto">
            Build my plan<span aria-hidden="true" className="font-mono text-fact">-&gt;</span>
          </button>
        </section>
      </Reveal>

      <p className="fact mx-auto max-w-[44em] py-12 text-center">Links open each site in a new tab. Conflu sends them nothing about you, and this page saves nothing. Facts checked {"2026-12-05"}.</p>
    </div>
  );
}
