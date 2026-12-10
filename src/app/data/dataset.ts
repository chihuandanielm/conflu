// Builds the engine's Dataset in the browser from static JSON imports.
// Mirrors src/engine/load.ts without fs: everything is bundled, nothing is fetched at runtime.
import type { Dataset, Goal, Track, ResourceLite } from "../../engine/types.ts";
import type { Campus, Major, Resource } from "../../types.ts";
import goalsFile from "../../../data/goals.json";
import tracksFile from "../../../data/tracks.json";
import intakeFile from "../../../data/intake.json";
import majorsFile from "../../../data/majors.json";
import campusesFile from "../../../data/campuses.json";
import versionFile from "../../../data/version.json";
import vocabFile from "../../../data/vocab.json";
import uiIntakeFile from "../../../data/ui/intake.json";
import skillRelevanceFile from "../../../data/skill-relevance.json";

const resourceFiles = import.meta.glob<{ resources: Resource[] }>("../../../data/resources/*.json", { eager: true, import: "default" });

/** Full resource records (the engine only needs the ResourceLite subset). Sorted by file name for determinism. */
export const resources: Resource[] = Object.keys(resourceFiles).sort().flatMap((k) => resourceFiles[k].resources);
export const majors = majorsFile.majors as unknown as Major[];
export const campuses = campusesFile.campuses as Campus[];
export const goals = goalsFile.goals as unknown as Goal[];
export const tracks = tracksFile.tracks as unknown as Track[];
export const intake = intakeFile;
export const uiIntake = uiIntakeFile;
/** Which skills the intake shows first per path and major, from O*NET (M04; docs/research/skills-by-path.md). Display only. */
export const skillRelevance = skillRelevanceFile as unknown as {
  rule: { maxFirst: number };
  paths: Record<string, { occupations: { code: string }[]; first: string[]; more: string[] }>;
  majors: Record<string, { first: string[] }>;
};
export const dataVersion: string = versionFile.version;
/** Career areas, in the order the path list shows them (data 2026.12.02-3). */
export const areas = (vocabFile as unknown as { areas: { id: string; name: string }[] }).areas;
export const competencyNames = goalsFile.competencies as unknown as Record<string, string>;

export const dataset: Dataset = {
  version: dataVersion,
  terms: goalsFile.terms,
  goals,
  tracks,
  resources: resources as unknown as ResourceLite[],
  intake: intakeFile as unknown as Dataset["intake"],
};
