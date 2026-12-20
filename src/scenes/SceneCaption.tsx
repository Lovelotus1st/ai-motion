import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { TimelineScene } from "../internetTimeline";
import { COLORS, FONT_STACK, HEIGHT, WIDTH } from "../theme";

/**
 * Speech-synchronized caption bar for one scene. Cue timings come from the
 * scene's SRT file (scene-relative seconds), so captions track the narration
 * audio that starts together with the scene.
 */

const CAPTION_FADE = 5;

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

export const SceneCaption: React.FC<{ scene: TimelineScene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  // Cue times are in seconds: convert them with the fps of the composition
  // actually rendering this caption, not a global constant, so timelines
  // with a different fps stay in sync with their narration audio.
  const { fps } = useVideoConfig();

  const active = scene.captions.find((caption) => {
    const start = Math.round(caption.start * fps);
    const end = Math.round(caption.end * fps);
    return frame >= start - CAPTION_FADE && frame <= end + CAPTION_FADE;
  });

  if (!active) return null;

  const start = Math.round(active.start * fps);
  const end = Math.round(active.end * fps);
  const opacity =
    interpolate(frame, [start - CAPTION_FADE, start], [0, 1], clamp) *
    interpolate(frame, [end, end + CAPTION_FADE], [1, 0], clamp);
  const rise = interpolate(frame, [start - CAPTION_FADE, start + 6], [16, 0], clamp);

  return (
    <div
      style={{
        position: "absolute",
        top: HEIGHT - 340,
        left: 0,
        width: WIDTH,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          maxWidth: WIDTH - 160,
          padding: "20px 36px",
          borderRadius: 20,
          background: "rgba(2, 6, 20, 0.6)",
          border: `1px solid ${COLORS.ring}`,
          fontFamily: FONT_STACK,
          fontSize: 44,
          fontWeight: 500,
          lineHeight: 1.35,
          textAlign: "center",
          color: COLORS.white,
          textShadow: `0 0 24px ${COLORS.titleGlow}`,
          opacity,
          transform: `translateY(${rise}px)`,
        }}
      >
        {active.text}
      </div>
    </div>
  );
};
