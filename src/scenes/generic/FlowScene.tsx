import React from "react";
import {
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { chapterLabel, phaseAnchors } from "../../timeline/timing";
import type { GenericSceneProps } from "../../timeline/types";
import { COLORS, FONT_STACK, HEIGHT, WIDTH } from "../../theme";
import { SceneShell } from "../SceneShell";

/**
 * Generic "flow" visual: a zig-zag route through one labeled waypoint per
 * visual-hint entry (source first, destination last), drawn progressively,
 * with numbered packets travelling end to end, waypoints flashing as
 * packets pass, and a closing pulse at the destination. Layout adapts to
 * however many waypoints the scene data provides.
 */

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

type Pt = { x: number; y: number };

const labelStyle = {
  fontFamily: FONT_STACK,
  fontSize: 30,
  fontWeight: 600,
  fill: COLORS.white,
  textAnchor: "middle" as const,
};

/** Vertical zig-zag from the bottom of the canvas up to the top. */
const waypointPoint = (index: number, count: number): Pt => {
  const t = count === 1 ? 0 : index / (count - 1);
  const x = WIDTH * (0.23 + 0.54 * t) + (index % 2 === 0 ? -160 : 160);
  const y = 1430 - (1430 - 360) * t;
  return { x: Math.min(Math.max(x, 180), WIDTH - 180), y };
};

export const FlowScene: React.FC<GenericSceneProps> = ({ scene, index }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const labels = scene.visual?.nodes ?? [scene.title];
  const points = labels.map((_, i) => waypointPoint(i, labels.length));
  const segments = points.slice(0, -1).map((point, i) =>
    Math.hypot(points[i + 1].x - point.x, points[i + 1].y - point.y),
  );
  const routeLength = segments.reduce((total, len) => total + len, 0);
  const hopEase = Easing.inOut(Easing.cubic);

  const pointAt = (u: number): Pt => {
    const target = Math.min(Math.max(u, 0), 1) * routeLength;
    let travelled = 0;
    for (let i = 0; i < segments.length; i += 1) {
      const len = segments[i];
      if (travelled + len >= target || i === segments.length - 1) {
        const localT = hopEase((target - travelled) / len);
        const a = points[i];
        const b = points[i + 1];
        return {
          x: a.x + (b.x - a.x) * localT,
          y: a.y + (b.y - a.y) * localT,
        };
      }
      travelled += len;
    }
    return points[points.length - 1];
  };

  // Fraction along the route at which each intermediate waypoint sits.
  let travelled = 0;
  const hopPositions: number[] = [];
  for (let i = 0; i < segments.length - 1; i += 1) {
    travelled += segments[i];
    hopPositions.push(travelled / routeLength);
  }

  const [routeStart, emitStart, assembleStart, pulseStart] = phaseAnchors(
    scene,
    4,
    fps,
  );

  const routeProgress = interpolate(
    frame,
    [routeStart, routeStart + 70],
    [0, 1],
    { ...clamp, easing: Easing.out(Easing.cubic) },
  );

  const packetCount = Math.min(Math.max(labels.length - 1, 3), 6);
  const travelFrames = Math.max(assembleStart - emitStart - 20, 120);
  const packetU = (i: number) => {
    const start = emitStart + 14 + i * 13;
    return interpolate(frame, [start, start + travelFrames], [0, 1], clamp);
  };

  const hopFlash = (hopIndex: number) => {
    const hopU = hopPositions[hopIndex];
    let flash = 0;
    for (let i = 0; i < packetCount; i += 1) {
      const distance = Math.abs(packetU(i) - hopU);
      flash = Math.max(flash, Math.max(0, 1 - distance * 14));
    }
    return flash;
  };

  const assembleSpring = spring({
    frame: frame - assembleStart,
    fps,
    config: { damping: 100, mass: 1 },
  });

  const dest = points[points.length - 1];
  const pulseAge = frame - pulseStart;
  const pulseFlash = interpolate(pulseAge, [0, 6, 30], [0, 0.25, 0], clamp);
  const pulseRing = interpolate(pulseAge, [0, 32], [0, 1], clamp);

  const routeD = points
    .map((point, i) => `${i === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  const backdrop = (
    <div style={{ position: "absolute", inset: 0 }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at 70% 22%, #0a2148 0%, ${COLORS.background} 45%, #01040c 100%)`,
        }}
      />
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: Math.ceil(WIDTH / 110) }, (_, col) =>
          Array.from({ length: Math.ceil(HEIGHT / 110) }, (_, row) => (
            <circle
              key={`map-${col}-${row}`}
              cx={col * 110 + (row % 2) * 55}
              cy={row * 110}
              r={2.5}
              fill={COLORS.cyan}
              opacity={0.1}
            />
          )),
        )}
      </svg>
    </div>
  );

  return (
    <SceneShell
      scene={scene}
      chapter={chapterLabel(index, scene)}
      backdrop={backdrop}
    >
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <filter id="generic-flow-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Route drawn progressively beneath the packets. */}
        <path
          d={routeD}
          fill="none"
          stroke={COLORS.line}
          strokeWidth={3}
          strokeDasharray={`${routeLength * routeProgress} ${routeLength}`}
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity={routeProgress > 0 ? 0.9 : 0}
        />
        {routeProgress >= 1 && (
          <path
            d={routeD}
            fill="none"
            stroke={COLORS.cyan}
            strokeWidth={4}
            strokeDasharray="8 40"
            strokeDashoffset={-frame * 1.6}
            opacity={0.35}
            filter="url(#generic-flow-glow)"
          />
        )}

        {/* Intermediate waypoints flash as packets pass through. */}
        {points.slice(1, -1).map((point, i) => {
          const flash = hopFlash(i);
          const appearAt = routeProgress > (i + 0.5) / (points.length - 1);
          return (
            <g key={`hop-${i}`} transform={`translate(${point.x} ${point.y})`}>
              <circle
                r={44 + flash * 10}
                fill="#0a1c3a"
                stroke={flash > 0.2 ? COLORS.cyan : COLORS.blue}
                strokeWidth={3 + flash * 3}
                opacity={appearAt ? 1 : 0}
                filter="url(#generic-flow-glow)"
              />
              <circle r={14} fill={COLORS.cyan} opacity={0.5 + flash * 0.5} />
              {labels[i + 1] && (
                <text y={92} {...labelStyle} opacity={0.75}>
                  {labels[i + 1]}
                </text>
              )}
            </g>
          );
        })}

        {/* Source waypoint as a device card. */}
        <g transform={`translate(${points[0].x} ${points[0].y})`}>
          <rect
            x={-95}
            y={-110}
            width={190}
            height={124}
            rx={12}
            fill="#0a1c3a"
            stroke={COLORS.cyan}
            strokeWidth={4}
            filter="url(#generic-flow-glow)"
          />
          <rect
            x={-120}
            y={22}
            width={240}
            height={20}
            rx={8}
            fill="#123a6d"
            stroke={COLORS.blue}
            strokeWidth={3}
          />
          <text y={92} {...labelStyle}>
            {labels[0]}
          </text>
        </g>

        {/* Destination waypoint as a server stack. */}
        <g transform={`translate(${dest.x} ${dest.y})`}>
          <rect
            x={-80}
            y={-10}
            width={160}
            height={52}
            rx={10}
            fill="#0a1c3a"
            stroke={COLORS.blue}
            strokeWidth={4}
            filter="url(#generic-flow-glow)"
          />
          <rect
            x={-80}
            y={-66}
            width={160}
            height={52}
            rx={10}
            fill="#0a1c3a"
            stroke={COLORS.blue}
            strokeWidth={4}
            filter="url(#generic-flow-glow)"
          />
          {[0, 1].map((row) =>
            [-46, 0, 46].map((x) => (
              <circle
                key={`server-led-${row}-${x}`}
                cx={x}
                cy={row === 0 ? -40 : 16}
                r={6}
                fill={COLORS.cyan}
                opacity={0.4 + 0.6 * Math.abs(Math.sin(frame / 8 + x + row))}
              />
            )),
          )}
          <text y={120} {...labelStyle}>
            {labels[labels.length - 1]}
          </text>
        </g>

        {/* Numbered packets flowing along the route. */}
        {Array.from({ length: packetCount }, (_, i) => {
          const u = packetU(i);
          if (u <= 0 || u >= 1) return null;
          const point = pointAt(u);
          return (
            <g key={`packet-${i}`} transform={`translate(${point.x} ${point.y})`}>
              <rect
                x={-24}
                y={-24}
                width={48}
                height={48}
                rx={8}
                fill="#0a1c3a"
                stroke={COLORS.cyan}
                strokeWidth={3}
                filter="url(#generic-flow-glow)"
              />
              <text y={10} {...labelStyle} fontSize={26}>
                {i + 1}
              </text>
            </g>
          );
        })}

        {/* Assembled result card beside the destination. */}
        {assembleSpring > 0.01 && (
          <g
            transform={`translate(${dest.x - 250} ${dest.y + 40}) scale(${assembleSpring})`}
          >
            <rect
              x={-95}
              y={-130}
              width={190}
              height={260}
              rx={16}
              fill="#0a1c3a"
              stroke={COLORS.cyan}
              strokeWidth={4}
              filter="url(#generic-flow-glow)"
            />
            {[0, 1, 2].map((row) => (
              <rect
                key={`page-line-${row}`}
                x={-65}
                y={-90 + row * 52}
                width={row === 2 ? 70 : 130}
                height={14}
                rx={7}
                fill={COLORS.cyan}
                opacity={0.7}
              />
            ))}
          </g>
        )}

        {/* Closing pulse off the destination. */}
        {pulseFlash > 0 && (
          <rect
            x={0}
            y={0}
            width={WIDTH}
            height={HEIGHT}
            fill={COLORS.white}
            opacity={pulseFlash}
            pointerEvents="none"
          />
        )}
        {pulseRing > 0 && pulseRing < 1 && (
          <circle
            cx={dest.x}
            cy={dest.y}
            r={90 + pulseRing * 220}
            fill="none"
            stroke={COLORS.cyan}
            strokeWidth={5 * (1 - pulseRing)}
            opacity={1 - pulseRing}
            filter="url(#generic-flow-glow)"
          />
        )}
      </svg>
    </SceneShell>
  );
};
