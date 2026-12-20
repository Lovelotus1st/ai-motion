import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { StarfieldThemeContext } from "../components/Starfield";
import { GpsMapScene } from "../scenes/gps/GpsMapScene";
import { GpsReceiverScene } from "../scenes/gps/GpsReceiverScene";
import { GpsTitleScene } from "../scenes/gps/GpsTitleScene";
import { SceneCaption } from "../scenes/SceneCaption";
import { ensureStaticMediaExists } from "../timeline/media";
import { timelineDurationInFrames } from "../timeline/timing";
import { parseTimeline } from "../timeline/validate";
import type { GenericScene, GenericTimeline } from "../timeline/types";
import { GPS_TEMPLATE_THEMES, type GpsTemplateThemeName } from "../theme/gpsTemplateThemes";

const RENDERERS = {
  title: GpsTitleScene,
  network: GpsReceiverScene,
  flow: GpsMapScene,
} as const;

export type GPSTemplateExperimentProps = {
  timeline: GenericTimeline;
  theme: GpsTemplateThemeName;
};

export const GPSTemplateExperiment: React.FC<GPSTemplateExperimentProps> = ({ timeline: rawTimeline, theme }) => {
  const timeline = parseTimeline(rawTimeline);
  for (const scene of timeline.scenes) ensureStaticMediaExists(scene.id, scene.narrationFile);
  const frame = useCurrentFrame();
  const total = timelineDurationInFrames(timeline);
  const openingFade = interpolate(frame, [0, 12], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const closingFade = interpolate(frame, [total - 24, total], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <StarfieldThemeContext.Provider value={GPS_TEMPLATE_THEMES[theme]}>
      <AbsoluteFill style={{ backgroundColor: GPS_TEMPLATE_THEMES[theme].background }}>
        {timeline.scenes.map((scene: GenericScene, index: number) => {
          const SceneRenderer = RENDERERS[scene.visualType as keyof typeof RENDERERS];
          if (!SceneRenderer) return null;
          return (
            <Sequence key={scene.id} from={scene.startFrame} durationInFrames={scene.durationInFrames} name={scene.title}>
              <AbsoluteFill>
                {scene.visualType === "title" ? (
                  <GpsTitleScene
                    scene={scene}
                    topic={timeline.topic}
                    index={index}
                    illustrationOffsetY={-350}
                  />
                ) : (
                  <SceneRenderer scene={scene} topic={timeline.topic} index={index} />
                )}
                <SceneCaption scene={scene} />
                <Audio src={staticFile(scene.narrationFile)} volume={1} />
              </AbsoluteFill>
            </Sequence>
          );
        })}
        <AbsoluteFill style={{ backgroundColor: "#000", opacity: openingFade + closingFade }} />
      </AbsoluteFill>
    </StarfieldThemeContext.Provider>
  );
};
