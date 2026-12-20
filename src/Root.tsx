import React from "react";
import { Composition } from "remotion";
import { AIMotion } from "./AIMotion";
import { HOW_INTERNET_WORKS_TIMELINE } from "./timelines/howInternetWorks";
import { timelineDurationInFrames, timelineFps } from "./timeline/timing";
import { INTERNET_TIMELINE } from "./internetTimeline";
import { GenericExplainer } from "./videos/GenericExplainer";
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
      <Composition
        id="GenericExplainer"
        component={GenericExplainer}
        durationInFrames={timelineDurationInFrames(HOW_INTERNET_WORKS_TIMELINE)}
        fps={timelineFps(HOW_INTERNET_WORKS_TIMELINE)}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ timeline: HOW_INTERNET_WORKS_TIMELINE }}
      />
    </>
  );
};
