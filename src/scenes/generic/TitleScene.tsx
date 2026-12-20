import React from "react";
import {
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { chapterLabel, phaseAnchors, splitTopicLines } from "../../timeline/timing";
import type { GenericSceneProps } from "../../timeline/types";
import { COLORS, FONT_STACK, HEIGHT, WIDTH } from "../../theme";
import { SceneShell } from "../SceneShell";

/**
 * Generic "title" visual: the topic as an animated title card over a
 * glowing sphere that draws its grid, sprouts connection nodes and links
 * them with arcs. All text comes from the timeline data (topic and scene
 * title); phase timing rides the scene's narration cues. The number of
 * surface nodes follows the scene's visual hint when present.
 */

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const GLOBE = { cx: WIDTH / 2, cy: 1100, r: 300 };

const labelStyle = {
  fontFamily: FONT_STACK,
  fontWeight: 600,
  textAnchor: "middle" as const,
};

export const TitleScene: React.FC<GenericSceneProps> = ({ scene, topic, index }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const [appear, gridStart, nodesStart, arcsStart] = phaseAnchors(scene, 4, fps);

  const titleLines = splitTopicLines(topic);

  const nodeCount = Math.max(
    3,
    scene.visual?.nodes?.length ?? 7,
  );
  const nodes = Array.from({ length: nodeCount }, (_, i) => {
    const angle = (i / nodeCount) * Math.PI * 2 - Math.PI / 2;
    return {
      x: GLOBE.cx + Math.cos(angle) * GLOBE.r * 0.78,
      y: GLOBE.cy + Math.sin(angle) * GLOBE.r * 0.78,
    };
  });

  const arcPath = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = mx - GLOBE.cx;
    const dy = my - GLOBE.cy;
    const len = Math.hypot(dx, dy) || 1;
    const cx = GLOBE.cx + (dx / len) * (len * 1.42);
    const cy = GLOBE.cy + (dy / len) * (len * 1.42);
    return `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;
  };
  const arcs = nodes.map((node, i) =>
    arcPath(node, nodes[(i + 1) % nodes.length]),
  );

  const globeSpring = spring({
    frame: frame - (appear + 8),
    fps,
    config: { damping: 200, mass: 1.1 },
  });
  const globeOpacity = interpolate(frame, [appear + 8, appear + 24], [0, 1], clamp);
  const pulse = 1 + 0.02 * Math.sin(frame / 11);

  const meridians = [0.28, 0.62, 0.9];
  const latitudes = [-0.45, 0, 0.45];
  const gridProgress = (i: number) =>
    interpolate(
      frame,
      [gridStart + i * 7, gridStart + i * 7 + 30],
      [0, 1],
      { ...clamp, easing: Easing.out(Easing.cubic) },
    );

  const nodeScale = (i: number) =>
    spring({
      frame: frame - (nodesStart + i * 9),
      fps,
      config: { damping: 14, mass: 0.8 },
    });

  const arcProgress = (i: number) =>
    interpolate(
      frame,
      [arcsStart + i * 10, arcsStart + i * 10 + 36],
      [0, 1],
      { ...clamp, easing: Easing.inOut(Easing.cubic) },
    );
  const flowOpacity = interpolate(frame, [arcsStart + 60, arcsStart + 90], [0, 0.6], clamp);

  const drift = Math.sin(frame / 83) * 14;

  const titleAnimations = titleLines.map((_, i) => {
    const start = appear + 4 + i * 11;
    const s = spring({
      frame: frame - start,
      fps,
      config: { damping: 100, mass: 1 },
    });
    return {
      opacity: interpolate(frame, [start, start + 12], [0, 1], clamp),
      translateY: interpolate(s, [0, 1], [70, 0]),
      blur: interpolate(frame, [start, start + 12], [8, 0], clamp),
    };
  });

  const backdrop = (
    <div style={{ position: "absolute", inset: 0 }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at ${GLOBE.cx}px ${GLOBE.cy}px, ${
            COLORS.backgroundGlow
          } 0%, ${COLORS.background} 52%, #020614 100%)`,
        }}
      />
    </div>
  );

  return (
    <SceneShell scene={scene} chapter={chapterLabel(index, scene)} backdrop={backdrop}>
      <div
        style={{
          position: "absolute",
          top: 300,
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
            opacity: titleAnimations[0].opacity * 0.85,
            marginBottom: 30,
          }}
        >
          {scene.title}
        </div>
        {titleLines.map((line, i) => (
          <div
            key={line}
            style={{
              fontSize: i === titleLines.length - 1 ? 108 : 96,
              fontWeight: 700,
              letterSpacing: 2,
              lineHeight: 1.1,
              textAlign: "center",
              opacity: titleAnimations[i].opacity,
              transform: `translateY(${titleAnimations[i].translateY}px)`,
              filter: `blur(${titleAnimations[i].blur}px)`,
              textShadow: `0 0 42px ${COLORS.titleGlow}`,
            }}
          >
            {line}
          </div>
        ))}
      </div>

      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <filter id="generic-title-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="generic-title-core">
            <stop offset="0%" stopColor="#12336d" />
            <stop offset="70%" stopColor="#0a1c3a" />
            <stop offset="100%" stopColor="#061428" />
          </radialGradient>
        </defs>

        <g transform={`translate(${drift} 0)`} opacity={globeOpacity}>
          <g
            transform={`translate(${GLOBE.cx} ${GLOBE.cy}) scale(${globeSpring * pulse}) translate(${-GLOBE.cx} ${-GLOBE.cy})`}
          >
            <circle
              cx={GLOBE.cx}
              cy={GLOBE.cy}
              r={GLOBE.r * 1.32}
              fill="none"
              stroke={COLORS.blue}
              strokeWidth={1.5}
              opacity={0.3}
            />
            <circle
              cx={GLOBE.cx}
              cy={GLOBE.cy}
              r={GLOBE.r * 1.14}
              fill="none"
              stroke={COLORS.cyan}
              strokeWidth={1.5}
              opacity={0.22}
            />
            <circle
              cx={GLOBE.cx}
              cy={GLOBE.cy}
              r={GLOBE.r}
              fill="url(#generic-title-core)"
              stroke={COLORS.cyan}
              strokeWidth={3}
              filter="url(#generic-title-glow)"
            />
            {meridians.map((rx, i) => (
              <ellipse
                key={`meridian-${i}`}
                cx={GLOBE.cx}
                cy={GLOBE.cy}
                rx={GLOBE.r * rx}
                ry={GLOBE.r}
                fill="none"
                stroke={COLORS.line}
                strokeWidth={2}
                opacity={0.5 * gridProgress(i)}
              />
            ))}
            {latitudes.map((offset, i) => (
              <ellipse
                key={`latitude-${i}`}
                cx={GLOBE.cx}
                cy={GLOBE.cy + offset * GLOBE.r}
                rx={GLOBE.r * Math.sqrt(Math.max(1 - offset * offset, 0.2))}
                ry={GLOBE.r * 0.16}
                fill="none"
                stroke={COLORS.line}
                strokeWidth={2}
                opacity={0.5 * gridProgress(i + meridians.length)}
              />
            ))}
          </g>

          {arcs.map((d, i) => {
            const progress = arcProgress(i);
            const approxLen = 900;
            return (
              <g key={`arc-${i}`}>
                <path
                  d={d}
                  fill="none"
                  stroke={COLORS.line}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeDasharray={`${approxLen * progress} ${approxLen}`}
                  opacity={progress > 0 ? 1 : 0}
                />
                {progress >= 1 && (
                  <path
                    d={d}
                    fill="none"
                    stroke={COLORS.cyan}
                    strokeWidth={4}
                    strokeLinecap="round"
                    strokeDasharray="10 34"
                    strokeDashoffset={-frame * 1.8}
                    opacity={flowOpacity}
                    filter="url(#generic-title-glow)"
                  />
                )}
              </g>
            );
          })}

          {nodes.map((node, i) => {
            const scale = nodeScale(i);
            if (scale <= 0.01) return null;
            return (
              <g
                key={`node-${i}`}
                transform={`translate(${node.x} ${node.y}) scale(${scale})`}
              >
                <circle
                  r={22}
                  fill="#0a1c3a"
                  stroke={i % 2 === 0 ? COLORS.cyan : COLORS.blue}
                  strokeWidth={3}
                  filter="url(#generic-title-glow)"
                />
                <circle r={9} fill={COLORS.cyan} opacity={0.9} />
                {scene.visual?.nodes?.[i] && (
                  <text y={56} {...labelStyle} fontSize={26} fill={COLORS.white}>
                    {scene.visual.nodes[i]}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </SceneShell>
  );
};
