import React from "react";
import {
  Audio,
  interpolate,
  Sequence,
  staticFile,
  useVideoConfig,
} from "remotion";
import { NODE_COUNT } from "./Network";
import { NARRATION } from "../narrationTimings";
import { FPS, TIMING } from "../theme";

/**
 * Sound design layer. Everything is driven by the same TIMING constants as
 * the visuals, so audio stays in sync if the animation timing is tweaked.
 *
 * Mix balance: the ambient bed stays well below the spot effects
 * (node blips, connection swells, title reveal).
 */

/** Source offset (in frames) of the loudest usable part of each track. */
const SEGMENT = {
  ambient: 0,
  appear: 5 * 30, // ~5s into the file, where the track has real content
  connect: 5 * 30,
  // Quieter tracks: cue them from their loudest regions so they read
  // over the ambient bed without cranking the volume.
  connectRing: 50 * 30,
  reveal: 45 * 30,
} as const;

/** Short fade edges so every spot effect enters and leaves softly. */
const envelope = (
  frame: number,
  durationInFrames: number,
  fadeIn: number,
  fadeOut: number,
  level: number,
) =>
  interpolate(frame, [0, fadeIn], [0, level], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  }) *
  interpolate(frame, [durationInFrames - fadeOut, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

/** One trimmed, enveloped snippet of a track, starting at `from`. */
const Cue: React.FC<{
  file: string;
  from: number;
  durationInFrames: number;
  sourceStart: number;
  level: number;
  fadeIn?: number;
  fadeOut?: number;
}> = ({
  file,
  from,
  durationInFrames,
  sourceStart,
  level,
  fadeIn = 3,
  fadeOut = 8,
}) => (
  <Sequence from={from} durationInFrames={durationInFrames} name={`cue-${file}-${from}`}>
    <Audio
      src={staticFile(`audio/${file}`)}
      startFrom={sourceStart}
      endAt={sourceStart + durationInFrames}
      volume={(f) => envelope(f, durationInFrames, fadeIn, fadeOut, level)}
    />
  </Sequence>
);

/** How much the ambient bed dips while the narration speaks. */
const DUCK_LEVEL = 0.35;
const DUCK_FADE_IN = 10; // frames to duck / restore, so the dip is inaudible as a jump.

/** 1 outside the narration, DUCK_LEVEL while the voice is speaking. */
const duckFactor = (frame: number) =>
  interpolate(
    frame,
    [
      TIMING.narrationStart - DUCK_FADE_IN,
      TIMING.narrationStart + DUCK_FADE_IN,
      TIMING.narrationSpeechEnd,
      TIMING.narrationSpeechEnd + 2 * DUCK_FADE_IN,
    ],
    [1, DUCK_LEVEL, DUCK_LEVEL, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

export const Soundtrack: React.FC = () => {
  const { durationInFrames } = useVideoConfig();

  return (
    <>
      {/* Narration voice-over, the lead element of the mix. */}
      <Sequence
        from={TIMING.narrationStart}
        durationInFrames={Math.ceil(NARRATION.durationSeconds * FPS) + 6}
        name="narration"
      >
        <Audio src={staticFile(NARRATION.file)} volume={1} />
      </Sequence>

      {/* Ambient futuristic bed under everything; ducked under the voice. */}
      <Audio
        src={staticFile("audio/ambient.mp3")}
        volume={(f) =>
          envelope(
            f,
            durationInFrames,
            TIMING.fadeInDuration,
            TIMING.fadeOutDuration,
            0.16,
          ) *
          duckFactor(f)
        }
      />

      {/* Central hub materialises. */}
      <Cue
        file="appear.mp3"
        from={TIMING.centralAppear}
        durationInFrames={18}
        sourceStart={SEGMENT.appear}
        level={0.22}
      />

      {/* Satellites pop in, one cue per node, staggered like the springs. */}
      {new Array(NODE_COUNT).fill(0).map((_, i) => (
        <Cue
          key={`appear-${i}`}
          file="appear.mp3"
          from={TIMING.satellitesAppear + i * TIMING.satelliteStagger}
          durationInFrames={14}
          sourceStart={SEGMENT.appear + i * 3}
          level={0.3}
        />
      ))}

      {/* Connection lines draw themselves, ring closes last. */}
      {new Array(NODE_COUNT).fill(0).map((_, i) => (
        <Cue
          key={`connect-${i}`}
          file="connect.mp3"
          from={TIMING.lineDrawStart + i * TIMING.satelliteStagger}
          durationInFrames={TIMING.lineDrawDuration}
          sourceStart={SEGMENT.connect + i * TIMING.lineDrawDuration}
          level={0.3}
          fadeIn={4}
          fadeOut={14}
        />
      ))}
      <Cue
        file="connect.mp3"
        from={TIMING.ringDrawStart}
        durationInFrames={TIMING.ringDrawDuration}
        sourceStart={SEGMENT.connectRing}
        level={0.25}
        fadeIn={6}
        fadeOut={16}
      />

      {/* Cinematic title reveal. */}
      <Cue
        file="reveal.mp3"
        from={TIMING.titleStart}
        durationInFrames={45}
        sourceStart={SEGMENT.reveal}
        level={0.5}
        fadeIn={4}
        fadeOut={18}
      />
    </>
  );
};
