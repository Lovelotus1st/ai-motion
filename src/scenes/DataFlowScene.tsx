import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { TimelineScene } from "../internetTimeline";
import { COLORS, FONT_STACK, FPS, HEIGHT, WIDTH } from "../theme";
import { SceneShell } from "./SceneShell";

/**
 * Scene 3 — "Packets Find Their Way".
 * Numbered packets leave a source computer and travel hop by hop through
 * a chain of routers before converging on the destination server, where
 * they reassemble into the loaded page while the narration says
 * "the packets reassemble and the page loads".
 */

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

type Pt = { x: number; y: number };

const SOURCE: Pt = { x: 250, y: 1430 };
const HOPS: Pt[] = [
  { x: 540, y: 1210 },
  { x: 790, y: 980 },
  { x: 470, y: 790 },
  { x: 730, y: 600 },
];
const DEST: Pt = { x: 840, y: 360 };

const WAYPOINTS: Pt[] = [SOURCE, ...HOPS, DEST];

const SEGMENT_LENGTHS = WAYPOINTS.slice(0, -1).map((point, i) => {
  const next = WAYPOINTS[i + 1];
  return Math.hypot(next.x - point.x, next.y - point.y);
});
const ROUTE_LENGTH = SEGMENT_LENGTHS.reduce((total, len) => total + len, 0);

const hopEase = Easing.inOut(Easing.cubic);

/** Position along the multi-hop route; u in [0, 1] spans the whole path. */
const pointAt = (u: number) => {
  const target = Math.min(Math.max(u, 0), 1) * ROUTE_LENGTH;
  let travelled = 0;
  for (let i = 0; i < SEGMENT_LENGTHS.length; i += 1) {
    const len = SEGMENT_LENGTHS[i];
    if (travelled + len >= target || i === SEGMENT_LENGTHS.length - 1) {
      const localT = hopEase((target - travelled) / len);
      const a = WAYPOINTS[i];
      const b = WAYPOINTS[i + 1];
      return {
        x: a.x + (b.x - a.x) * localT,
        y: a.y + (b.y - a.y) * localT,
      };
    }
    travelled += len;
  }
  return DEST;
};

/** Route progress (0..1) at which each router sits. */
const HOP_POSITIONS = SEGMENT_LENGTHS.slice(0, -1).map((_, i) =>
  SEGMENT_LENGTHS.slice(0, i + 1).reduce((total, len) => total + len, 0) /
  ROUTE_LENGTH,
);

const PACKET_COUNT = 5;

/** Frame at which the cue containing `needle` begins (scene-relative). */
const cueStart = (scene: TimelineScene, needle: string) => {
  const cue = scene.captions.find((caption) =>
    caption.text.toLowerCase().includes(needle),
  );
  return cue ? Math.round(cue.start * FPS) : 0;
};

const labelStyle = {
  fontFamily: FONT_STACK,
  fontSize: 30,
  fontWeight: 600,
  fill: COLORS.white,
  textAnchor: "middle" as const,
};

