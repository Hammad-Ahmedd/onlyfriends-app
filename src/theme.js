// OnlyFriends Water-Glass (Liquid Frost) Design System
// Palette: Sky Blue (#8ACFF0), Ocean Teal (#106683), Smoked Oxblood (#5A0E18),
// Sage (#5E9A5B), Sunny Yellow (#FFD25A) on airy ice-grey (#F3F6FA).

export const colors = {
  // Canvas & Surfaces
  bg: '#F3F6FA',
  surface: 'rgba(255, 255, 255, 0.86)',
  surfaceSolid: '#FFFFFF',
  surfaceDim: '#E6E8EE',
  chip: '#EAECEF',
  line: '#DCE0E6',
  glassBorder: 'rgba(255, 255, 255, 0.92)',
  glassDarkBorder: 'rgba(255, 255, 255, 0.24)',

  // Text
  ink: '#1A0A0A',
  ink2: '#3A2E2E',
  muted: '#594E4D',
  faint: '#948B8A',
  white: '#FFFFFF',
  inkSoft: 'rgba(255, 255, 255, 0.14)',

  // Primary: Ocean Teal (white text on primary)
  primary: '#106683',
  primaryLight: '#167A9C',
  primaryTint: '#E3F3FA',
  primaryGlass: 'rgba(16, 102, 131, 0.14)',

  // Sky Blue (ink text on sky)
  sky: '#8ACFF0',
  skyDeep: '#6BBCE6',
  skyInk: '#1A0A0A',
  skyTint: '#EDF7FC',
  skyGlass: 'rgba(138, 207, 240, 0.46)',

  // Smoked Oxblood (white text on oxblood)
  oxblood: '#5A0E18',
  oxbloodLight: '#6F1521',
  oxbloodTint: '#F5E3E5',
  oxbloodGlass: 'rgba(90, 14, 24, 0.90)',

  // Sage Green (visible status & progress)
  sage: '#5E9A5B',
  sageInk: '#2F682D',
  sageTint: '#E7F0E6',
  sageGlass: 'rgba(94, 154, 91, 0.16)',

  // Sunny Yellow (shared interests, crowds, map ring)
  sunny: '#FFD25A',
  sunnyInk: '#6B4E00',
  sunnyTint: '#FFF6D6',

  // Brand emblem dot accent
  emberDot: '#FF6B1A',

  // Danger (white text on danger)
  danger: '#B3261E',
  dangerSoft: '#FDECEC',

  // Compatibility aliases
  mint: '#E7F0E6',
  mintInk: '#5E9A5B',
  pink: '#F5E3E5',
  pinkInk: '#5A0E18',
  lemon: '#FFF6D6',
  lemonInk: '#6B4E00',
  lilac: '#E3F3FA',
  lilacInk: '#106683',
};

export const pastels = [
  { bg: colors.skyTint, ink: colors.primary },
  { bg: colors.sageTint, ink: colors.sageInk },
  { bg: colors.sunnyTint, ink: colors.sunnyInk },
  { bg: colors.primaryTint, ink: colors.primary },
  { bg: colors.oxbloodTint, ink: colors.oxblood },
];

// Deterministic avatar pastel per username
export function pastelFor(key = '') {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return pastels[h % pastels.length];
}

export const radius = {
  sm: 12,
  md: 16,
  card: 20,
  lg: 24,
  header: 28,
  xl: 28,
  pill: 9999,
};

export const shadow = {
  shadowColor: '#1A0A0A',
  shadowOpacity: 0.06,
  shadowRadius: 20,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
};

export const primaryShadow = {
  shadowColor: '#106683',
  shadowOpacity: 0.22,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 4,
};

export const dockShadow = {
  shadowColor: '#1A0A0A',
  shadowOpacity: 0.1,
  shadowRadius: 24,
  shadowOffset: { width: 0, height: 10 },
  elevation: 8,
};

export const glass = {
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    ...shadow,
  },
  sky: {
    backgroundColor: 'rgba(138, 207, 240, 0.44)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.82)',
  },
  sage: {
    backgroundColor: 'rgba(244, 250, 244, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    ...shadow,
  },
  oxblood: {
    backgroundColor: 'rgba(90, 14, 24, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    ...shadow,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(26, 10, 10, 0.10)',
  },
};

export const algoColors = {
  'KD-Tree': '#106683',
  'Spatial Hash': '#8ACFF0',
  'Brute Force': '#5A0E18',
};

// Typography: Plus Jakarta Sans when loaded, system font fallback
let fontsReady = false;
export const setFontsReady = (v) => {
  fontsReady = v;
};

const FONT_BY_WEIGHT = {
  400: 'PlusJakartaSans_400Regular',
  500: 'PlusJakartaSans_500Medium',
  600: 'PlusJakartaSans_600SemiBold',
  700: 'PlusJakartaSans_700Bold',
  800: 'PlusJakartaSans_700Bold',
};

export function fontFor(weight = 400) {
  if (!fontsReady) return { fontWeight: String(Math.min(weight, 700)) };
  return { fontFamily: FONT_BY_WEIGHT[weight] || FONT_BY_WEIGHT[400] };
}
