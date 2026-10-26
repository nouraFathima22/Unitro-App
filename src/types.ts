export type ThemeMode = 'light' | 'dark';
export type BrandEdition = 'master-blue-gold' | 'purple-pink';

export interface ColorToken {
  name: string;
  role: string;
  lightHex: string;
  darkHex: string;
  description: string;
  contrastOnLight?: string;
  contrastOnDark?: string;
}

export interface TonalPalette {
  name: string;
  baseHex: string;
  tones: { [key: number]: string };
}

export interface IconConcept {
  id: string;
  title: string;
  subtitle: string;
  tagline: string;
  geometryType: string;
  symbolism: string[];
  m3Adaptability: string;
  primaryGradient: [string, string];
  accentColor: string;
  secondaryAccent: string;
  designRationale: {
    concept: string;
    targetPerception: string;
    geometryMath: string;
    colorPsychology: string;
  };
  vectorXmlSample: string;
  flutterCodeSample: string;
  aiGeneratedImage?: string;
}

export interface TypographyToken {
  name: string;
  role: string;
  family: string;
  weight: string;
  sizePx: number;
  lineHeightPx: number;
  letterSpacingEm: number;
  flutterTextStyle: string;
  composeTextStyle: string;
  sampleText: string;
}

export interface UtilityTool {
  id: string;
  name: string;
  category: 'Document' | 'AI Intelligence' | 'Media & Scan' | 'File System';
  icon: string;
  description: string;
  badge?: string;
  accentColor: string;
  gradient: [string, string];
}

export interface DesignPrinciple {
  title: string;
  subtitle: string;
  description: string;
  iconName: string;
  keyRule: string;
}
