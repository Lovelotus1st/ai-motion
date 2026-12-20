import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { NARRATION } from "../narrationTimings";
import { COLORS, FONT_STACK, FPS, TIMING, WIDTH } from "../theme";

/**
 * Speech-synchronized captions. Each caption chunk is timed from the
 * Edge-TTS word boundaries captured in src/narrationTimings.ts, shifted
 * by the frame at which the narration audio starts playing.
 */

const CAPTION_FADE = 5; // frames used to ease captions in and out.

/** True when a caption is the final chunk of a spoken sentence. */
const endsSentence = (end: number) =>
  NARRATION.sentences.some((s) => Math.abs(s.end - end) < 0.05);

export const Subtitles: React.FC = () => {
  const frame = useCurrentFrame();

  const active = NARRATION.captions.find((caption) => {
    const start = TIMING.narrationStart + Math.round(caption.start * FPS);
    const end = TIMING.narrationStart + Math.round(caption.end * FPS);
    return frame >= start - CAPTION_FADE && frame <= end + CAPTION_FADE;
  });

  if (!active) return null;

  const start = TIMING.narrationStart + Math.round(active.start * FPS);
  const end = TIMING.narrationStart + Math.round(active.end * FPS);
  const opacity =
    interpolate(frame, [start - CAPTION_FADE, start], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) *
    interpolate(frame, [end, end + CAPTION_FADE], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const rise = interpolate(frame, [start - CAPTION_FADE, start + 6], [14, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const text = endsSentence(active.end)
    ? `${active.text}.`
    : active.text;

  return (
    <div
      style={{
        position: "absolute",
        top: 110,
        left: 0,
        width: WIDTH,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          maxWidth: WIDTH - 180,
          padding: "20px 36px",
          borderRadius: 20,
          background: "rgba(2, 6, 20, 0.55)",
          border: `1px solid ${COLORS.ring}`,
          fontFamily: FONT_STACK,
          fontSize: 46,
          fontWeight: 500,
          lineHeight: 1.35,
          textAlign: "center",
          color: COLORS.white,
          textShadow: `0 0 24px ${COLORS.titleGlow}`,
          opacity,
          transform: `translateY(${rise}px)`,
        }}
      >
        {text}
      </div>
    </div>
  );
};
