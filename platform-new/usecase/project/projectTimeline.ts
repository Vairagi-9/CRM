import type { ProjectTimeline, ProjectTimelineEntry } from "../../types";

const toTimelineEntryArray = (timeline: unknown): ProjectTimelineEntry[] => {
  if (!timeline || typeof timeline !== "object") return [];

  const candidate = timeline as {
    timeline?: unknown;
    history?: unknown;
  };

  if (Array.isArray(candidate.timeline)) {
    return candidate.timeline as ProjectTimelineEntry[];
  }

  if (Array.isArray(candidate.history)) {
    return candidate.history as ProjectTimelineEntry[];
  }

  return [];
};

export const normalizeProjectTimeline = (
  timeline: unknown,
): ProjectTimeline => ({
  timeline: toTimelineEntryArray(timeline),
});

export const buildProjectTimeline = (
  entries: ProjectTimelineEntry[],
): ProjectTimeline => ({
  timeline: entries,
});
