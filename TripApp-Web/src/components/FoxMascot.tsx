export type FoxPose = "idle" | "sleeping";

type Props = {
  pose?: FoxPose;
  /** Rendered width in px; height follows the pose's aspect ratio. */
  size?: number;
  className?: string;
};

// Palette from tripplanner_fox_mascot_poses.svg, shared with the mobile app.
const FOX = {
  orange: "#F28A3C",
  orangeDark: "#B5521B",
  cream: "#FFEFD9",
  teal: "#2DD4BF",
  tealDark: "#1FA896",
  ink: "#16232A",
};

const VIEWBOX: Record<FoxPose, { box: string; w: number; h: number }> = {
  idle: { box: "44 44 140 204", w: 140, h: 204 },
  sleeping: { box: "30 112 140 136", w: 140, h: 136 },
};

function IdleFox() {
  return (
    <g>
      <ellipse cx="100" cy="238" rx="48" ry="6" fill="#000" opacity="0.18" />
      <path d="M122 200 C170 205 190 150 165 112 C158 150 140 170 118 178 Z" fill={FOX.orange} />
      <path d="M165 112 C174 130 178 150 172 168 C164 162 158 150 158 134 Z" fill={FOX.cream} />
      <path d="M70 200 Q70 150 100 140 Q130 150 130 200 Q130 232 100 234 Q70 232 70 200Z" fill={FOX.orange} />
      <ellipse cx="100" cy="202" rx="15" ry="26" fill={FOX.cream} />
      <ellipse cx="86" cy="233" rx="11" ry="6" fill={FOX.orangeDark} />
      <ellipse cx="114" cy="233" rx="11" ry="6" fill={FOX.orangeDark} />
      <path d="M112 146 L124 146 L128 174 L116 167 Z" fill={FOX.tealDark} />
      <rect x="72" y="136" width="56" height="13" rx="6" fill={FOX.teal} />
      <path d="M58 96 L66 50 L90 72 Q100 69 110 72 L134 50 L142 96 Q142 132 100 140 Q58 132 58 96Z" fill={FOX.orange} />
      <path d="M71 66 L74 82 L84 75Z" fill={FOX.orangeDark} />
      <path d="M129 66 L126 82 L116 75Z" fill={FOX.orangeDark} />
      <path d="M58 100 Q80 112 100 104 Q120 112 142 100 Q138 132 100 140 Q62 132 58 100Z" fill={FOX.cream} />
      <ellipse cx="84" cy="97" rx="4.5" ry="5" fill={FOX.ink} />
      <ellipse cx="116" cy="97" rx="4.5" ry="5" fill={FOX.ink} />
      <path d="M95 115 L105 115 L100 121Z" fill={FOX.ink} />
      <path d="M94 125 Q100 130 106 125" fill="none" stroke={FOX.ink} strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

function SleepingFox() {
  return (
    <g>
      <ellipse cx="100" cy="236" rx="66" ry="7" fill="#000" opacity="0.18" />
      <ellipse cx="100" cy="195" rx="62" ry="38" fill={FOX.orange} />
      <path d="M44 204 Q50 240 100 238 Q150 236 158 205 Q140 224 100 224 Q62 224 44 204Z" fill={FOX.orange} />
      <path d="M158 205 Q154 226 138 236 Q150 238 158 205Z" fill={FOX.cream} />
      <path d="M146 228 Q155 218 158 205 Q164 224 142 237Z" fill={FOX.cream} />
      <path d="M44 168 L48 140 L62 154 Q70 151 78 154 L92 140 L96 168 Q96 196 70 200 Q44 196 44 168Z" fill={FOX.orange} />
      <path d="M50 150 L52 160 L58 157Z" fill={FOX.orangeDark} />
      <path d="M90 150 L88 160 L82 157Z" fill={FOX.orangeDark} />
      <path d="M44 176 Q58 184 70 180 Q82 184 96 176 Q92 198 70 202 Q48 198 44 176Z" fill={FOX.cream} />
      <path d="M54 171 Q59 176 64 171" fill="none" stroke={FOX.ink} strokeWidth="2" strokeLinecap="round" />
      <path d="M76 171 Q81 176 86 171" fill="none" stroke={FOX.ink} strokeWidth="2" strokeLinecap="round" />
      <circle cx="70" cy="185" r="2.5" fill={FOX.ink} />
      <path d="M50 196 Q70 212 92 196 L94 206 Q70 222 48 206Z" fill={FOX.teal} />
      <text x="112" y="150" fill={FOX.teal} fontSize="14" fontWeight="500" opacity="0.52">z</text>
      <text x="126" y="132" fill={FOX.teal} fontSize="14" fontWeight="500" opacity="0.74">Z</text>
    </g>
  );
}

/** Decorative by default; pass label to expose it as an image. */
export default function FoxMascot({ pose = "idle", size = 120, className }: Props) {
  const { box, w, h } = VIEWBOX[pose];
  const height = (size * h) / w;

  return (
    <svg
      width={size}
      height={height}
      viewBox={box}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {pose === "idle" ? <IdleFox /> : <SleepingFox />}
    </svg>
  );
}
