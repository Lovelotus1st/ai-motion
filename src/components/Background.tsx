import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { COLORS, HEIGHT, LAYOUT, WIDTH } from "../theme";

const AMBIENT_DOT_COUNT = 30;

/**
 * Dark navy backdrop with a soft blue halo behind the network and a field of
 * slowly drifting light specks, all generated procedurally (no images).
 */
export const Background: React.FC = () => {
  const dots = new Array(AMBIENT_DOT_COUNT).fill(0).map((_, i) => ({
    x: random(`x-${i}`) * WIDTH,
    y: random(`y-${i}`) * HEIGHT,
    size: 2 + random(`s-${i}`) * 4,
    driftSpeed: 0.15 + random(`d-${i}`) * 0.35,
    twinkleOffset: random(`t-${i}`) * Math.PI * 2,
  }));

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at ${LAYOUT.networkCenterX}px ${LAYOUT.networkCenterY}px, ${
            COLORS.backgroundGlow
          } 0%, ${COLORS.background} 55%, #020614 100%)`,
        }}
      />
      <svg
        width={WIDTH}
        height={HEIGHT}
        style={{ position: "absolute", inset: 0 }}
      >
        {dots.map((dot, i) => (
          <AmbientDot key={i} index={i} {...dot} />
        ))}
      </svg>
      {/* Vignette for the premium documentary look. */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)",
        }}
      />
    </div>
  );
};

const AmbientDot: React.FC<{
  index: number;
  x: number;
  y: number;
  size: number;
  driftSpeed: number;
  twinkleOffset: number;
}> = ({ index, x, y, size, driftSpeed, twinkleOffset }) => {
  const frame = useCurrentFrame();
  const drift = frame * driftSpeed;
  const twinkle = 0.25 + 0.2 * Math.sin(frame / 40 + twinkleOffset);
  const opacity = interpolate(Math.min(frame / 40, 1), [0, 1], [0, twinkle]);
  return (
    <circle
      cx={x + Math.sin(drift + twinkleOffset) * 30}
      cy={y - drift * 6}
      r={size / 2}
      fill={index % 3 === 0 ? COLORS.cyan : COLORS.blue}
      opacity={opacity}
    />
  );
};
