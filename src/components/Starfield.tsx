/**
 * Adapted from the Starfield template in remotion-template-library.
 * Copyright (c) the React Video Editor template contributors.
 * Licensed under the MIT License; see the upstream repository README.
 */
import React, { createContext, useContext } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { GpsTemplateTheme } from "../theme/gpsTemplateThemes";

export const StarfieldThemeContext = createContext<GpsTemplateTheme | null>(null);
export const useStarfieldTheme = () => useContext(StarfieldThemeContext);

export type StarfieldProps = {
  backgroundColor: string;
  starColor: string;
  starCount?: number;
};

/** A deterministic flying-through-space layer that fills the composition. */
export const Starfield: React.FC<StarfieldProps> = ({
  backgroundColor,
  starColor,
  starCount = 80,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const cx = width / 2;
  const cy = height / 2;

  const stars = Array.from({ length: starCount }, (_, i) => {
    const seedAngle = ((i * 137.508) % 360) * (Math.PI / 180);
    const seedRadius = ((i * 31 + 17) % 50) / 50;
    const speed = 0.5 + ((i * 7 + 3) % 10) / 10;
    const baseSize = 1 + ((i * 13 + 5) % 3);
    const cycleLength = fps * 5;
    const progress = ((frame * speed + i * 15) % cycleLength) / cycleLength;
    const radius = seedRadius * 20 + progress * Math.max(cx, cy) * 1.2;
    const scale = 1 + progress * 2;
    return {
      x: cx + Math.cos(seedAngle) * radius,
      y: cy + Math.sin(seedAngle) * radius,
      size: baseSize * scale,
      opacity: Math.min(progress * 4, 1) * Math.max(1 - progress * 0.8, 0.2),
      key: i,
    };
  });

  return (
    <div style={{ position: "absolute", inset: 0, backgroundColor, overflow: "hidden", pointerEvents: "none" }}>
      {stars.map((star) => (
        <div
          key={star.key}
          style={{
            position: "absolute",
            left: star.x,
            top: star.y,
            width: star.size,
            height: star.size,
            borderRadius: "50%",
            backgroundColor: starColor,
            opacity: star.opacity,
            transform: "translate(-50%, -50%)",
          }}
        />
      ))}
    </div>
  );
};
