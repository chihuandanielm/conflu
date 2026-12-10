import { useId, useRef } from "react";

/** The site's purpose, in the owner's words (2026-12-10). */
export const PURPOSE = "Knowing where to go when you're at the end of high school and entering college is difficult. Many wish they had more guidance and a structured or visualized map of where they should be moving forward. This site serves to fill that gap, giving students a visualized way to see how to approach their career goals.";

/**
 * "The site's purpose" (the landing's masthead): a button that opens a pop-up on this page, not a new site. A native
 * <dialog> opened as a modal, so the browser keeps focus inside it, Escape closes it, and focus returns to the button.
 */
export function Purpose() {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button type="button" className="btn btn--text" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>The site's purpose</button>
      <dialog ref={dialog} aria-labelledby={titleId}
        onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
        className="purpose m-auto w-[min(36em,calc(100vw-32px))] border-[1.5px] border-blue bg-sage p-0 text-ink">
        <div className="win-bar win-bar--now"><span aria-hidden="true" className="invisible">.</span></div>
        <div className="flex flex-col gap-4 p-5 min-[760px]:p-7">
          <h2 id={titleId} className="text-h2">The site's purpose</h2>
          <p>{PURPOSE}</p>
          <p className="flex justify-end">
            <button type="button" className="btn btn--tight" autoFocus onClick={() => dialog.current?.close()}>Close</button>
          </p>
        </div>
      </dialog>
    </>
  );
}
