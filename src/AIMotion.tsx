import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Background } from "./components/Background";
import { Network } from "./components/Network";
import { Soundtrack } from "./components/Soundtrack";
import { Subtitles } from "./components/Subtitles";
import { TitleReveal } from "./components/TitleReveal";
import { COLORS, TIMING } from "./theme";

/**
 * "How AI Connects Information" — narration-driven vertical piece.
 *
 * The voice-over (Edge-TTS, measured ~12.9s) anchors the phases:
 * sentence 1: the glowing central hub appears
 * sentence 2: satellite nodes pop in and connections draw themselves,
 *             particles travel while "make predictions" is spoken
 * sentence 3: the network recedes, the title reveals, all fades to black
 * Captions follow the measured word timestamps.
 */
export const AIMotion: React.FC = () => {
  const frame = useCurrentFrame();

  const fadeIn = interpolate(frame, [0, TIMING.fadeInDuration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [TIMING.fadeOutStart, TIMING.fadeOutStart + TIMING.fadeOutDuration],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.background }}>
      <AbsoluteFill style={{ opacity: fadeIn * fadeOut }}>
        <Background />
        <Network />
        <TitleReveal />
        <Subtitles />
      </AbsoluteFill>
      {/* Sound design layer; audio is unaffected by the visual opacity fades. */}
      <Soundtrack />
      {/* Final black layer so the fade-out lands on pure black. */}
      <AbsoluteFill
        style={{
          backgroundColor: "#000",
          opacity: 1 - fadeOut,
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
