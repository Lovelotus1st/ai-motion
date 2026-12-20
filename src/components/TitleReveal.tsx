import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_STACK, LAYOUT, TIMING, TITLE_LINES, WIDTH } from "../theme";

/**
 * The closing typography: an eyebrow label, a growing divider and the title
 * lines revealing one after another with a soft cyan glow.
 */
export const TitleReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const lineAnimations = TITLE_LINES.map((_, i) => {
    const start = TIMING.titleStart + i * TIMING.titleStagger;
    const s = spring({
      frame: frame - start,
      fps,
      config: { damping: 100, mass: 1 },
    });
    return {
      opacity: interpolate(
        frame,
        [start, start + TIMING.titleStagger],
        [0, 1],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
      ),
      translateY: interpolate(s, [0, 1], [70, 0]),
      blur: interpolate(frame, [start, start + TIMING.titleStagger], [8, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    };
  });

  const eyebrowOpacity = interpolate(
    frame,
    [TIMING.titleStart - 20, TIMING.titleStart],
    [0, 0.75],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const dividerWidth = interpolate(
    frame,
    [TIMING.titleStart, TIMING.titleStart + 40],
    [0, 320],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) },
  );

  return (
    <div
      style={{
        position: "absolute",
        top: LAYOUT.titleTop,
        left: 0,
        width: WIDTH,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        fontFamily: FONT_STACK,
        color: COLORS.white,
      }}
    >
      <div
        style={{
          fontSize: 30,
          letterSpacing: 14,
          textTransform: "uppercase",
          color: COLORS.cyan,
          opacity: eyebrowOpacity,
          marginBottom: 34,
        }}
      >
        The Neural Web
      </div>
      <div
        style={{
          height: 2,
          width: dividerWidth,
          background: `linear-gradient(90deg, transparent, ${COLORS.cyan}, transparent)`,
          marginBottom: 48,
        }}
      />
      {TITLE_LINES.map((line, i) => (
        <div
          key={line}
          style={{
            fontSize: i === 1 ? 128 : 104,
            fontWeight: 700,
            letterSpacing: 2,
            lineHeight: 1.12,
            textAlign: "center",
            opacity: lineAnimations[i].opacity,
            transform: `translateY(${lineAnimations[i].translateY}px)`,
            filter: `blur(${lineAnimations[i].blur}px)`,
            textShadow: `0 0 42px ${COLORS.titleGlow}`,
          }}
        >
          {line}
        </div>
      ))}
    </div>
  );
};
