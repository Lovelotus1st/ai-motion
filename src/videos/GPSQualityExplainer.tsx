import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { GpsMapScene } from "../scenes/gps/GpsMapScene";
import { GpsReceiverScene } from "../scenes/gps/GpsReceiverScene";
import { GpsTitleScene } from "../scenes/gps/GpsTitleScene";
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
 * Experiment 7 — GPS-specific visuals on the reusable pipeline.
 *
 * The composition keeps the GenericExplainer contract untouched: the
 * timeline still arrives as data (scenes, timings, narration audio and
 * caption cues) and drives sequencing, captions and audio exactly the
 * same way. Only the scene renderer registry changes: each generic
 * visual type maps to a GPS-specific component whose artwork (Earth,
 * orbiting satellites, a phone receiver, distance rings, a street map)
 * matches the GPS narration instead of the generic laptop/server
 * shapes.
 */
type SceneRenderer = React.FC<GenericSceneProps>;
const SCENE_RENDERERS: Record<string, SceneRenderer> = {
  title: GpsTitleScene,
  network: GpsReceiverScene,
  flow: GpsMapScene,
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
export type GPSQualityExplainerProps = {
  timeline: GenericTimeline;
};
export const GPSQualityExplainer: React.FC<GPSQualityExplainerProps> = ({
  timeline: rawTimeline,
}) => {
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
      {timeline.scenes.map((scene: GenericScene, index: number) => {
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
