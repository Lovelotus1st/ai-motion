import React from "react";
import { Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, HEIGHT, LAYOUT, TIMING, WIDTH } from "../theme";

export const NODE_COUNT = 6;
const ORBIT_SQUASH = 0.9; // Slightly elliptical layout suits a vertical frame.

type Pt = { x: number; y: number };

/** Satellite node positions relative to the network center. */
const nodePositions: Pt[] = new Array(NODE_COUNT).fill(0).map((_, i) => {
  const angle = (i / NODE_COUNT) * Math.PI * 2 - Math.PI / 2;
  return {
    x: Math.cos(angle) * LAYOUT.nodeOrbit,
    y: Math.sin(angle) * LAYOUT.nodeOrbit * ORBIT_SQUASH,
  };
});

const lineLength = (p: Pt) => Math.hypot(p.x, p.y);

/**
 * The glowing network: central hub, satellite nodes, connection lines,
 * traveling light particles and the gentle drift/pulse of the whole cluster.
 */
export const Network: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // ---- Phase 1: central hub appears (0-3s), then keeps breathing. ----
  const hubSpring = spring({
    frame: frame - TIMING.centralAppear,
    fps,
    config: { damping: 200, mass: 1.2 },
  });
  const hubScale = interpolate(hubSpring, [0, 1], [0.4, 1]);
  const hubOpacity = interpolate(
    frame,
    [TIMING.centralAppear, TIMING.centralAppear + 15],
    [0, 1],
  );
  const pulse = 1 + 0.03 * Math.sin(frame / 9);
  const hubR = LAYOUT.centralRadius * hubScale * pulse;

  // ---- Phase 2: satellites pop in one by one, lines draw outward. ----
  const nodeScale = (i: number) => {
    const s = spring({
      frame: frame - (TIMING.satellitesAppear + i * TIMING.satelliteStagger),
      fps,
      config: { damping: 14, mass: 0.8 },
    });
    return interpolate(s, [0, 1], [0, 1]);
  };
  const lineProgress = (i: number) =>
    interpolate(
      frame,
      [
        TIMING.lineDrawStart + i * TIMING.satelliteStagger,
        TIMING.lineDrawStart +
          i * TIMING.satelliteStagger +
          TIMING.lineDrawDuration,
      ],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) },
    );

  // Faint ring that ties the satellites together.
  const ringPath = `${nodePositions
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ")} Z`;
  const ringLength = nodePositions.reduce(
    (total, p, i) => {
      const next = nodePositions[(i + 1) % nodePositions.length];
      return total + Math.hypot(next.x - p.x, next.y - p.y);
    },
    0,
  );
  const ringProgress = interpolate(
    frame,
    [TIMING.ringDrawStart, TIMING.ringDrawStart + TIMING.ringDrawDuration],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) },
  );

  // ---- Phase 3: particles travel along the connections. ----
  const particlesOpacity = interpolate(
    frame,
    [TIMING.particlesStart, TIMING.particlesStart + TIMING.particlesFadeIn],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const particleT = (i: number, k: number) => {
    const speed = 0.0075 + random(`speed-${i}-${k}`) * 0.004;
    const offset = random(`offset-${i}-${k}`);
    const t = (frame * speed + offset) % 1;
    return i % 2 === 0 ? t : 1 - t; // alternate travel direction per line
  };

  // ---- Phase 3: gentle organic drift of the whole network. ----
  const driftAmp = interpolate(
    frame,
    [TIMING.driftStart, TIMING.driftStart + TIMING.driftFadeIn],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const driftX = Math.sin(frame / 57) * 9 * driftAmp;
  const driftY = Math.cos(frame / 71) * 7 * driftAmp;

  // ---- Phase 4: network recedes and glides upward behind the title. ----
  const recede = interpolate(
    frame,
    [TIMING.networkRecedeStart, TIMING.networkRecedeStart + TIMING.networkRecedeDuration],
    [1, 0.82],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) },
  );
  const rise = interpolate(
    frame,
    [TIMING.networkRecedeStart, TIMING.networkRecedeStart + TIMING.networkRecedeDuration],
    [0, -110],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) },
  );

  const cx = LAYOUT.networkCenterX + driftX;
  const cy = LAYOUT.networkCenterY + driftY + rise;

  const glowId = "node-glow";
  const hubGlowId = "hub-glow";

  return (
    <svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      style={{ position: "absolute", inset: 0 }}
    >
      <defs>
        <filter id={glowId} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="10" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={hubGlowId} x="-120%" y="-120%" width="340%" height="340%">
          <feGaussianBlur stdDeviation="26" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="hub-core">
          <stop offset="0%" stopColor={COLORS.white} />
          <stop offset="55%" stopColor={COLORS.cyan} />
          <stop offset="100%" stopColor={COLORS.blue} />
        </radialGradient>
      </defs>

      <g transform={`translate(${cx} ${cy}) scale(${recede})`}>
        {/* Connection lines, drawn from the hub outward. */}
        {nodePositions.map((p, i) => {
          const progress = lineProgress(i);
          const len = lineLength(p);
          const dash = Math.max(len * progress, 0.01);
          return (
            <g key={`line-${i}`}>
              <line
                x1={0}
                y1={0}
                x2={p.x}
                y2={p.y}
                stroke={COLORS.line}
                strokeWidth={3}
                strokeLinecap="round"
                strokeDasharray={`${dash} ${len}`}
                filter={`url(#${glowId})`}
                opacity={progress > 0 ? 1 : 0}
              />
              {/* Energy pulses flowing along each connection (phase 3+). */}
              <line
                x1={0}
                y1={0}
                x2={p.x}
                y2={p.y}
                stroke={COLORS.cyan}
                strokeWidth={5}
                strokeLinecap="round"
                strokeDasharray="5 26"
                strokeDashoffset={-frame * 1.6}
                opacity={0.5 * particlesOpacity}
              />
            </g>
          );
        })}

        {/* Ring connecting the satellites. */}
        <path
          d={ringPath}
          fill="none"
          stroke={COLORS.ring}
          strokeWidth={2}
          strokeDasharray={`${ringLength * ringProgress} ${ringLength}`}
          strokeLinejoin="round"
        />

        {/* Satellite nodes. */}
        {nodePositions.map((p, i) => {
          const scale = nodeScale(i);
          if (scale <= 0.01) return null;
          return (
            <g key={`node-${i}`} transform={`translate(${p.x} ${p.y}) scale(${scale})`}>
              <circle
                r={LAYOUT.satelliteRadius}
                fill="#0a1c3a"
                stroke={i % 2 === 0 ? COLORS.cyan : COLORS.blue}
                strokeWidth={3}
                filter={`url(#${glowId})`}
              />
              <circle r={LAYOUT.satelliteRadius * 0.42} fill={COLORS.cyan} opacity={0.9} />
            </g>
          );
        })}

        {/* Traveling light particles (phase 3+). */}
        {particlesOpacity > 0 &&
          nodePositions.map((p, i) =>
            [0, 1].map((k) => {
              const t = particleT(i, k);
              const edgeFade = Math.sin(t * Math.PI); // fade near the endpoints
              const wiggle = Math.sin(frame / 11 + i + k) * 3;
              return (
                <circle
                  key={`particle-${i}-${k}`}
                  cx={p.x * t + wiggle}
                  cy={p.y * t + wiggle}
                  r={7}
                  fill={COLORS.white}
                  filter={`url(#${glowId})`}
                  opacity={particlesOpacity * edgeFade}
                />
              );
            }),
          )}

        {/* Central hub with halo rings. */}
        <g opacity={hubOpacity}>
          <circle r={hubR * 1.9} fill="none" stroke={COLORS.blue} strokeWidth={1.5} opacity={0.35} />
          <circle r={hubR * 1.45} fill="none" stroke={COLORS.cyan} strokeWidth={1.5} opacity={0.25} />
          <circle r={hubR} fill="url(#hub-core)" filter={`url(#${hubGlowId})`} />
          <circle r={hubR * 0.55} fill={COLORS.white} opacity={0.85} />
        </g>
      </g>
    </svg>
  );
};
