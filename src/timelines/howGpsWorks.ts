import rawTimeline from "../../projects/how-gps-works/timeline.json";
import type { GenericTimeline } from "../timeline/types";
/**
 * Thin typed wrapper around the GPS project's timeline.json, following
 * the same pattern as howInternetWorks.ts. The JSON stays the single
 * source of truth, so regenerated narration reflows the GPS composition
 * automatically. resolveJsonModule is already enabled for these imports.
 */
export const HOW_GPS_WORKS_TIMELINE = rawTimeline as unknown as GenericTimeline;
