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
import { COLORS, HEIGHT, WIDTH } from "../../theme";
import { SceneShell } from "../SceneShell";
import { PhoneArt, SatelliteArt, gpsText } from "./GpsArt";

/**
 * GPS "network" visual: four recognizable satellites spaced across the
 * top, each joined to a smartphone receiver by a signal line with
 * traveling signal dots. As the narration explains travel time and the
 * speed of light, a formula card appears; as it explains intersecting
 * signals, each satellite grows a distance ring sized to reach the
 * phone, and the overlap locks a glowing blue dot onto the phone.
 */

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

type Pt = { x: number; y: number };

const SATELLITES: Pt[] = [
  { x: 150, y: 560 },
  { x: 390, y: 380 },
  { x: 690, y: 380 },
  { x: 930, y: 560 },
];
const SATELLITE_SCALE = 0.72;
const PHONE = { x: WIDTH / 2, y: 1300, scale: 0.8 };
const FORMULA = { cx: WIDTH / 2, y: 950 };
/** Where the calculated position dot lands: the phone's screen. */
const POSITION: Pt = { x: PHONE.x, y: PHONE.y - 10 };

const distance = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);

export const GpsReceiverScene: React.FC<GenericSceneProps> = ({ scene, index }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const [
    satellitesStart,
    linksStart,
    dotsStart,
    formulaStart,
    ringsStart,
    lockStart,
  ] = phaseAnchors(scene, 6, fps);

  const satelliteLabels = scene.visual?.nodes?.filter((node) => /satellite/i.test(node)) ?? [];
  const phoneLabel =
    scene.visual?.nodes?.find((node) => /phone/i.test(node)) ?? "Your Phone";

  const satelliteScale = (i: number) =>
    spring({
      frame: frame - (satellitesStart + i * 9),
      fps,
      config: { damping: 14, mass: 0.8 },
    });

  const linkLength = (i: number) =>
    distance(SATELLITES[i], { x: PHONE.x, y: PHONE.y - 210 * PHONE.scale });

  const linkProgress = (i: number) =>
    interpolate(frame, [linksStart + i * 12, linksStart + i * 12 + 44], [0, 1], {
      ...clamp,
      easing: Easing.out(Easing.cubic),
    });

  // Signal dots descend each line on staggered loops once the narration
  // talks about timing how long a signal takes to arrive.
  const dotT = (i: number) => {
    const start = dotsStart + i * 7;
    if (frame < start) return 0;
    const elapsed = frame - start;
    // One full descent per loop, eased in and out so dots read as pulses.
    const cycle = (elapsed / 96) % 1;
    return interpolate(cycle, [0, 1], [0, 1], {
      easing: Easing.inOut(Easing.cubic),
    });
  };

  const formulaSpring = spring({
    frame: frame - formulaStart,
    fps,
    config: { damping: 100, mass: 1 },
  });
  const formulaFade = interpolate(frame, [ringsStart, ringsStart + 20], [1, 0], clamp);

  const ringProgress = (i: number) =>
    interpolate(frame, [ringsStart + i * 14, ringsStart + i * 14 + 40], [0, 1], {
      ...clamp,
      easing: Easing.out(Easing.cubic),
    });

  const phoneScale = spring({
    frame: frame - (satellitesStart + 6),
    fps,
    config: { damping: 14, mass: 0.9 },
  });

  const lockOpacity = interpolate(frame, [lockStart, lockStart + 14], [0, 1], clamp);
  const lockCycle = (((frame - lockStart) / 30) % 1 + 1) % 1;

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
            opacity={0.3}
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
            opacity={0.3}
          />
        ))}
      </svg>
    </div>
  );

  return (
    <SceneShell scene={scene} chapter={chapterLabel(index, scene)} backdrop={backdrop}>
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <filter id="gps-receiver-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Distance rings grow around each satellite until they all pass
            through the phone, so the overlap visibly pins the position. */}
        {SATELLITES.map((sat, i) => {
          const p = ringProgress(i);
          if (p <= 0) return null;
          const r = distance(sat, POSITION) + i * 6;
          const circumference = 2 * Math.PI * r;
          return (
            <circle
              key={`ring-${i}`}
              cx={sat.x}
              cy={sat.y}
              r={r}
              fill="none"
              stroke={COLORS.cyan}
              strokeWidth={3}
              strokeDasharray={`${circumference * p} ${circumference}`}
              opacity={0.2}
            />
          );
        })}

        {/* Signal lines from each satellite's dish down to the phone. */}
        {SATELLITES.map((sat, i) => {
          const p = linkProgress(i);
          const len = linkLength(i);
          return (
            <line
              key={`link-${i}`}
              x1={sat.x}
              y1={sat.y + 60 * SATELLITE_SCALE}
              x2={PHONE.x}
              y2={PHONE.y - 210 * PHONE.scale}
              stroke={COLORS.line}
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray={`${len * p} ${len}`}
              opacity={p > 0 ? 0.9 : 0}
            />
          );
        })}

        {/* Traveling signal dots timed by the narration. */}
        {SATELLITES.map((sat, i) => {
          const t = dotT(i);
          if (t <= 0 || t >= 1) return null;
          const edgeFade = Math.sin(t * Math.PI);
          const x = sat.x + (PHONE.x - sat.x) * t;
          const y = sat.y + 60 * SATELLITE_SCALE + (PHONE.y - 210 * PHONE.scale - sat.y - 60 * SATELLITE_SCALE) * t;
          return (
            <circle
              key={`dot-${i}`}
              cx={x}
              cy={y}
              r={11}
              fill={COLORS.cyan}
              opacity={edgeFade}
              filter="url(#gps-receiver-glow)"
            />
          );
        })}

        {/* Satellites, labeled only as satellites. */}
        {SATELLITES.map((sat, i) => {
          const scale = satelliteScale(i);
          if (scale <= 0.01) return null;
          return (
            <g key={`sat-${i}`}>
              <g
                transform={`translate(${sat.x} ${sat.y}) scale(${SATELLITE_SCALE * scale})`}
                filter="url(#gps-receiver-glow)"
              >
                <SatelliteArt frame={frame} />
              </g>
              <text x={sat.x} y={sat.y + 130} {...gpsText} fontSize={42} opacity={0.95 * scale}>
                {satelliteLabels[i] ?? `Satellite ${i + 1}`}
              </text>
            </g>
          );
        })}

        {/* Formula card: travel time x speed of light = distance. */}
        {formulaSpring > 0.01 && formulaFade > 0.01 && (
          <g
            transform={`translate(${FORMULA.cx} ${FORMULA.y}) scale(${formulaSpring})`}
            opacity={formulaFade}
          >
            <rect
              x={-380}
              y={-52}
              width={760}
              height={104}
              rx={18}
              fill="rgba(2, 6, 20, 0.75)"
              stroke={COLORS.blue}
              strokeWidth={4}
              filter="url(#gps-receiver-glow)"
            />
            <text y={16} {...gpsText} fontSize={44} fill={COLORS.cyan}>
              travel time × speed of light = distance
            </text>
          </g>
        )}

        {/* The phone receiver every signal aims at. */}
        {phoneScale > 0.01 && (
          <g>
            <g
              transform={`translate(${PHONE.x} ${PHONE.y}) scale(${PHONE.scale * phoneScale})`}
              filter="url(#gps-receiver-glow)"
            >
              <PhoneArt frame={frame} receiving={lockOpacity > 0.5} />
            </g>
            {/* Label above the phone top edge so it doesn't overlap the caption bar. */}
            <text x={PHONE.x} y={PHONE.y - 215 * PHONE.scale - 24} {...gpsText} fontSize={54}>
              {phoneLabel}
            </text>
          </g>
        )}

        {/* The calculated position locking onto the phone. */}
        {lockOpacity > 0 && (
          <g opacity={lockOpacity} filter="url(#gps-receiver-glow)">
            <circle
              cx={POSITION.x}
              cy={POSITION.y}
              r={40 + lockCycle * 150}
              fill="none"
              stroke={COLORS.cyan}
              strokeWidth={5 * (1 - lockCycle)}
              opacity={0.8 * (1 - lockCycle)}
            />
            <circle cx={POSITION.x} cy={POSITION.y} r={22} fill={COLORS.blue} stroke={COLORS.white} strokeWidth={4} />
          </g>
        )}
      </svg>
    </SceneShell>
  );
};
