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
import { SatelliteArt, gpsText } from "./GpsArt";

/**
 * GPS "flow" visual, rebuilt around the narration: overlapping distance
 * circles first reveal the calculated position, then the phone drops
 * that spot onto a simple street map where a pin lands and the little
 * blue dot pulses, labeled "You Are Here". A step tracker on the left
 * highlights each pipeline stage (signals, travel times, distances,
 * position, blue dot) in sync with the narration cues.
 */

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

type Pt = { x: number; y: number };

/** Center of the distance-circle stage, kept clear of the tracker rows. */
const CIRCLES: Pt = { x: 740, y: 1010 };
const CIRCLE_RADII = [170, 215, 260];
const CIRCLE_OFFSETS: Pt[] = [
  { x: -90, y: -60 },
  { x: 110, y: -40 },
  { x: -10, y: 90 },
];
/** Where all three circles overlap. */
const POSITION: Pt = { x: 740, y: 975 };

/** Small satellites feeding the measurement stage. */
const MINI_SATS: Pt[] = [
  { x: 170, y: 960 },
  { x: 545, y: 880 },
  { x: 920, y: 940 },
];

const MAP = { cx: WIDTH / 2, cy: 1180, w: 860, h: 780 };
/** Where the pin and the blue dot land on the map. */
const MAP_SPOT: Pt = { x: WIDTH / 2 + 30, y: 1120 };

/** Tracker rows stay above the map card (map top edge lands at y 790). */
const TRACKER = { x: 110, startY: 330, rowStep: 104 };

const FALLBACK_STEPS = [
  "Signals Received",
  "Travel Times Measured",
  "Distances Computed",
  "Position Calculated",
  "Blue Dot on Map",
];

