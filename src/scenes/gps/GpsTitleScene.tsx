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
import { COLORS, HEIGHT, WIDTH } from "../../theme";
import { SceneShell } from "../SceneShell";
import { EarthArt, PhoneArt, SatelliteArt, gpsText } from "./GpsArt";

/**
 * GPS "title" visual: the topic as an animated title card above a
 * stylized Earth with recognizable satellites orbiting it on a tilted
 * orbit, each beaming radio signals down to a phone waiting at the
 * bottom edge. Matches the scene narration ("your phone", "a
 * constellation of satellites circling high above Earth", "beaming
 * radio signals down to the ground").
 */

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

// Earth sits in the lower-centre of the canvas; orbit radii are large
// enough that every satellite clears the Earth disk by a comfortable margin.
const EARTH = { cx: WIDTH / 2, cy: 1310, r: 220 };
const ORBIT = { rx: 500, ry: 160, tilt: -10 };
// Phone sits well below Earth's bottom edge so the label doesn't overlap
// the caption bar (caption bar occupies roughly y 1580–1740 on a 1920px canvas).
const PHONE = { x: WIDTH / 2, y: 1810, scale: 0.55 };
const SATELLITE_SCALE = 0.72;

/** Point on the tilted orbit ellipse for an angle in radians. */
const orbitPoint = (angle: number) => {
  const rawX = ORBIT.rx * Math.cos(angle);
  const rawY = ORBIT.ry * Math.sin(angle);
  const rad = (ORBIT.tilt * Math.PI) / 180;
  return {
    x: EARTH.cx + rawX * Math.cos(rad) - rawY * Math.sin(rad),
    y: EARTH.cy + rawX * Math.sin(rad) + rawY * Math.cos(rad),
  };
};

type GpsTitleSceneProps = GenericSceneProps & {
  illustrationOffsetY?: number;
};

export const GpsTitleScene: React.FC<GpsTitleSceneProps> = ({
  scene,
  topic,
  index,
  illustrationOffsetY = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const [titleStart, earthStart, orbitStart, satellitesStart, beamsStart] =
    phaseAnchors(scene, 5, fps);

  const titleLines = splitTopicLines(topic);

  const earthSpring = spring({
    frame: frame - (earthStart + 6),
    fps,
    config: { damping: 200, mass: 1.1 },
  });
  const earthOpacity = interpolate(frame, [earthStart + 6, earthStart + 22], [0, 1], clamp);

  const orbitProgress = interpolate(frame, [orbitStart, orbitStart + 46], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  });
  const orbitLength = 2 * Math.PI * Math.sqrt((ORBIT.rx ** 2 + ORBIT.ry ** 2) / 2);

  const satelliteAngles = [0, 1, 2, 3].map(
    (i) => (i * Math.PI) / 2 + Math.PI * 0.22 + frame / 260,
  );
  const satellitePoints = satelliteAngles.map(orbitPoint);

  const satelliteScale = (i: number) =>
    spring({
      frame: frame - (satellitesStart + i * 11),
      fps,
      config: { damping: 14, mass: 0.8 },
    });

  const beamsOpacity = interpolate(frame, [beamsStart, beamsStart + 18], [0, 1], clamp);

  const phoneScale = spring({
    frame: frame - (earthStart + 40),
    fps,
    config: { damping: 14, mass: 0.9 },
  });

  const titleAnimations = titleLines.map((_, i) => {
    const start = titleStart + 4 + i * 11;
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
          background: `radial-gradient(circle at ${EARTH.cx}px ${EARTH.cy}px, ${
            COLORS.backgroundGlow
          } 0%, ${COLORS.background} 52%, #020614 100%)`,
        }}
      />
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: Math.ceil(WIDTH / 130) }, (_, col) =>
          Array.from({ length: Math.ceil(HEIGHT / 130) }, (_, row) => (
            <circle
              key={`star-${col}-${row}`}
              cx={col * 130 + ((row * 53) % 97)}
              cy={row * 130 + ((col * 71) % 89)}
              r={2}
              fill={COLORS.white}
              opacity={0.18}
            />
          )),
        )}
      </svg>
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
          fontFamily: gpsText.fontFamily,
          color: COLORS.white,
        }}
      >
        <div
          style={{
            fontSize: 32,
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
        style={{
          position: "absolute",
          inset: 0,
          transform:
            illustrationOffsetY === 0
              ? undefined
              : `translateY(${illustrationOffsetY}px) scale(0.84)`,
          transformOrigin: `${WIDTH / 2}px ${HEIGHT / 2}px`,
        }}
      >
        <defs>
          <filter id="gps-title-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <clipPath id="gps-title-earth-clip">
            <circle cx={0} cy={0} r={300} />
          </clipPath>
        </defs>

        {/* Earth with its constellation orbit. */}
        <g opacity={earthOpacity}>
          <g
            transform={`translate(${EARTH.cx} ${EARTH.cy}) scale(${earthSpring})`}
            filter="url(#gps-title-glow)"
          >
            <EarthArt r={EARTH.r} clipId="gps-title-earth-clip" />
          </g>
          <ellipse
            cx={EARTH.cx}
            cy={EARTH.cy}
            rx={ORBIT.rx}
            ry={ORBIT.ry}
            fill="none"
            stroke={COLORS.cyan}
            strokeWidth={2.5}
            strokeDasharray={`${orbitLength * orbitProgress} ${orbitLength}`}
            opacity={0.4}
            transform={`rotate(${ORBIT.tilt} ${EARTH.cx} ${EARTH.cy})`}
          />
        </g>

        {/* Signal beams travel from every satellite down to the phone. */}
        {beamsOpacity > 0 &&
          satellitePoints.map((point, i) => (
            <line
              key={`beam-${i}`}
              x1={point.x}
              y1={point.y + 40 * SATELLITE_SCALE}
              x2={PHONE.x}
              y2={PHONE.y - 210 * PHONE.scale}
              stroke={COLORS.cyan}
              strokeWidth={3}
              strokeDasharray="4 34"
              strokeDashoffset={-frame * 2.4}
              strokeLinecap="round"
              opacity={beamsOpacity * 0.55}
            />
          ))}

        {/* Satellites circling high above Earth. */}
        {satellitePoints.map((point, i) => {
          const scale = satelliteScale(i);
          if (scale <= 0.01) return null;
          // Label goes above the satellite body so it never overlaps Earth.
          const labelY = point.y - 100 * SATELLITE_SCALE;
          return (
            <g key={`sat-${i}`}>
              <g
                transform={`translate(${point.x} ${point.y}) scale(${SATELLITE_SCALE * scale})`}
                filter="url(#gps-title-glow)"
              >
                <SatelliteArt frame={frame} />
              </g>
              <text y={labelY} x={point.x} {...gpsText} fontSize={36} opacity={0.85 * scale}>
                {`Satellite ${i + 1}`}
              </text>
            </g>
          );
        })}

        {/* The phone the signals are aimed at. */}
        {phoneScale > 0.01 && (
          <g>
            <g
              transform={`translate(${PHONE.x} ${PHONE.y}) scale(${PHONE.scale * phoneScale})`}
              filter="url(#gps-title-glow)"
            >
              <PhoneArt frame={frame} receiving={beamsOpacity > 0.5} />
            </g>
            {/* Label sits just above the phone top edge so it stays on-canvas. */}
            <text x={PHONE.x} y={PHONE.y - 220 * PHONE.scale - 20} {...gpsText} fontSize={44} opacity={0.9}>
              Your Phone
            </text>
          </g>
        )}
      </svg>
    </SceneShell>
  );
};
