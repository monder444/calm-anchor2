import { Svg, Path, Circle, Defs, RadialGradient, Stop, LinearGradient } from 'react-native-svg';

interface StarLogoProps {
  size?: number;
}

/**
 * Crystal 4-pointed star logo — faceted gem appearance with purple tones.
 * Designed to match the Vesper brand crystal star asset.
 */
export default function StarLogo({ size = 64 }: StarLogoProps) {
  // All paths use a 100×100 viewBox.
  // Center: (50, 50). Tips: top (50,4), right (96,50), bottom (50,96), left (4,50).
  // Inner waist corners at ~35% from center: (62,38), (62,62), (38,62), (38,38).
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        {/* Radial glow from center */}
        <RadialGradient id="centerGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
          <Stop offset="60%" stopColor="#c084fc" stopOpacity="0" />
        </RadialGradient>

        {/* Top arm — left face gradient (medium → light) */}
        <LinearGradient id="tlFace" x1="50" y1="4" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#e8d5ff" />
          <Stop offset="100%" stopColor="#b08de0" />
        </LinearGradient>

        {/* Top arm — right face gradient (bright toward light source) */}
        <LinearGradient id="trFace" x1="50" y1="4" x2="62" y2="38" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#f3e8ff" />
          <Stop offset="100%" stopColor="#c4a0f5" />
        </LinearGradient>

        {/* Right arm — top face (brightest — facing light) */}
        <LinearGradient id="rtFace" x1="96" y1="50" x2="50" y2="50" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#ede0ff" />
          <Stop offset="100%" stopColor="#d8bcff" />
        </LinearGradient>

        {/* Right arm — bottom face */}
        <LinearGradient id="rbFace" x1="96" y1="50" x2="50" y2="50" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#9d72e0" />
          <Stop offset="100%" stopColor="#b898ec" />
        </LinearGradient>

        {/* Bottom arm — right face */}
        <LinearGradient id="brFace" x1="50" y1="96" x2="62" y2="62" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#c8a8f0" />
          <Stop offset="100%" stopColor="#a880d8" />
        </LinearGradient>

        {/* Bottom arm — left face (darkest) */}
        <LinearGradient id="blFace" x1="50" y1="96" x2="38" y2="62" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#8050b8" />
          <Stop offset="100%" stopColor="#9068cc" />
        </LinearGradient>

        {/* Left arm — bottom face (very dark) */}
        <LinearGradient id="lbFace" x1="4" y1="50" x2="50" y2="50" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#5c3898" />
          <Stop offset="100%" stopColor="#7555b0" />
        </LinearGradient>

        {/* Left arm — top face */}
        <LinearGradient id="ltFace" x1="4" y1="50" x2="50" y2="50" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#7048a8" />
          <Stop offset="100%" stopColor="#9068c0" />
        </LinearGradient>
      </Defs>

      {/* ── 8 crystal facets from center (50,50) to each star edge ── */}

      {/* F1: center → top-left arm edge */}
      <Path d="M 50 50 L 50 4 L 38 38 Z" fill="url(#tlFace)" />
      {/* F2: center → top-right arm edge (lit face) */}
      <Path d="M 50 50 L 50 4 L 62 38 Z" fill="url(#trFace)" />
      {/* F3: center → right arm top edge (brightest) */}
      <Path d="M 50 50 L 62 38 L 96 50 Z" fill="url(#rtFace)" />
      {/* F4: center → right arm bottom edge */}
      <Path d="M 50 50 L 96 50 L 62 62 Z" fill="url(#rbFace)" />
      {/* F5: center → bottom-right arm edge */}
      <Path d="M 50 50 L 62 62 L 50 96 Z" fill="url(#brFace)" />
      {/* F6: center → bottom-left arm edge (mid-dark) */}
      <Path d="M 50 50 L 50 96 L 38 62 Z" fill="url(#blFace)" />
      {/* F7: center → left arm bottom edge (darkest) */}
      <Path d="M 50 50 L 38 62 L 4 50 Z" fill="url(#lbFace)" />
      {/* F8: center → left arm top edge */}
      <Path d="M 50 50 L 4 50 L 38 38 Z" fill="url(#ltFace)" />

      {/* ── Thin edge highlight lines to reinforce facet seams ── */}
      <Path
        d="M 50 4 L 38 38 M 50 4 L 62 38 M 96 50 L 62 62 M 50 96 L 38 62 M 4 50 L 38 38"
        stroke="rgba(255,255,255,0.18)" strokeWidth="0.5" fill="none"
      />

      {/* ── Center radial glow overlay ── */}
      <Path
        d="M 50 4 L 62 38 L 96 50 L 62 62 L 50 96 L 38 62 L 4 50 L 38 38 Z"
        fill="url(#centerGlow)"
      />

      {/* ── Bright center core ── */}
      <Circle cx="50" cy="50" r="7" fill="rgba(255,255,255,0.5)" />
      <Circle cx="50" cy="50" r="3.5" fill="rgba(255,255,255,0.85)" />
      <Circle cx="50" cy="50" r="1.5" fill="#ffffff" />

      {/* ── Light reflection sparkles ── */}
      {/* Primary sparkle — upper right quadrant (closest to light source) */}
      <Circle cx="63" cy="42" r="2.2" fill="rgba(255,255,255,0.75)" />
      <Circle cx="68" cy="46" r="1.2" fill="rgba(255,255,255,0.5)" />
      {/* Secondary sparkles */}
      <Circle cx="56" cy="35" r="1.5" fill="rgba(255,255,255,0.55)" />
      <Circle cx="55" cy="28" r="1" fill="rgba(255,255,255,0.4)" />
      {/* Subtle left-side reflection */}
      <Circle cx="38" cy="52" r="1" fill="rgba(255,255,255,0.25)" />
    </Svg>
  );
}