export const DataFlowScene: React.FC<{ scene: TimelineScene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Phase anchors ride the narration cues.
  const routeDrawStart = cueStart(scene, "address") - 2;
  const emitStart = cueStart(scene, "address") + 14;
  const travelFrames = Math.max(
    Math.round((cueStart(scene, "computer") - emitStart) * 0.9),
    120,
  );
  const assembleStart = cueStart(scene, "reassemble") + 30;
  const blinkStart = cueStart(scene, "blink");

  const routeProgress = interpolate(
    frame,
    [routeDrawStart, routeDrawStart + 70],
    [0, 1],
    { ...clamp, easing: Easing.out(Easing.cubic) },
  );

  const packetU = (i: number) => {
    const start = emitStart + i * 13;
    return interpolate(frame, [start, start + travelFrames], [0, 1], clamp);
  };

  // Routers flash while a packet passes through them.
  const hopFlash = (hopIndex: number) => {
    const hopU = HOP_POSITIONS[hopIndex];
    let flash = 0;
    for (let i = 0; i < PACKET_COUNT; i += 1) {
      const u = packetU(i);
      const distance = Math.abs(u - hopU);
      flash = Math.max(flash, Math.max(0, 1 - distance * 14));
    }
    return flash;
  };

  const assembleSpring = spring({
    frame: frame - assembleStart,
    fps,
    config: { damping: 100, mass: 1 },
  });

  // The "in a blink" pulse: a bright ripple off the destination server.
  const blinkAge = frame - blinkStart;
  const blinkFlash = interpolate(blinkAge, [0, 6, 30], [0, 0.25, 0], clamp);
  const blinkRing = interpolate(blinkAge, [0, 32], [0, 1], clamp);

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
        {/* Stylized world-map dot field. */}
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
      chapter="03 · Packets in Motion"
      backdrop={backdrop}
    >
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <filter id="flow-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* The route, drawn hop by hop beneath the packets. */}
        <path
          d={WAYPOINTS.map(
            (point, i) => `${i === 0 ? "M" : "L"} ${point.x} ${point.y}`,
          ).join(" ")}
          fill="none"
          stroke={COLORS.line}
          strokeWidth={3}
          strokeDasharray={`${ROUTE_LENGTH * routeProgress} ${ROUTE_LENGTH}`}
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity={routeProgress > 0 ? 0.9 : 0}
        />
        {/* Direction-of-travel shimmer once the route is complete. */}
        {routeProgress >= 1 && (
          <path
            d={WAYPOINTS.map(
              (point, i) => `${i === 0 ? "M" : "L"} ${point.x} ${point.y}`,
            ).join(" ")}
            fill="none"
            stroke={COLORS.cyan}
            strokeWidth={4}
            strokeDasharray="8 40"
            strokeDashoffset={-frame * 1.6}
            opacity={0.35}
            filter="url(#flow-glow)"
          />
        )}

        {/* Routers along the route, pinging as packets pass through. */}
        {HOPS.map((hop, i) => {
          const flash = hopFlash(i);
          return (
            <g key={`hop-${i}`} transform={`translate(${hop.x} ${hop.y})`}>
              <circle
                r={44 + flash * 10}
                fill="#0a1c3a"
                stroke={flash > 0.2 ? COLORS.cyan : COLORS.blue}
                strokeWidth={3 + flash * 3}
                opacity={routeProgress > (i + 0.5) / (WAYPOINTS.length - 1) ? 1 : 0}
                filter="url(#flow-glow)"
              />
              <circle r={14} fill={COLORS.cyan} opacity={0.5 + flash * 0.5} />
              {flash > 0 && (
                <circle
                  r={44 + (1 - flash) * 46}
                  fill="none"
                  stroke={COLORS.cyan}
                  strokeWidth={3}
                  opacity={flash * 0.6}
                />
              )}
              <text y={92} {...labelStyle} opacity={0.75}>
                Router
              </text>
            </g>
          );
        })}

        {/* Source computer. */}
        <g transform={`translate(${SOURCE.x} ${SOURCE.y})`}>
          <rect
            x={-95}
            y={-110}
            width={190}
            height={124}
            rx={12}
            fill="#0a1c3a"
            stroke={COLORS.cyan}
            strokeWidth={4}
            filter="url(#flow-glow)"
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
            Your Computer
          </text>
        </g>

        {/* Destination server, with a page assembling beside it. */}
        <g transform={`translate(${DEST.x} ${DEST.y})`}>
          <rect
            x={-80}
            y={-10}
            width={160}
            height={52}
            rx={10}
            fill="#0a1c3a"
            stroke={COLORS.blue}
            strokeWidth={4}
            filter="url(#flow-glow)"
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
            filter="url(#flow-glow)"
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
            Destination Server
          </text>
        </g>

        {/* Packets: numbered squares flowing along the route. */}
        {Array.from({ length: PACKET_COUNT }, (_, i) => {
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
                filter="url(#flow-glow)"
              />
              <text
                y={10}
                {...labelStyle}
                fontSize={26}
              >
                {i + 1}
              </text>
            </g>
          );
        })}

        {/* Reassembled page card beside the destination. */}
        {assembleSpring > 0.01 && (
          <g
            transform={`translate(${DEST.x - 250} ${DEST.y + 40}) scale(${assembleSpring})`}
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
              filter="url(#flow-glow)"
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

        {/* The final "in a blink" pulse off the server. */}
        {blinkFlash > 0 && (
          <rect
            x={0}
            y={0}
            width={WIDTH}
            height={HEIGHT}
            fill={COLORS.white}
            opacity={blinkFlash}
            pointerEvents="none"
          />
        )}
        {blinkRing > 0 && blinkRing < 1 && (
          <circle
            cx={DEST.x}
            cy={DEST.y}
            r={90 + blinkRing * 220}
            fill="none"
            stroke={COLORS.cyan}
            strokeWidth={5 * (1 - blinkRing)}
            opacity={1 - blinkRing}
            filter="url(#flow-glow)"
          />
        )}
      </svg>
    </SceneShell>
  );
};
