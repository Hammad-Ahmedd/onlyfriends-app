// Brand proximity rings emblem & water-glass decorative SVGs.
import React from 'react';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Rect, Stop } from 'react-native-svg';

// OnlyFriends proximity rings emblem (matches the bright Sky-Blue app icon)
export function BrandMark({ size = 96, onSky = false }) {
  const ringColor = onSky ? '#FFFFFF' : '#8ACFF0';
  const ringOpacity = onSky ? 0.92 : 0.85;
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
      <Circle cx="60" cy="60" r="46" stroke={ringColor} strokeOpacity={ringOpacity} strokeWidth="7" />
      <Circle cx="60" cy="60" r="29" stroke={ringColor} strokeOpacity={ringOpacity} strokeWidth="7" />
      <Circle cx="52" cy="66" r="12" fill="#FF6B1A" stroke="#FFFFFF" strokeWidth="2.5" />
      <Circle cx="92" cy="28" r="8" fill="#FFD25A" stroke="#FFFFFF" strokeWidth="2.5" />
    </Svg>
  );
}

// App icon badge (bright Sky-Blue water-glass rounded square with proximity rings)
export function BrandIconBadge({ size = 84 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
      <Defs>
        <SvgGradient id="ofSky" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#9EDAF6" />
          <Stop offset="0.55" stopColor="#8ACFF0" />
          <Stop offset="1" stopColor="#6BBCE6" />
        </SvgGradient>
      </Defs>
      <Rect x="2" y="2" width="116" height="116" rx="30" fill="url(#ofSky)" stroke="#FFFFFF" strokeWidth="3" />
      <Circle cx="60" cy="60" r="38" stroke="#FFFFFF" strokeOpacity="0.95" strokeWidth="6.5" />
      <Circle cx="60" cy="60" r="23" stroke="#FFFFFF" strokeOpacity="0.95" strokeWidth="6.5" />
      <Circle cx="53" cy="65" r="10.5" fill="#FF6B1A" stroke="#FFFFFF" strokeWidth="2.5" />
      <Circle cx="86" cy="33" r="7" fill="#FFD25A" stroke="#FFFFFF" strokeWidth="2.5" />
    </Svg>
  );
}

// Minimalist radar arcs illustration for empty nearby state
export function EmptyRadarArt({ size = 104 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 112 112" fill="none">
      <Path d="M20 78C20 46 46 20 78 20" stroke="#8ACFF0" strokeWidth="4.5" strokeLinecap="round" />
      <Path d="M36 78C36 54.8 54.8 36 78 36" stroke="#8ACFF0" strokeWidth="4.5" strokeLinecap="round" />
      <Path d="M52 78C52 63.6 63.6 52 78 52" stroke="#8ACFF0" strokeWidth="4.5" strokeLinecap="round" />
      <Circle cx="30" cy="46" r="7" fill="#106683" />
      <Circle cx="56" cy="30" r="6" fill="#5E9A5B" />
      <Circle cx="78" cy="74" r="8" fill="#FFD25A" />
    </Svg>
  );
}

// Minimalist chat bubble illustration for empty chats state
export function EmptyChatArt({ size = 96 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 104 104" fill="none">
      <Rect x="16" y="22" width="72" height="48" rx="18" fill="#FFFFFF" />
      <Path d="M32 70L22 82V66H40L32 70Z" fill="#FFFFFF" />
      <Circle cx="38" cy="46" r="4.5" fill="#106683" />
      <Circle cx="52" cy="46" r="4.5" fill="#8ACFF0" />
      <Circle cx="66" cy="46" r="4.5" fill="#FFD25A" />
    </Svg>
  );
}

// Minimalist shield illustration for blocked / privacy-safe states
export function ShieldArt({ size = 80, danger = false }) {
  const fill = danger ? '#B3261E' : '#5E9A5B';
  return (
    <Svg width={size} height={size} viewBox="0 0 88 88" fill="none">
      <Path d="M44 12L70 22V44C70 60.5 58.9 74.8 44 78.6C29.1 74.8 18 60.5 18 44V22L44 12Z" fill="#FFFFFF" />
      {danger ? (
        <Rect x="34" y="42" width="20" height="5" rx="2.5" fill={fill} />
      ) : (
        <Path d="M33 45L40.5 52.5L56 37" stroke={fill} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </Svg>
  );
}
