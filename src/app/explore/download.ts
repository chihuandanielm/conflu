// Builds and downloads "My direction plan" in the browser. The PDF library and fonts load only on click.
import { createElement } from "react";
import { dataVersion } from "../data/dataset.ts";
import { todayISO } from "../today.ts";
import type { StageId } from "./model.ts";

export const explorePdfName = (stage: StageId | null, date: string) => `direction-plan${stage ? `-${stage}` : ""}-${date}.pdf`;

export async function downloadExplorePdf(stage: StageId | null): Promise<void> {
  const [{ pdf }, { registerFonts }, { ExplorePdf }] = await Promise.all([
    import("@react-pdf/renderer"), import("../pdf/RoadmapPdf.tsx"), import("./ExplorePdf.tsx"),
  ]);
  const base = import.meta.env.BASE_URL;
  registerFonts({ regular: `${base}fonts/quantico-400.ttf`, bold: `${base}fonts/quantico-700.ttf`, mono: `${base}fonts/ibm-plex-mono-400.ttf`,
    display: `${base}fonts/barlow-semi-condensed-600.ttf`, displayBold: `${base}fonts/barlow-semi-condensed-700.ttf` });
  const date = todayISO();
  const doc = createElement(ExplorePdf, { stage, date, version: dataVersion });
  const blob = await pdf(doc as Parameters<typeof pdf>[0]).toBlob();
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement("a"), { href: url, download: explorePdfName(stage, date) });
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
