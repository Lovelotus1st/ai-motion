/**
 * Central place for colors, timing and layout.
 * Tweak these values to restyle the video without touching the components.
 */

import { NARRATION } from "./narrationTimings";

export const FPS = 30;

/** Frame where the narration audio (and the hub) begins. */
export const NARRATION_START = 6;

// The narration drives the duration: measure it, then keep at least a short
// tail after the last spoken word. Never assume a fixed 15 seconds.
const narrationTailFrames = 45; // ~1.5 s of breathing room after the voice ends.
const DURATION_FROM_NARRATION =
  NARRATION_START +
  Math.ceil(NARRATION.durationSeconds * FPS) +
  narrationTailFrames;
export const DURATION_IN_FRAMES = Math.max(
  15 * FPS,
  DURATION_FROM_NARRATION,
);

export const WIDTH = 1080;
export const HEIGHT = 1920;

export const COLORS = {
  background: "#040a1a",
  backgroundGlow: "#0b1e3f",
  deepBlue: "#123a6d",
  blue: "#2f7bff",
  cyan: "#00e5ff",
  white: "#eaf6ff",
  line: "rgba(0, 229, 255, 0.55)",
  ring: "rgba(47, 123, 255, 0.35)",
  titleGlow: "rgba(0, 229, 255, 0.55)",
} as const;

/** Helpers to convert measured narration spans into composition frames. */
const sec = (s: number) => Math.round(s * FPS);
const sentence = (i: number) => NARRATION.sentences[i];
const sentenceStart = (i: number) =>
  NARRATION_START + sec(sentence(i).start);
const sentenceEnd = (i: number) => NARRATION_START + sec(sentence(i).end);
// ~80% through a sentence lands on its closing thought ("make predictions").
const lateSentence = (i: number) =>
  NARRATION_START +
  sec(
    sentence(i).start +
      (sentence(i).end - sentence(i).start) * 0.8,
  );

/**
 * Every phase boundary, expressed in frames for frame-accurate rendering.
 * Phase anchors are derived from the measured narration sentences so the
 * visuals track the spoken script; each anchor also keeps a sane minimum
 * so the animation still reads well if the narration is regenerated.
 */
export const TIMING = {
  narrationStart: NARRATION_START,
  narrationSpeechEnd: sentenceEnd(NARRATION.sentences.length - 1),

  // Phase 1: the narration and the central circle appear together.
  centralAppear: 6,

  // Phase 2: satellites and lines form while sentence 2 talks about
  // "recognizing relationships" and "connect ideas".
  satellitesAppear: Math.max(
    100,
    sentenceStart(1) - 10,
  ),
  satelliteStagger: 8,
  lineDrawStart: Math.max(
    118,
    sentenceStart(1) + 14,
  ),
  lineDrawDuration: 34,
  ringDrawStart: Math.max(
    185,
    sentenceStart(1) + 76,
  ),
  ringDrawDuration: 45,

  // Phase 3: particles travel while the voice says "make predictions".
  particlesStart: Math.max(
    210,
    lateSentence(1) - 8,
  ),
  particlesFadeIn: 30,
  driftStart: Math.max(210, lateSentence(1) - 8),
  driftFadeIn: 40,

  // Phase 4: the network recedes and the title reveals during the closing
  // sentence ("These connections help AI produce useful results").
  networkRecedeStart: Math.max(
    330,
    sentenceStart(2) - 8,
  ),
  networkRecedeDuration: 65,
  titleStart: Math.max(345, sentenceStart(2) + 12),
  titleStagger: 11,

  // Fade out just after the last spoken word, then hold briefly on black.
  fadeOutStart: sentenceEnd(2) + 30,
  fadeOutDuration: 25,

  fadeInDuration: 15,
} as const;

export const LAYOUT = {
  networkCenterX: WIDTH / 2,
  networkCenterY: 810,
  nodeOrbit: 300,
  centralRadius: 112,
  satelliteRadius: 46,
  titleTop: 1360,
} as const;

export const FONT_STACK =
  '"Helvetica Neue", "Segoe UI", Arial, "Liberation Sans", sans-serif';

export const TITLE_LINES = ["How AI", "Connects", "Information"] as const;
