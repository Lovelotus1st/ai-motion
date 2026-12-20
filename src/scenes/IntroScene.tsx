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
 * Scene 1 — "What Is the Internet?"
 * A glowing wireframe globe stands in for the worldwide network of
 * networks. The graticule draws itself in, device nodes pop onto the
 * surface and connection arcs light up between them while the narration
 * describes "millions of computers worldwide, all connected".
 */

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const GLOBE = { cx: WIDTH / 2, cy: 1100, r: 300 };

const TITLE_LINES = ["How the", "Internet Works"] as const;

/** Nodes scattered across the visible hemisphere of the globe. */
const GLOBE_NODES = [
  { x: 540, y: 830 },
  { x: 762, y: 920 },
  { x: 790, y: 1170 },
  { x: 665, y: 1330 },
  { x: 425, y: 1345 },
  { x: 312, y: 1165 },
  { x: 345, y: 930 },
] as const;

/** Arc endpoints as node indices, bulging away from the globe center. */
const ARCS = [
  [0, 2],
  [1, 4],
  [6, 3],
  [5, 1],
  [2, 5],
  [0, 4],
] as const;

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

const ARC_PATHS = ARCS.map(([i, j]) => arcPath(GLOBE_NODES[i], GLOBE_NODES[j]));

/** Frame at which the cue containing `needle` begins (scene-relative). */
const cueStart = (scene: TimelineScene, needle: string) => {
  const cue = scene.captions.find((caption) =>
    caption.text.toLowerCase().includes(needle),
  );
  return cue ? Math.round(cue.start * FPS) : 0;
};

export const IntroScene: React.FC<{ scene: TimelineScene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Phase anchors follow the narration cues, never fixed seconds.
  const globeAppear = cueStart(scene, "website") + 8;
  const gridDrawStart = cueStart(scene, "what is it") - 6;
  const nodesAppear = cueStart(scene, "network of networks") - 4;
  const arcsDrawStart = nodesAppear + 26;
  const connectedFlash = cueStart(scene, "all connected");

  const globeSpring = spring({
    frame: frame - globeAppear,
    fps,
    config: { damping: 200, mass: 1.1 },
  });
  const globeScale = interpolate(globeSpring, [0, 1], [0.5, 1]);
  const globeOpacity = interpolate(frame, [globeAppear, globeAppear + 16], [0, 1], clamp);
  const pulse = 1 + 0.02 * Math.sin(frame / 11);

  // Meridian + latitude lines draw in sequence.
  const meridians = [0.28, 0.62, 0.9];
  const latitudes = [-0.45, 0, 0.45];
  const gridProgress = (i: number) =>
    interpolate(
      frame,
      [gridDrawStart + i * 7, gridDrawStart + i * 7 + 30],
      [0, 1],
      { ...clamp, easing: Easing.out(Easing.cubic) },
    );

  const nodeScale = (i: number) =>
    spring({
      frame: frame - (nodesAppear + i * 9),
      fps,
      config: { damping: 14, mass: 0.8 },
    });

  const arcProgress = (i: number) =>
    interpolate(
      frame,
      [arcsDrawStart + i * 10, arcsDrawStart + i * 10 + 36],
      [0, 1],
      { ...clamp, easing: Easing.inOut(Easing.cubic) },
    );

  // Slow parade of light along the finished arcs.
  const flowOpacity = interpolate(frame, [arcsDrawStart + 60, arcsDrawStart + 90], [0, 0.6], clamp);

  // "All connected": an energy ring ripples outward over the globe.
  const flashAge = frame - connectedFlash;
  const flash = interpolate(flashAge, [0, 34], [1, 0], clamp);

  const drift = Math.sin(frame / 83) * 14;

  const titleAnimations = TITLE_LINES.map((_, i) => {
    const start = globeAppear + 4 + i * 11;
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
    <SceneShell
      scene={scene}
      chapter="01 · The Internet"
      backdrop={backdrop}
    >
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
          A network of networks
        </div>
        {TITLE_LINES.map((line, i) => (
          <div
            key={line}
            style={{
              fontSize: i === 1 ? 108 : 96,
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
          <filter id="intro-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="intro-halo" x="-120%" y="-120%" width="340%" height="340%">
            <feGaussianBlur stdDeviation="22" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="intro-core">
            <stop offset="0%" stopColor="#12336d" />
            <stop offset="70%" stopColor="#0a1c3a" />
            <stop offset="100%" stopColor="#061428" />
          </radialGradient>
        </defs>

        <g
          transform={`translate(${drift} 0) scale(1)`}
          opacity={globeOpacity}
        >
          <g
            transform={`translate(${GLOBE.cx} ${GLOBE.cy}) scale(${globeScale * pulse}) translate(${-GLOBE.cx} ${-GLOBE.cy})`}
          >
            {/* Halo rings around the whole globe. */}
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
            {/* Sphere body. */}
            <circle
              cx={GLOBE.cx}
              cy={GLOBE.cy}
              r={GLOBE.r}
              fill="url(#intro-core)"
              stroke={COLORS.cyan}
              strokeWidth={3}
              filter="url(#intro-glow)"
            />
            {/* Meridians. */}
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
            {/* Latitudes. */}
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

          {/* Connection arcs between surface nodes. */}
          {ARC_PATHS.map((d, i) => {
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
                    filter="url(#intro-glow)"
                  />
                )}
              </g>
            );
          })}

          {/* Surface nodes representing connected computers. */}
          {GLOBE_NODES.map((node, i) => {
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
                  filter="url(#intro-glow)"
                />
                <circle r={9} fill={COLORS.cyan} opacity={0.9} />
              </g>
            );
          })}

          {/* The "all connected" energy ripple. */}
          {flash > 0 && (
            <circle
              cx={GLOBE.cx}
              cy={GLOBE.cy}
              r={GLOBE.r * (1.02 + 0.5 * (1 - flash))}
              fill="none"
              stroke={COLORS.cyan}
              strokeWidth={6 * flash}
              opacity={0.8 * flash}
              filter="url(#intro-halo)"
            />
          )}
        </g>
      </svg>
    </SceneShell>
  );
};
