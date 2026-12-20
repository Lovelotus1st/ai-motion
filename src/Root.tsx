import React from "react";
import { Composition } from "remotion";
import { AIMotion } from "./AIMotion";
import { INTERNET_TIMELINE } from "./internetTimeline";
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
    </>
  );
};