export const GpsMapScene: React.FC<GenericSceneProps> = ({ scene, index }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const [
    circlesStart,
    dotStart,
    mapStart,
    pinStart,
    labelStart,
    highlightStart,
  ] = phaseAnchors(scene, 6, fps);

  // Step labels come from the scene's visual hint when present.
  const steps = scene.visual?.nodes?.slice(0, 5) ?? FALLBACK_STEPS;
  while (steps.length < 5) steps.push(FALLBACK_STEPS[steps.length]);
  const stepAnchors = [circlesStart, dotStart, mapStart, pinStart, highlightStart];

  const circlesOpacity =
    interpolate(frame, [circlesStart, circlesStart + 16], [0, 1], clamp) *
    interpolate(frame, [mapStart + 10, mapStart + 46], [1, 0], clamp);

  const dotOpacity = interpolate(frame, [dotStart, dotStart + 12], [0, 1], clamp);

  const mapSpring = spring({
    frame: frame - mapStart,
    fps,
    config: { damping: 100, mass: 1 },
  });
  const mapOpacity = interpolate(frame, [mapStart, mapStart + 16], [0, 1], clamp);

  const pinDrop = spring({
    frame: frame - pinStart,
    fps,
    config: { damping: 12, mass: 0.9 },
  });
  const pinY = interpolate(pinDrop, [0, 1], [-420, 0]);

  const blueDotOpacity = interpolate(frame, [pinStart + 8, pinStart + 20], [0, 1], clamp);
  const pulseCycle = (((frame - labelStart) / 34) % 1 + 1) % 1;

  const labelOpacity = interpolate(frame, [labelStart, labelStart + 12], [0, 1], clamp);

  const mapLeft = MAP.cx - MAP.w / 2;
  const mapTop = MAP.cy - MAP.h / 2;

  const streetRows = [0, 1, 2, 3, 4, 5];
  const streetCols = [0, 1, 2, 3, 4, 5, 6];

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
              key={`map-dot-${col}-${row}`}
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
    <SceneShell scene={scene} chapter={chapterLabel(index, scene)} backdrop={backdrop}>
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <filter id="gps-map-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Satellites feeding the measurement stage, fading with it. */}
        {circlesOpacity > 0.01 &&
          MINI_SATS.map((sat, i) => (
            <g key={`mini-sat-${i}`} opacity={circlesOpacity}>
              <line
                x1={sat.x}
                y1={sat.y + 30}
                x2={CIRCLES.x + CIRCLE_OFFSETS[i].x}
                y2={CIRCLES.y + CIRCLE_OFFSETS[i].y - 60}
                stroke={COLORS.line}
                strokeWidth={2.5}
                strokeDasharray="6 26"
                strokeDashoffset={-frame * 1.6}
                opacity={0.8}
              />
              <g transform={`translate(${sat.x} ${sat.y}) scale(0.3)`} filter="url(#gps-map-glow)">
                <SatelliteArt frame={frame} />
              </g>
              <text x={sat.x} y={sat.y + 76} {...gpsText} fontSize={32} opacity={0.85}>
                {`Satellite ${i + 1}`}
              </text>
            </g>
          ))}

        {/* Overlapping distance circles and the position they share. */}
        {CIRCLE_RADII.map((r, i) => {
          const center = { x: CIRCLES.x + CIRCLE_OFFSETS[i].x, y: CIRCLES.y + CIRCLE_OFFSETS[i].y };
          const p = interpolate(frame, [circlesStart + i * 12, circlesStart + i * 12 + 34], [0, 1], {
            ...clamp,
            easing: Easing.out(Easing.cubic),
          });
          const circumference = 2 * Math.PI * r;
          return (
            <circle
              key={`circle-${i}`}
              cx={center.x}
              cy={center.y}
              r={r}
              fill="none"
              stroke={COLORS.cyan}
              strokeWidth={3}
              strokeDasharray={`${circumference * p} ${circumference}`}
              opacity={circlesOpacity * 0.55}
            />
          );
        })}
        {dotOpacity > 0 && circlesOpacity > 0.01 && (
          <g opacity={dotOpacity} filter="url(#gps-map-glow)">
            <circle cx={POSITION.x} cy={POSITION.y} r={56} fill={COLORS.blue} opacity={0.25} />
            <circle cx={POSITION.x} cy={POSITION.y} r={20} fill={COLORS.blue} stroke={COLORS.white} strokeWidth={4} />
          </g>
        )}

        {/* Stage tracker synced to the narration cues, above the circles. */}
        {steps.map((step, i) => {
          const appear = interpolate(frame, [stepAnchors[i], stepAnchors[i] + 14], [0, 1], clamp);
          const active =
            i === steps.length - 1
              ? frame >= highlightStart
              : frame >= stepAnchors[i + 1];
          const y = TRACKER.startY + i * TRACKER.rowStep;
          return (
            <g key={`step-${i}`} opacity={appear}>
              <rect
                x={TRACKER.x - 26}
                y={y - 40}
                width={560}
                height={80}
                rx={16}
                fill="rgba(2, 6, 20, 0.78)"
                stroke={active ? COLORS.cyan : COLORS.ring}
                strokeWidth={active ? 4 : 2}
              />
              <circle
                cx={TRACKER.x + 34}
                cy={y}
                r={22}
                fill={active ? COLORS.cyan : "#0a1c3a"}
                stroke={active ? COLORS.white : COLORS.blue}
                strokeWidth={3}
              />
              <text
                x={TRACKER.x + 84}
                y={y + 15}
                fontFamily={gpsText.fontFamily}
                fontSize={38}
                fontWeight={600}
                fill={active ? COLORS.white : "rgba(234, 246, 255, 0.65)"}
              >
                {step}
              </text>
            </g>
          );
        })}

        {/* The simple map the calculated spot is dropped onto. */}
        {mapSpring > 0.01 && (
          <g opacity={mapOpacity * mapSpring}>
            <rect
              x={mapLeft}
              y={mapTop}
              width={MAP.w}
              height={MAP.h}
              rx={26}
              fill="#0a1c3a"
              stroke={COLORS.cyan}
              strokeWidth={5}
              filter="url(#gps-map-glow)"
            />
            {/* Streets. */}
            {streetRows.map((row) => (
              <line
                key={`street-h-${row}`}
                x1={mapLeft + 30}
                y1={mapTop + 70 + row * 128}
                x2={mapLeft + MAP.w - 30}
                y2={mapTop + 70 + row * 128}
                stroke={COLORS.ring}
                strokeWidth={8}
                opacity={0.8}
                strokeLinecap="round"
              />
            ))}
            {streetCols.map((col) => (
              <line
                key={`street-v-${col}`}
                x1={mapLeft + 80 + col * 116}
                y1={mapTop + 40}
                x2={mapLeft + 80 + col * 116}
                y2={mapTop + MAP.h - 40}
                stroke={COLORS.ring}
                strokeWidth={8}
                opacity={0.8}
                strokeLinecap="round"
              />
            ))}
            {/* A park and a river so the map reads as a map. */}
            <rect
              x={mapLeft + 96}
              y={mapTop + 400}
              width={220}
              height={180}
              rx={18}
              fill={COLORS.blue}
              opacity={0.35}
            />
            <path
              d={`M ${mapLeft + MAP.w - 60} ${mapTop + 120} C ${mapLeft + MAP.w - 220} ${mapTop + 260}, ${
                mapLeft + 240
              } ${mapTop + 520}, ${mapLeft + 60} ${mapTop + MAP.h - 80}`}
              fill="none"
              stroke={COLORS.blue}
              strokeWidth={30}
              opacity={0.4}
              strokeLinecap="round"
            />

            {/* Pin dropping onto the calculated spot. */}
            {pinDrop > 0.01 && (
              <g transform={`translate(${MAP_SPOT.x} ${MAP_SPOT.y + pinY})`} filter="url(#gps-map-glow)">
                <path
                  d="M 0 46 C -30 12 -48 -10 -48 -34 A 48 48 0 1 1 48 -34 C 48 -10 30 12 0 46 Z"
                  fill={COLORS.cyan}
                  stroke={COLORS.white}
                  strokeWidth={4}
                />
                <circle cx={0} cy={-34} r={16} fill="#061428" />
              </g>
            )}

            {/* The little blue dot showing exactly where you are. */}
            {blueDotOpacity > 0 && (
              <g opacity={blueDotOpacity} filter="url(#gps-map-glow)">
                <circle
                  cx={MAP_SPOT.x}
                  cy={MAP_SPOT.y + 60}
                  r={40 + pulseCycle * 130}
                  fill="none"
                  stroke={COLORS.cyan}
                  strokeWidth={6 * (1 - pulseCycle)}
                  opacity={0.8 * (1 - pulseCycle)}
                />
                <circle
                  cx={MAP_SPOT.x}
                  cy={MAP_SPOT.y + 60}
                  r={22}
                  fill={COLORS.blue}
                  stroke={COLORS.white}
                  strokeWidth={5}
                />
              </g>
            )}

            {/* Map label appears with the closing narration beat. */}
            {labelOpacity > 0 && (
              <text x={MAP.cx} y={mapTop + MAP.h - 40} {...gpsText} fontSize={48} opacity={labelOpacity}>
                You Are Here
              </text>
            )}
          </g>
        )}
      </svg>
    </SceneShell>
  );
};
