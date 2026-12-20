import { FPS } from "../theme";
import type { GenericScene, GenericTimeline } from "./types";

/**
 * Timing helpers for the data-driven composition. Nothing here knows a
 * topic, a script or a fixed duration: every value is derived from the
 * timeline's own scenes and narration cues.
 */

export const timelineFps = (timeline: GenericTimeline): number =>
  timeline.fps > 0 ? timeline.fps : FPS;

/** Total duration computed from the scene layout itself, never hardcoded. */
export const timelineDurationInFrames = (timeline: GenericTimeline): number =>
  Math.max(
    1,
    timeline.scenes.reduce(
      (total, scene) =>
        Math.max(total, scene.endFrame, scene.startFrame + scene.durationInFrames),
      0,
    ),
  );

/** Chapter chip text derived from the scene's position and own title. */
export const chapterLabel = (index: number, scene: GenericScene): string =>
  `${String(index + 1).padStart(2, "0")} · ${scene.title}`;

/**
 * Split a topic into balanced display lines so any title length reads well.
 * "How the Internet Works" balances into ["How the", "Internet Works"].
 */
export const splitTopicLines = (topic: string): string[] => {
  const words = topic.split(/\s+/).filter(Boolean);
  if (words.length < 2) return [topic];

  const lineCount = words.length >= 7 ? 3 : words.length >= 4 ? 2 : 1;
  if (lineCount === 1) return [words.join(" ")];

  // Enumerate contiguous partitions into `lineCount` non-empty parts and
  // keep the one whose line lengths differ the least.
  let best: string[] = [words.join(" ")];
  let bestSpread = Number.POSITIVE_INFINITY;
  const consider = (cuts: number[]) => {
    const bounds = [0, ...cuts, words.length];
    const lines = bounds
      .slice(0, -1)
      .map((from, i) => words.slice(from, bounds[i + 1]).join(" "));
    const lengths = lines.map((line) => line.length);
    const spread = Math.max(...lengths) - Math.min(...lengths);
    if (spread < bestSpread) {
      bestSpread = spread;
      best = lines;
    }
  };

  const last = words.length;
  if (lineCount === 2) {
    for (let cut = 1; cut < last; cut += 1) consider([cut]);
  } else {
    for (let cutA = 1; cutA < last - 1; cutA += 1) {
      for (let cutB = cutA + 1; cutB < last; cutB += 1) consider([cutA, cutB]);
    }
  }
  return best;
};

/**
 * Narration-synced phase anchors for one scene: `count` animation phases
 * spread across the scene's subtitle cue starts, falling back to even
 * fractions of the scene duration when no cues exist. This keeps visuals
 * tracking the voice without matching on any spoken words.
 */
export const phaseAnchors = (
  scene: GenericScene,
  count: number,
  fps: number,
): number[] => {
  const duration = Math.max(scene.durationInFrames, 1);
  const cueStarts = scene.captions
    .map((cue) => Math.round(cue.start * fps))
    .filter((frame) => frame >= 0 && frame < duration)
    .sort((a, b) => a - b);

  const anchors: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const progress = count === 1 ? 0 : i / (count - 1);
    const raw = cueStarts.length
      ? cueStarts[Math.min(cueStarts.length - 1, Math.round(progress * (cueStarts.length - 1)))]
      : Math.round(progress * (duration - 1));
    anchors.push(Math.min(Math.max(raw, 0), duration - 1));
  }
  return anchors;
};
