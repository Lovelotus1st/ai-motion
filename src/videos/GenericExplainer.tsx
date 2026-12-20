import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { FlowScene } from "../scenes/generic/FlowScene";
import { NetworkScene } from "../scenes/generic/NetworkScene";
import { TitleScene } from "../scenes/generic/TitleScene";
import { SceneCaption } from "../scenes/SceneCaption";
import { SceneShell } from "../scenes/SceneShell";
import { ensureStaticMediaExists } from "../timeline/media";
import { timelineDurationInFrames } from "../timeline/timing";
import { parseTimeline } from "../timeline/validate";
import type {
  GenericScene,
  GenericSceneProps,
  GenericTimeline,
} from "../timeline/types";
import { COLORS } from "../theme";

/**
 * Experiment 5 — reusable, data-driven explainer.
 *
 * The composition is fully generic: it receives a timeline (topic, scenes
 * with titles, descriptions, visual types, timings, narration and
 * subtitle paths, and caption cues) and lays every scene out from that
 * data. Scene visuals come from a renderer registry keyed by visualType
 * ("title", "network", "flow"); the total duration is computed from the
 * scene layout rather than hardcoded. Narration audio starts with its
 * scene Sequence and captions use the same scene-relative cue times, so
 * audio and subtitles stay in sync for any timeline.
 */

type SceneRenderer = React.FC<GenericSceneProps>;

const SCENE_RENDERERS: Record<string, SceneRenderer> = {
  title: TitleScene,
  network: NetworkScene,
  flow: FlowScene,
};

/** Rendered if a timeline ever uses a visualType without a renderer. */
const FallbackScene: SceneRenderer = ({ scene, index }) => (
  <SceneShell scene={scene} chapter={`${String(index + 1).padStart(2, "0")}`}>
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

export type GenericExplainerProps = {
  timeline: GenericTimeline;
};

export const GenericExplainer: React.FC<GenericExplainerProps> = ({
  timeline: rawTimeline,
}) => {
  // Props can come from defaultProps, Studio or a --props JSON file, so the
  // timeline is validated (and malformed structure fails loudly) here too,
  // not only in calculateMetadata.
  const timeline = parseTimeline(rawTimeline);
  for (const scene of timeline.scenes) {
    ensureStaticMediaExists(scene.id, scene.narrationFile);
  }

  const frame = useCurrentFrame();
  const total = timelineDurationInFrames(timeline);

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
      {timeline.scenes.map((scene: GenericScene, index) => {
        const SceneRenderer = SCENE_RENDERERS[scene.visualType] ?? FallbackScene;
        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={scene.durationInFrames}
            name={scene.title}
          >
            <AbsoluteFill>
              <SceneRenderer scene={scene} topic={timeline.topic} index={index} />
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
