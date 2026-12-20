/**
 * Experiment 5 — data-driven composition schema.
 *
 * A generic timeline describes any explainer video without the composition
 * knowing the topic: scene text, visual type, timing, media paths and
 * subtitle cues all arrive as data. Projects export this shape as JSON
 * (projects/<project>/timeline.json) and a thin typed module re-exports it.
 */

export type CaptionCue = {
  /** Cue start relative to the scene's narration audio, in seconds. */
  start: number;
  /** Cue end relative to the scene's narration audio, in seconds. */
  end: number;
  text: string;
};

/** Visual renderers shipped with the generic explainer. */
export type VisualType = "title" | "network" | "flow";

/** Optional per-scene visual hints. Node labels drive diagram text. */
export type SceneVisual = {
  nodes?: string[];
};

export type GenericScene = {
  id: string;
  title: string;
  /** Short human description of what the scene shows. */
  description?: string;
  visualType: string;
  startFrame: number;
  durationInFrames: number;
  endFrame: number;
  /** Path relative to public/, resolved with staticFile(). */
  narrationFile: string;
  /** Path relative to public/; kept for tooling, cues carry the text. */
  subtitleFile: string;
  visual?: SceneVisual;
  captions: CaptionCue[];
};

export type GenericTimeline = {
  project: string;
  topic: string;
  fps: number;
  scenes: GenericScene[];
};

/** Props every generic scene renderer receives. */
export type GenericSceneProps = {
  scene: GenericScene;
  topic: string;
  /** Zero-based position of the scene within its timeline. */
  index: number;
};
