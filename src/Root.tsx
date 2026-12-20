import React from "react";
import { Composition } from "remotion";
import { AIMotion } from "./AIMotion";
import { HOW_INTERNET_WORKS_TIMELINE } from "./timelines/howInternetWorks";
import { timelineDurationInFrames, timelineFps } from "./timeline/timing";
import { parseTimeline } from "./timeline/validate";
import { INTERNET_TIMELINE } from "./internetTimeline";
import { GenericExplainer } from "./videos/GenericExplainer";
import { GPSQualityExplainer } from "./videos/GPSQualityExplainer";
import { GPSTemplateExperiment } from "./videos/GPSTemplateExperiment";
import { HOW_GPS_WORKS_TIMELINE } from "./timelines/howGpsWorks";
import { InternetExplainer } from "./videos/InternetExplainer";
import { DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH } from "./theme";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="AIMotion"
        component={AIMotion}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="InternetExplainer"
        component={InternetExplainer}
        durationInFrames={INTERNET_TIMELINE.totalDurationInFrames}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      {/*
        One generic composition for every topic. The timeline arrives as an
        input prop: defaultProps only exist so Studio previews the internet
        timeline out of the box. Duration and fps are derived from whatever
        timeline is passed, via --props=<file> or Studio props editing.
      */}
      <Composition
        id="GenericExplainer"
        component={GenericExplainer}
        defaultProps={{ timeline: HOW_INTERNET_WORKS_TIMELINE }}
        durationInFrames={timelineDurationInFrames(HOW_INTERNET_WORKS_TIMELINE)}
        fps={timelineFps(HOW_INTERNET_WORKS_TIMELINE)}
        width={WIDTH}
        height={HEIGHT}
        calculateMetadata={({ props }) => {
          const timeline = parseTimeline(props.timeline);
          return {
            durationInFrames: timelineDurationInFrames(timeline),
            fps: timelineFps(timeline),
          };
        }}
      />
      {/*
        GPS topic variant: same data-driven pipeline and timeline shape,
        but every scene renderer draws GPS-accurate artwork (Earth with
        orbiting satellites, a phone receiver with distance rings, a map
        with the blue dot). GenericExplainer stays untouched and renders
        other topics exactly as before.
      */}
      <Composition
        id="GPSTemplateExperiment"
        component={GPSTemplateExperiment}
        defaultProps={{ timeline: HOW_GPS_WORKS_TIMELINE, theme: "black-gold" }}
        durationInFrames={timelineDurationInFrames(HOW_GPS_WORKS_TIMELINE)}
        fps={timelineFps(HOW_GPS_WORKS_TIMELINE)}
        width={WIDTH}
        height={HEIGHT}
        calculateMetadata={({ props }) => {
          const timeline = parseTimeline(props.timeline);
          return {
            durationInFrames: timelineDurationInFrames(timeline),
            fps: timelineFps(timeline),
          };
        }}
      />
      <Composition
        id="GPSTemplateExperimentNavyTech"
        component={GPSTemplateExperiment}
        defaultProps={{ timeline: HOW_GPS_WORKS_TIMELINE, theme: "navy-tech" }}
        durationInFrames={timelineDurationInFrames(HOW_GPS_WORKS_TIMELINE)}
        fps={timelineFps(HOW_GPS_WORKS_TIMELINE)}
        width={WIDTH}
        height={HEIGHT}
      />
      <Composition
        id="GPSQualityExplainer"
        component={GPSQualityExplainer}
        defaultProps={{ timeline: HOW_GPS_WORKS_TIMELINE }}
        durationInFrames={timelineDurationInFrames(HOW_GPS_WORKS_TIMELINE)}
        fps={timelineFps(HOW_GPS_WORKS_TIMELINE)}
        width={WIDTH}
        height={HEIGHT}
        calculateMetadata={({ props }) => {
          const timeline = parseTimeline(props.timeline);
          return {
            durationInFrames: timelineDurationInFrames(timeline),
            fps: timelineFps(timeline),
          };
        }}
      />
    </>
  );
};
