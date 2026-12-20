import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { INTERNET_TIMELINE, type TimelineScene } from "../internetTimeline";
import { DataFlowScene } from "../scenes/DataFlowScene";
import { IntroScene } from "../scenes/IntroScene";
import { NetworkScene } from "../scenes/NetworkScene";
import { SceneCaption } from "../scenes/SceneCaption";
import { SceneShell } from "../scenes/SceneShell";
import { COLORS } from "../theme";

/**
 * "How the Internet Works" — Experiment 4, narration-driven explainer.
 *
 * The composition is laid out entirely from INTERNET_TIMELINE, which the
 * pipeline derives from the measured narration audio and the video plan:
 * scene boundaries, narration audio placement and subtitle cues all come
 * from that data, so nothing about the narration is hardcoded here.
 * Each scene renders its own visuals inside its Sequence, with the
 * narration MP3 and the SRT-synchronized captions riding along.
 */

type SceneComponent = React.FC<{ scene: TimelineScene }>;

const SCENE_COMPONENTS: Record<string, SceneComponent> = {
  title: IntroScene,
  network: NetworkScene,
  flow: DataFlowScene,
};

/** Shown if a plan ever introduces a visualType without a scene component. */
const FallbackScene: SceneComponent = ({ scene }) => (
  <SceneShell scene={scene} chapter={scene.title}>
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: COLORS.white,
        fontSize: 64,
        fontWeight: 700,
      }}
    >
      {scene.title}
    </div>
  </SceneShell>
);

export const InternetExplainer: React.FC = () => {
  const frame = useCurrentFrame();
  const total = INTERNET_TIMELINE.totalDurationInFrames;

  const openingFade = interpolate(frame, [0, 12], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const closingFade = interpolate(frame, [total - 24, total], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.background }}>
      {INTERNET_TIMELINE.scenes.map((scene) => {
        const SceneComponent =
          SCENE_COMPONENTS[scene.visualType] ?? FallbackScene;
        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={scene.durationInFrames}
            name={scene.title}
          >
            <AbsoluteFill>
              <SceneComponent scene={scene} />
              <SceneCaption scene={scene} />
              <Audio src={staticFile(scene.narrationFile)} volume={1} />
            </AbsoluteFill>
          </Sequence>
        );
      })}
      {/* Open on black and settle back to black at the very end. */}
      <AbsoluteFill
        style={{ backgroundColor: "#000", opacity: openingFade + closingFade }}
      />
    </AbsoluteFill>
  );
};
