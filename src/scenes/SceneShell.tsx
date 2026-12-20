import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import type { TimelineScene } from "../internetTimeline";
import { COLORS, FONT_STACK, WIDTH } from "../theme";
import { Starfield, useStarfieldTheme } from "../components/Starfield";

/**
 * Shared chrome for every scene of the InternetExplainer composition:
 * a dark navy base, the scene's own backdrop, an enter/exit crossfade,
 * a chapter label and the cinematic vignette. Scenes stay visually
 * distinct through their backdrop and the artwork they render inside.
 */

const SCENE_FADE = 12;

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

type SceneShellProps = {
  scene: TimelineScene;
  chapter: string;
  backdrop?: React.ReactNode;
  children: React.ReactNode;
};

export const SceneShell: React.FC<SceneShellProps> = ({
  scene,
  chapter,
  backdrop,
  children,
}) => {
  const frame = useCurrentFrame();
  const starfieldTheme = useStarfieldTheme();

  const opacity =
    interpolate(frame, [0, SCENE_FADE], [0, 1], clamp) *
    interpolate(
      frame,
      [scene.durationInFrames - SCENE_FADE, scene.durationInFrames],
      [1, 0],
      clamp,
    );

  const labelOpacity =
    interpolate(frame, [6, 24], [0, 1], clamp) *
    interpolate(
      frame,
      [scene.durationInFrames - SCENE_FADE, scene.durationInFrames - 4],
      [1, 0],
      clamp,
    );

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.background }}>
      {backdrop}
      {starfieldTheme && (
        <Starfield
          backgroundColor={starfieldTheme.background}
          starColor={starfieldTheme.star}
        />
      )}
      <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: 96,
          left: 0,
          width: WIDTH,
          display: "flex",
          justifyContent: "center",
          pointerEvents: "none",
          opacity: labelOpacity,
        }}
      >
        <div
          style={{
            padding: "12px 28px",
            borderRadius: 999,
            border: `1px solid ${COLORS.ring}`,
            background: "rgba(2, 6, 20, 0.5)",
            fontFamily: FONT_STACK,
            fontSize: 30,
            fontWeight: 600,
            letterSpacing: 6,
            textTransform: "uppercase",
            color: COLORS.cyan,
          }}
        >
          {chapter}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.5) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
