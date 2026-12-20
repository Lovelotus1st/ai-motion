import React from "react";
import {
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { TimelineScene } from "../internetTimeline";
import { COLORS, FONT_STACK, FPS, HEIGHT, WIDTH } from "../theme";
import { SceneShell } from "./SceneShell";

/**
 * Scene 2 — "Your Device Joins a Network".
 * A laptop links to a home router over Wi-Fi, the router reaches the
 * internet provider, and the provider opens into the wider network of
 * networks. Packet squares start streaming along the links once the
 * narration reaches "tiny pieces called packets".
 */

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const LAPTOP = { x: 250, y: 1300 };
const ROUTER = { x: 795, y: 1180 };
const ISP = { x: 540, y: 820 };
const MESH_CENTER = { x: 540, y: 470 };

const MESH_NODES = [
  { x: 540, y: 210 },
  { x: 800, y: 320 },
  { x: 855, y: 560 },
  { x: 705, y: 720 },
  { x: 375, y: 720 },
  { x: 225, y: 560 },
  { x: 280, y: 320 },
] as const;

/** Frame at which the cue containing `needle` begins (scene-relative). */
const cueStart = (scene: TimelineScene, needle: string) => {
  const cue = scene.captions.find((caption) =>
    caption.text.toLowerCase().includes(needle),
  );
  return cue ? Math.round(cue.start * FPS) : 0;
};

/** Point along the laptop -> router -> provider route for packets. */
const routePoint = (t: number) => {
  const first = {
    x: LAPTOP.x + (ROUTER.x - LAPTOP.x) * Math.min(t / 0.5, 1),
    y: LAPTOP.y + (ROUTER.y - LAPTOP.y) * Math.min(t / 0.5, 1),
  };
  if (t <= 0.5) return first;
  const u = (t - 0.5) / 0.5;
  return {
    x: ROUTER.x + (ISP.x - ROUTER.x) * u,
    y: ROUTER.y + (ISP.y - ROUTER.y) * u,
  };
};

/** Wi-Fi wave arcs, drawn around the router and aimed at the laptop. */
const wifiArcPath = (radius: number) => {
  const spread = 0.66; // radians of arc on either side of the axis.
  const x1 = Math.cos(-spread) * radius;
  const y1 = Math.sin(-spread) * radius;
  const x2 = Math.cos(spread) * radius;
  const y2 = Math.sin(spread) * radius;
  return `M ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2}`;
};

const WIFI_ARCS = [70, 112, 154] as const;

const labelStyle = {
  fontFamily: FONT_STACK,
  fontSize: 30,
  fontWeight: 600,
  fill: COLORS.white,
  textAnchor: "middle" as const,
};

export const NetworkScene: React.FC<{ scene: TimelineScene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Phase anchors ride the narration cues.
  const laptopAppear = cueStart(scene, "your device") + 6;
  const wifiStart = cueStart(scene, "router") + 4;
  const linkDrawStart = wifiStart + 22;
  const routerAppear = linkDrawStart + 16;
  const providerDrawStart = cueStart(scene, "provider") - 4;
  const ispAppear = providerDrawStart + 26;
  const meshStart = cueStart(scene, "packets") - 6;
  const packetsStart = meshStart + 26;

  const pop = (start: number) =>
    spring({ frame: frame - start, fps, config: { damping: 14, mass: 0.8 } });

  const laptopScale = pop(laptopAppear);
  const routerScale = pop(routerAppear);
  const ispScale = pop(ispAppear);

  const laptopToRouterLen = Math.hypot(
    ROUTER.x - LAPTOP.x,
    ROUTER.y - LAPTOP.y,
  );
  const routerToIspLen = Math.hypot(ISP.x - ROUTER.x, ISP.y - ROUTER.y) * 1.12;

  const linkProgress = (start: number, length: number) =>
    interpolate(frame, [start, start + Math.max(length / 9, 20)], [0, 1], {
      ...clamp,
      easing: Easing.out(Easing.cubic),
    });

  const wifiOpacity = interpolate(frame, [wifiStart, wifiStart + 10], [0, 1], clamp);

  const meshNodeScale = (i: number) => pop(meshStart + i * 7);
  const meshLineProgress = (i: number) =>
    interpolate(
      frame,
      [meshStart + i * 6, meshStart + i * 6 + 26],
      [0, 1],
      { ...clamp, easing: Easing.out(Easing.cubic) },
    );

  const packetsOpacity = interpolate(
    frame,
    [packetsStart, packetsStart + 18],
    [0, 1],
    clamp,
  );

  const packetT = (i: number) =>
    (((frame - packetsStart) / 52 + i * 0.27) % 1 + 1) % 1;

  const wifiAngle =
    (Math.atan2(LAPTOP.y - ROUTER.y, LAPTOP.x - ROUTER.x) * 180) / Math.PI;

  const backdrop = (
    <div style={{ position: "absolute", inset: 0 }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(180deg, #061a3a 0%, ${COLORS.background} 60%, #02060f 100%)`,
        }}
      />
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        {/* Faint blueprint grid to frame the connectivity diagram. */}
        {Array.from({ length: Math.ceil(WIDTH / 120) }, (_, i) => (
          <line
            key={`vx-${i}`}
            x1={i * 120}
            y1={0}
            x2={i * 120}
            y2={HEIGHT}
            stroke={COLORS.ring}
            strokeWidth={1}
            opacity={0.35}
          />
        ))}
        {Array.from({ length: Math.ceil(HEIGHT / 120) }, (_, i) => (
          <line
            key={`hy-${i}`}
            x1={0}
            y1={i * 120}
            x2={WIDTH}
            y2={i * 120}
            stroke={COLORS.ring}
            strokeWidth={1}
            opacity={0.35}
          />
        ))}
      </svg>
    </div>
  );

  return (
    <SceneShell
      scene={scene}
      chapter="02 · Joining the Network"
      backdrop={backdrop}
    >
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <filter id="net-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Laptop -> router cable/wireless link. */}
        <line
          x1={LAPTOP.x}
          y1={LAPTOP.y - 60}
          x2={ROUTER.x}
          y2={ROUTER.y - 40}
          stroke={COLORS.line}
          strokeWidth={3}
          strokeDasharray={`${laptopToRouterLen * linkProgress(linkDrawStart, laptopToRouterLen)} ${laptopToRouterLen}`}
          strokeLinecap="round"
          opacity={linkProgress(linkDrawStart, laptopToRouterLen) > 0 ? 1 : 0}
        />

        {/* Router -> internet provider link (gentle elbow). */}
        {(() => {
          const p = linkProgress(providerDrawStart, routerToIspLen);
          const midX = ROUTER.x + (ISP.x - ROUTER.x) * 0.5 + 120;
          const midY = ROUTER.y + (ISP.y - ROUTER.y) * 0.5;
          const d = `M ${ROUTER.x} ${ROUTER.y - 60} Q ${midX} ${midY} ${ISP.x} ${ISP.y + 80}`;
          return (
            <path
              d={d}
              fill="none"
              stroke={COLORS.line}
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray={`${routerToIspLen * p} ${routerToIspLen}`}
              opacity={p > 0 ? 1 : 0}
            />
          );
        })()}

        {/* Provider -> wider network links. */}
        {MESH_NODES.map((node, i) => {
          const p = meshLineProgress(i);
          const len = Math.hypot(node.x - ISP.x, node.y - ISP.y);
          return (
            <line
              key={`mesh-link-${i}`}
              x1={ISP.x}
              y1={ISP.y - 70}
              x2={node.x}
              y2={node.y + 30}
              stroke={COLORS.line}
              strokeWidth={2.5}
              strokeDasharray={`${len * p} ${len}`}
              opacity={p > 0 ? 0.85 : 0}
            />
          );
        })}

        {/* Wi-Fi waves between the laptop and the router. */}
        <g
          transform={`translate(${ROUTER.x} ${ROUTER.y - 40}) rotate(${wifiAngle})`}
          opacity={wifiOpacity}
        >
          {WIFI_ARCS.map((radius, i) => {
            const cycle = (((frame - wifiStart) / 26 + i * 0.33) % 1 + 1) % 1;
            const waveOpacity = Math.sin(cycle * Math.PI);
            return (
              <path
                key={`wifi-${i}`}
                d={wifiArcPath(radius)}
                fill="none"
                stroke={COLORS.cyan}
                strokeWidth={4}
                strokeLinecap="round"
                opacity={0.75 * waveOpacity}
                filter="url(#net-glow)"
              />
            );
          })}
        </g>

        {/* The wider network: mesh nodes bloom around the provider. */}
        {MESH_NODES.map((node, i) => {
          const scale = meshNodeScale(i);
          if (scale <= 0.01) return null;
          return (
            <g
              key={`mesh-node-${i}`}
              transform={`translate(${node.x} ${node.y}) scale(${scale})`}
            >
              <circle
                r={30}
                fill="#0a1c3a"
                stroke={i % 2 === 0 ? COLORS.cyan : COLORS.blue}
                strokeWidth={3}
                filter="url(#net-glow)"
              />
              <circle r={12} fill={COLORS.cyan} opacity={0.85} />
            </g>
          );
        })}
        <text x={MESH_CENTER.x} y={MESH_CENTER.y + 6} {...labelStyle} opacity={0.7}>
          The Internet
        </text>

        {/* Internet provider node. */}
        {ispScale > 0.01 && (
          <g transform={`translate(${ISP.x} ${ISP.y}) scale(${ispScale})`}>
            <circle
              r={78}
              fill="#0a1c3a"
              stroke={COLORS.blue}
              strokeWidth={4}
              filter="url(#net-glow)"
            />
            <circle r={52} fill="none" stroke={COLORS.cyan} strokeWidth={2} opacity={0.5} />
            <text y={14} {...labelStyle}>
              ISP
            </text>
          </g>
        )}
        <text x={ISP.x} y={ISP.y + 150} {...labelStyle}>
          Internet Provider
        </text>

        {/* Home router with antennae and blinking LEDs. */}
        {routerScale > 0.01 && (
          <g transform={`translate(${ROUTER.x} ${ROUTER.y}) scale(${routerScale})`}>
            <line x1={-70} y1={-30} x2={-98} y2={-98} stroke={COLORS.cyan} strokeWidth={5} />
            <line x1={70} y1={-30} x2={98} y2={-98} stroke={COLORS.cyan} strokeWidth={5} />
            <circle cx={-98} cy={-98} r={9} fill={COLORS.cyan} filter="url(#net-glow)" />
            <circle cx={98} cy={-98} r={9} fill={COLORS.cyan} filter="url(#net-glow)" />
            <rect
              x={-115}
              y={-38}
              width={230}
              height={80}
              rx={18}
              fill="#0a1c3a"
              stroke={COLORS.blue}
              strokeWidth={4}
              filter="url(#net-glow)"
            />
            {[-42, 0, 42].map((x, i) => (
              <circle
                key={`led-${i}`}
                cx={x}
                cy={2}
                r={6}
                fill={COLORS.cyan}
                opacity={0.4 + 0.6 * Math.abs(Math.sin(frame / 9 + i))}
              />
            ))}
          </g>
        )}
        <text x={ROUTER.x} y={ROUTER.y + 120} {...labelStyle}>
          Wi-Fi Router
        </text>

        {/* Laptop. */}
        {laptopScale > 0.01 && (
          <g transform={`translate(${LAPTOP.x} ${LAPTOP.y}) scale(${laptopScale})`}>
            <rect
              x={-100}
              y={-150}
              width={200}
              height={132}
              rx={12}
              fill="#0a1c3a"
              stroke={COLORS.cyan}
              strokeWidth={4}
              filter="url(#net-glow)"
            />
            <rect
              x={-78}
              y={-132}
              width={156}
              height={96}
              rx={6}
              fill="#061428"
              stroke={COLORS.ring}
              strokeWidth={2}
            />
            <path
              d="M -128 -18 L 128 -18 L 104 26 L -104 26 Z"
              fill="#123a6d"
              stroke={COLORS.blue}
              strokeWidth={4}
            />
          </g>
        )}
        <text x={LAPTOP.x} y={LAPTOP.y + 90} {...labelStyle}>
          Your Device
        </text>

        {/* Packets streaming along the route once data leaves the device. */}
        {packetsOpacity > 0 &&
          [0, 1, 2, 3].map((i) => {
            const t = packetT(i);
            const point = routePoint(t);
            const edgeFade = Math.sin(t * Math.PI);
            return (
              <rect
                key={`packet-${i}`}
                x={point.x - 13}
                y={point.y - 13 - 60}
                width={26}
                height={26}
                rx={5}
                fill="#0a1c3a"
                stroke={COLORS.cyan}
                strokeWidth={3}
                opacity={packetsOpacity * edgeFade}
                filter="url(#net-glow)"
              />
            );
          })}
      </svg>
    </SceneShell>
  );
};
