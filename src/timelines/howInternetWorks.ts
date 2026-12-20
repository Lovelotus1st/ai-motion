import rawTimeline from "../../projects/how-internet-works/timeline.json";
import type { GenericTimeline } from "../timeline/types";

/**
 * Thin typed wrapper around a project's timeline.json. The JSON is the
 * single source of truth (built by pipeline/timeline.py from the measured
 * narration audio), so regenerating narration reflows this composition
 * automatically. New topics only need their own timeline JSON plus one
 * wrapper module like this one.
 */
export const HOW_INTERNET_WORKS_TIMELINE = rawTimeline as unknown as GenericTimeline;
