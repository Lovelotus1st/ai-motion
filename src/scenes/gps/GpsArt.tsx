import React from "react";
import { COLORS, FONT_STACK } from "../../theme";

/**
 * GPS-specific artwork shared by the three topic scenes: a recognizable
 * satellite (bus + solar panels + dish antenna), a smartphone receiver, a
 * stylized Earth, and the common SVG text style. Every piece is plain SVG
 * so scenes can scale, rotate and glow-filter them freely.
 */

/** Large, readable labels for educational diagrams. */
export const gpsText = {
  fontFamily: FONT_STACK,
  fontWeight: 600,
  fill: COLORS.white,
  textAnchor: "middle" as const,
};

/**
 * A recognizable satellite illustration: central bus, two solar-panel
 * wings with cell gridlines, an antenna mast with a blinking beacon and a
 * dish antenna that faces downward (toward Earth and the receiver).
 */
export const SatelliteArt: React.FC<{ frame: number }> = ({ frame }) => (
  <g>
    {/* Solar panel wings. */}
    <rect x={-158} y={-30} width={104} height={60} rx={8} fill="#0d2a5c" stroke={COLORS.blue} strokeWidth={5} />
    <rect x={54} y={-30} width={104} height={60} rx={8} fill="#0d2a5c" stroke={COLORS.blue} strokeWidth={5} />
    {[-124, -92].map((x) => (
      <line key={`pl-${x}`} x1={x} y1={-30} x2={x} y2={30} stroke={COLORS.blue} strokeWidth={3} opacity={0.7} />
    ))}
    {[86, 118].map((x) => (
      <line key={`pr-${x}`} x1={x} y1={-30} x2={x} y2={30} stroke={COLORS.blue} strokeWidth={3} opacity={0.7} />
    ))}
    <line x1={-158} y1={0} x2={-54} y2={0} stroke={COLORS.blue} strokeWidth={3} opacity={0.7} />
    <line x1={54} y1={0} x2={158} y2={0} stroke={COLORS.blue} strokeWidth={3} opacity={0.7} />

    {/* Bus with instruments. */}
    <rect x={-52} y={-44} width={104} height={88} rx={14} fill="#0a1c3a" stroke={COLORS.cyan} strokeWidth={5} />
    <rect x={-30} y={-22} width={60} height={44} rx={8} fill="#061428" stroke={COLORS.ring} strokeWidth={3} />
    {[-12, 0, 12].map((x) => (
      <circle key={`led-${x}`} cx={x} cy={0} r={5} fill={COLORS.cyan} opacity={0.4 + 0.6 * Math.abs(Math.sin(frame / 9 + x))} />
    ))}

    {/* Antenna mast with blinking beacon. */}
    <line x1={38} y1={-44} x2={66} y2={-92} stroke={COLORS.cyan} strokeWidth={5} strokeLinecap="round" />
    <circle cx={66} cy={-96} r={9} fill={COLORS.cyan} opacity={0.45 + 0.55 * Math.abs(Math.sin(frame / 7))} />

    {/* Dish antenna aiming down toward the ground. */}
    <line x1={0} y1={44} x2={0} y2={66} stroke={COLORS.cyan} strokeWidth={5} />
    <ellipse cx={0} cy={82} rx={40} ry={16} fill="#123a6d" stroke={COLORS.cyan} strokeWidth={5} />
    <circle cx={0} cy={74} r={7} fill={COLORS.cyan} />
  </g>
);

/**
 * A smartphone receiver. When `receiving` is set, the screen shows a
 * glowing location dot with pulse rings and signal arcs rise from the
 * top edge, so the phone visibly listens to the satellites.
 */
export const PhoneArt: React.FC<{ frame: number; receiving?: boolean }> = ({
  frame,
  receiving = false,
}) => {
  const waveCycle = (((frame / 14) % 1) + 1) % 1;
  return (
    <g>
      {receiving &&
        [86, 130, 174].map((r, i) => (
          <path
            key={`wave-${r}`}
            d={`M ${-r} -196 A ${r} ${r} 0 0 1 ${r} -196`}
            fill="none"
            stroke={COLORS.cyan}
            strokeWidth={5}
            strokeLinecap="round"
            opacity={0.7 * Math.abs(Math.sin(waveCycle * Math.PI + i * 0.6))}
          />
        ))}
      <rect x={-94} y={-190} width={188} height={380} rx={30} fill="#061428" stroke={COLORS.cyan} strokeWidth={6} />
      <rect x={-72} y={-152} width={144} height={292} rx={12} fill="#0a1c3a" stroke={COLORS.ring} strokeWidth={3} />
      <rect x={-34} y={-174} width={68} height={9} rx={4} fill={COLORS.blue} opacity={0.85} />
      <rect x={-30} y={158} width={60} height={9} rx={4} fill={COLORS.cyan} opacity={0.85} />
      {receiving ? (
        <g>
          <circle cx={0} cy={-6} r={52 + waveCycle * 40} fill="none" stroke={COLORS.cyan} strokeWidth={4} opacity={0.6 * (1 - waveCycle)} />
          <circle cx={0} cy={-6} r={30} fill={COLORS.blue} opacity={0.35} />
          <circle cx={0} cy={-6} r={16} fill={COLORS.blue} stroke={COLORS.white} strokeWidth={4} />
        </g>
      ) : (
        <g>
          <line x1={-44} y1={-6} x2={44} y2={-6} stroke={COLORS.line} strokeWidth={3} opacity={0.6} />
          <line x1={0} y1={-50} x2={0} y2={38} stroke={COLORS.line} strokeWidth={3} opacity={0.6} />
        </g>
      )}
    </g>
  );
};

/**
 * Stylized Earth: deep-blue sphere, atmosphere ring, faint meridian and
 * latitude grid and clipped landmass blobs. Shapes are authored for
 * radius 300 and scaled to the requested radius.
 */
export const EarthArt: React.FC<{ r: number; clipId: string }> = ({ r, clipId }) => {
  const scale = r / 300;
  return (
    <g>
      <circle r={r * 1.1} fill="none" stroke={COLORS.cyan} strokeWidth={2} opacity={0.22} />
      <circle r={r} fill="#12336d" stroke={COLORS.cyan} strokeWidth={4} />
      <g clipPath={`url(#${clipId})`} transform={`scale(${scale})`}>
        <path
          d="M -150 -70 C -190 -10 -170 90 -95 108 C -45 118 -12 66 -34 14 C -56 -30 -108 -112 -150 -70 Z"
          fill="#2f7bff"
          opacity={0.5}
        />
        <path
          d="M 60 -170 C 140 -186 200 -120 178 -40 C 158 22 66 12 56 -48 C 50 -92 26 -152 60 -170 Z"
          fill="#2f7bff"
          opacity={0.5}
        />
        <path
          d="M -50 140 C 30 108 128 150 96 212 C 64 254 -44 244 -72 202 C -92 170 -80 152 -50 140 Z"
          fill="#2f7bff"
          opacity={0.5}
        />
      </g>
      {[0.34, 0.72].map((rx) => (
        <ellipse key={`m-${rx}`} rx={r * rx} ry={r} fill="none" stroke={COLORS.line} strokeWidth={2} opacity={0.35} />
      ))}
      {[-0.42, 0, 0.42].map((offset) => (
        <ellipse
          key={`la-${offset}`}
          cy={offset * r}
          rx={r * Math.sqrt(Math.max(1 - offset * offset, 0.2))}
          ry={r * 0.14}
          fill="none"
          stroke={COLORS.line}
          strokeWidth={2}
          opacity={0.3}
        />
      ))}
    </g>
  );
};
