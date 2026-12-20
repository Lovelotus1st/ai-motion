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
 * Generic "network" visual: a chain of labeled nodes (device -> relay ->
 * hub) that link up one by one, opening into a ring of unlabeled mesh
 * peers, with packet squares streaming along the chain once data starts
 * moving. Node labels come from the scene's visual hint; timing rides the
 * narration cues. Works for any label list of three or more entries.
 */

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const labelStyle = {
  fontFamily: FONT_STACK,
  fontSize: 30,
  fontWeight: 600,
  fill: COLORS.white,
  textAnchor: "middle" as const,
};

type Pt = { x: number; y: number };

const chainPoint = (index: number): Pt => {
  if (index === 0) return { x: 250, y: 1300 };
  if (index === 1) return { x: 795, y: 1180 };
  return { x: 540, y: 820 };
};

const MESH_CENTER = { x: 540, y: 470 };
const MESH_RADIUS = 260;

const meshPoint = (index: number, count: number): Pt => {
  const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
  return {
    x: MESH_CENTER.x + Math.cos(angle) * MESH_RADIUS,
    y: MESH_CENTER.y + Math.sin(angle) * MESH_RADIUS,
  };
};

export const NetworkScene: React.FC<GenericSceneProps> = ({ scene, index }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Visual hints drive both the labels and how much mesh to draw.
  const hints = scene.visual?.nodes ?? [];
  const labels = [...hints];
  while (labels.length < 3) labels.push(scene.title);
  const meshCount = Math.max(hints.length - 3, 0) * 2;
  const meshCaption = hints.length > 3 ? hints[hints.length - 1] : null;

  const chain = labels.slice(0, 3);
  const chainPts = chain.map((_, i) => chainPoint(i));
  const hub = chainPts[2];
  const meshPts = Array.from({ length: meshCount }, (_, i) => meshPoint(i, meshCount));

  const [
    sourceAppear,
    wavesStart,
    linkStart,
    hubAppear,
    meshStart,
    packetsStart,
  ] = phaseAnchors(scene, 6, fps);

  const pop = (start: number) =>
    spring({ frame: frame - start, fps, config: { damping: 14, mass: 0.8 } });

  const sourceScale = pop(sourceAppear + 6);
  const relayScale = pop(linkStart + 16);
  const hubScale = pop(hubAppear + 4);
  const meshNodeScale = (i: number) => pop(meshStart + i * 7);

  const linkLength = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);
  const linkProgress = (start: number, len: number) =>
    interpolate(frame, [start, start + Math.max(len / 9, 20)], [0, 1], {
      ...clamp,
      easing: Easing.out(Easing.cubic),
    });

  const sourceToRelayLen = linkLength(chainPts[0], chainPts[1]);
  const relayToHubLen = linkLength(chainPts[1], chainPts[2]) * 1.12;

  const meshLineProgress = (i: number) =>
    interpolate(frame, [meshStart + i * 6, meshStart + i * 6 + 26], [0, 1], {
      ...clamp,
      easing: Easing.out(Easing.cubic),
    });

  const packetsOpacity = interpolate(
    frame,
    [packetsStart, packetsStart + 18],
    [0, 1],
    clamp,
  );

  // Packets travel source -> relay -> hub, looping until the scene ends.
  const packetPoint = (t: number): Pt => {
    const half = 0.5;
    if (t <= half) {
      const u = t / half;
      return {
        x: chainPts[0].x + (chainPts[1].x - chainPts[0].x) * u,
        y: chainPts[0].y + (chainPts[1].y - chainPts[0].y) * u,
      };
    }
    const u = (t - half) / half;
    return {
      x: chainPts[1].x + (hub.x - chainPts[1].x) * u,
      y: chainPts[1].y + (hub.y - chainPts[1].y) * u,
    };
  };
  const packetT = (i: number) =>
    (((frame - packetsStart) / 52 + i * 0.27) % 1 + 1) % 1;

  const wavesAngle =
    (Math.atan2(chainPts[0].y - chainPts[1].y, chainPts[0].x - chainPts[1].x) * 180) /
    Math.PI;
  const wavesOpacity = interpolate(frame, [wavesStart, wavesStart + 10], [0, 1], clamp);
  const waveRadii = [70, 112, 154];
  const wifiArcPath = (radius: number) => {
    const spread = 0.66;
    const x1 = Math.cos(-spread) * radius;
    const y1 = Math.sin(-spread) * radius;
    const x2 = Math.cos(spread) * radius;
    const y2 = Math.sin(spread) * radius;
    return `M ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2}`;
  };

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
          <filter id="generic-net-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Chain links, drawn in narration order. */}
        {chainPts.slice(0, -1).map((point, i) => {
          const next = chainPts[i + 1];
          const start = i === 0 ? linkStart : hubAppear - 6;
          const len = i === 0 ? sourceToRelayLen : relayToHubLen;
          const p = linkProgress(start, len);
          return (
            <line
              key={`chain-link-${i}`}
              x1={point.x}
              y1={point.y - 60}
              x2={next.x}
              y2={next.y - 40}
              stroke={COLORS.line}
              strokeWidth={3}
              strokeDasharray={`${len * p} ${len}`}
              strokeLinecap="round"
              opacity={p > 0 ? 1 : 0}
            />
          );
        })}

        {/* Hub opening into the wider mesh of peers. */}
        {meshPts.map((node, i) => {
          const p = meshLineProgress(i);
          const len = linkLength(hub, node);
          return (
            <line
              key={`mesh-link-${i}`}
              x1={hub.x}
              y1={hub.y - 70}
              x2={node.x}
              y2={node.y + 30}
              stroke={COLORS.line}
              strokeWidth={2.5}
              strokeDasharray={`${len * p} ${len}`}
              opacity={p > 0 ? 0.85 : 0}
            />
          );
        })}

        {/* Connection waves between the first two nodes. */}
        <g
          transform={`translate(${chainPts[1].x} ${chainPts[1].y - 40}) rotate(${wavesAngle})`}
          opacity={wavesOpacity}
        >
          {waveRadii.map((radius, i) => {
            const cycle = (((frame - wavesStart) / 26 + i * 0.33) % 1 + 1) % 1;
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
                filter="url(#generic-net-glow)"
              />
            );
          })}
        </g>

        {/* Mesh peers bloom around the hub. */}
        {meshPts.map((node, i) => {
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
                filter="url(#generic-net-glow)"
              />
              <circle r={12} fill={COLORS.cyan} opacity={0.85} />
            </g>
          );
        })}
        {meshCaption && (
          <text x={MESH_CENTER.x} y={MESH_CENTER.y + 6} {...labelStyle} opacity={0.7}>
            {meshCaption}
          </text>
        )}

        {/* Hub node. */}
        {hubScale > 0.01 && (
          <g transform={`translate(${hub.x} ${hub.y}) scale(${hubScale})`}>
            <circle
              r={78}
              fill="#0a1c3a"
              stroke={COLORS.blue}
              strokeWidth={4}
              filter="url(#generic-net-glow)"
            />
            <circle r={52} fill="none" stroke={COLORS.cyan} strokeWidth={2} opacity={0.5} />
          </g>
        )}
        <text x={hub.x} y={hub.y + 150} {...labelStyle}>
          {chain[2]}
        </text>

        {/* Relay node with antennae and blinking LEDs. */}
        {relayScale > 0.01 && (
          <g transform={`translate(${chainPts[1].x} ${chainPts[1].y}) scale(${relayScale})`}>
            <line x1={-70} y1={-30} x2={-98} y2={-98} stroke={COLORS.cyan} strokeWidth={5} />
            <line x1={70} y1={-30} x2={98} y2={-98} stroke={COLORS.cyan} strokeWidth={5} />
            <circle cx={-98} cy={-98} r={9} fill={COLORS.cyan} filter="url(#generic-net-glow)" />
            <circle cx={98} cy={-98} r={9} fill={COLORS.cyan} filter="url(#generic-net-glow)" />
            <rect
              x={-115}
              y={-38}
              width={230}
              height={80}
              rx={18}
              fill="#0a1c3a"
              stroke={COLORS.blue}
              strokeWidth={4}
              filter="url(#generic-net-glow)"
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
        <text x={chainPts[1].x} y={chainPts[1].y + 120} {...labelStyle}>
          {chain[1]}
        </text>

        {/* Source node rendered as a device card. */}
        {sourceScale > 0.01 && (
          <g transform={`translate(${chainPts[0].x} ${chainPts[0].y}) scale(${sourceScale})`}>
            <rect
              x={-100}
              y={-150}
              width={200}
              height={132}
              rx={12}
              fill="#0a1c3a"
              stroke={COLORS.cyan}
              strokeWidth={4}
              filter="url(#generic-net-glow)"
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
        <text x={chainPts[0].x} y={chainPts[0].y + 90} {...labelStyle}>
          {chain[0]}
        </text>

        {/* Packets streaming along the chain once data leaves the source. */}
        {packetsOpacity > 0 &&
          [0, 1, 2, 3].map((i) => {
            const t = packetT(i);
            const point = packetPoint(t);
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
                filter="url(#generic-net-glow)"
              />
            );
          })}
      </svg>
    </SceneShell>
  );
};
