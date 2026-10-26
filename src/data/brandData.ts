import { ColorToken, IconConcept, TypographyToken, UtilityTool, DesignPrinciple } from '../types';

export const APP_INFO = {
  name: 'UNITRO',
  primaryTagline: 'One App. Every Utility.',
  secondaryTagline: 'Powered by AI.',
  platform: 'Android',
  framework: 'Flutter',
  designLanguage: 'Material Design 3',
  version: '1.0.0-PROD',
  primaryColorHex: '#1E3A8A', // Royal Blue
  secondaryColorHex: '#4C1D95', // Deep Purple
  accentColorHex: '#F59E0B', // Premium Gold
};

export const PURPLE_PINK_APP_INFO = {
  name: 'UNITRO',
  primaryTagline: 'One App. Every Utility.',
  secondaryTagline: 'Powered by AI.',
  platform: 'Android',
  framework: 'Flutter',
  designLanguage: 'Material Design 3',
  version: '2.0.0-PURPLE-PINK',
  primaryColorHex: '#7C3AED', // Primary Purple
  secondaryColorHex: '#EC4899', // Primary Pink
  accentColorHex: '#F472B6', // Soft Pink Glow
  editionName: 'Purple × Pink Edition',
};

export const COLOR_TOKENS: ColorToken[] = [
  {
    name: 'Primary (Royal Blue)',
    role: 'Key branding, high-priority buttons, primary app icon gradient, active navigation states.',
    lightHex: '#1E3A8A',
    darkHex: '#3B82F6',
    description: 'Deep, trustworthy Royal Blue projecting speed, intelligence, and digital security.',
    contrastOnLight: '13.2:1 (AAA)',
    contrastOnDark: '8.4:1 (AAA)',
  },
  {
    name: 'Secondary (Deep Purple)',
    role: 'AI features, smart summaries, secondary containers, glowing accents.',
    lightHex: '#4C1D95',
    darkHex: '#8B5CF6',
    description: 'Mystical Midnight Purple representing AI magic, deep intelligence, and document transformation.',
    contrastOnLight: '12.8:1 (AAA)',
    contrastOnDark: '7.9:1 (AAA)',
  },
  {
    name: 'Accent Gold (Premium Sheen)',
    role: 'Luxury highlights, pro badges, active state indicators, primary logo circuit trace.',
    lightHex: '#D97706',
    darkHex: '#F59E0B',
    description: 'Warm, refined gold metallic sheen delivering an executive, top-tier aesthetic.',
    contrastOnLight: '4.8:1 (AA)',
    contrastOnDark: '9.2:1 (AAA)',
  },
  {
    name: 'Surface / Background',
    role: 'Main canvas background for splash, dashboard, and tool viewports.',
    lightHex: '#FFFFFF',
    darkHex: '#000000',
    description: 'Pure crisp white for light mode; Pure high-contrast jet black for dark mode splash.',
    contrastOnLight: '21:1 (AAA)',
    contrastOnDark: '21:1 (AAA)',
  },
  {
    name: 'Surface Container (M3 Variant)',
    role: 'Cards, elevated sheets, tool tiles, dialog backgrounds.',
    lightHex: '#F8FAFC',
    darkHex: '#0F172A',
    description: 'Subtle cool slate tint (<5% saturation) ensuring zero eye fatigue and clear hierarchy.',
    contrastOnLight: '18.5:1 (AAA)',
    contrastOnDark: '16.2:1 (AAA)',
  },
  {
    name: 'Text Primary',
    role: 'Headings, primary button text on contrasting backgrounds, key metric labels.',
    lightHex: '#0F172A',
    darkHex: '#F8FAFC',
    description: 'Ultra-crisp dark slate on light canvas; Soft diamond white on dark canvas.',
    contrastOnLight: '16.8:1 (AAA)',
    contrastOnDark: '17.4:1 (AAA)',
  },
  {
    name: 'Text Secondary / Subtitle',
    role: 'Secondary taglines, body descriptions, timestamps, inactive icons.',
    lightHex: '#475569',
    darkHex: '#94A3B8',
    description: 'Balanced slate gray passing WCAG AA requirements with zero visual noise.',
    contrastOnLight: '7.1:1 (AAA)',
    contrastOnDark: '6.8:1 (AAA)',
  },
  {
    name: 'AI Glow / Accent Cyan',
    role: 'OCR laser scanner lines, real-time AI progress rings, sparkle indicators.',
    lightHex: '#0284C7',
    darkHex: '#38BDF8',
    description: 'Vibrant cyber cyan for real-time task feedback and processing indicators.',
    contrastOnLight: '5.2:1 (AA)',
    contrastOnDark: '11.1:1 (AAA)',
  },
];

export const ICON_CONCEPTS: IconConcept[] = [
  {
    id: 'concept-1',
    title: 'Concept 1: The Neural Gateway',
    subtitle: 'Primary Master Concept',
    tagline: 'Geometric U + AI Neural Circuit Nodes + Royal Gold Edge',
    geometryType: 'Beveled Geometric U with Intersecting Neural Circuits',
    symbolism: [
      'Bold outer "U" represents the unified architecture of UNITRO.',
      'Glowing gold vertex nodes symbolize AI neural intelligence and instant processing.',
      'Deep royal blue to midnight indigo gradient creates depth and executive prestige.',
      'Folded upper corner pays homage to document management & PDF conversion.',
    ],
    m3Adaptability: 'Designed with M3 Adaptive Layer specs (108dp canvas, 72dp viewport safe zone). Seamless support for squircle, circle, teardrop, and rounded square system masks.',
    primaryGradient: ['#1E3A8A', '#4C1D95'],
    accentColor: '#F59E0B',
    secondaryAccent: '#38BDF8',
    designRationale: {
      concept: 'Combines the literal structure of the letter "U" with high-tech neural paths, signaling both a solid file utility and a smart AI assistant.',
      targetPerception: 'Instantly reads as an enterprise-grade utility app that is fast, modern, and trustworthy.',
      geometryMath: 'Built on a 12x12 grid. Parallel stroke widths of 16dp with 24dp corner radii for smooth curvature.',
      colorPsychology: 'Royal Blue inspires confidence and reliability, while Gold accents convey premium quality and value.',
    },
    vectorXmlSample: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:pathData="M34,28 L34,60 C34,71.046 42.954,80 54,80 C65.046,80 74,71.046 74,60 L74,28 L62,28 L62,60 C62,64.418 58.418,68 54,68 C49.582,68 46,64.418 46,60 L46,28 Z"
        android:fillColor="#1E3A8A"/>
</vector>`,
    flutterCodeSample: `class UnitroIconConcept1Painter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..shader = LinearGradient(
        colors: [Color(0xFF1E3A8A), Color(0xFF4C1D95)],
      ).createShader(Rect.fromLTWH(0, 0, size.width, size.height));
    // Path implementation for Geometric U with AI Nodes...
  }
  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}`,
  },
  {
    id: 'concept-2',
    title: 'Concept 2: The Infinity Document',
    subtitle: 'Doc & Flow Focus',
    tagline: 'Continuous Ribbon U folded into a Modern Document Shape',
    geometryType: 'Monolithic Curved Ribbon with Folded Page Vertex',
    symbolism: [
      'Overlapping ribbon forming a continuous "U" loop for infinite workflows.',
      'Top right fold mimics a folded document page corners (PDF, Word, Excel).',
      'Gold laser stroke line dividing the ribbon represents precision OCR and AI editing.',
      'Vibrant deep purple to royal blue transition.',
    ],
    m3Adaptability: 'High contrast vector silhouette optimized for Android 14 dynamic color engine.',
    primaryGradient: ['#312E81', '#1E40AF'],
    accentColor: '#FBBF24',
    secondaryAccent: '#818CF8',
    designRationale: {
      concept: 'Translates file management and document creation into an elegant infinity ribbon shape that forms the letter U.',
      targetPerception: 'Ideal for professionals working extensively with PDFs, Word, Excel, and PPT files.',
      geometryMath: 'Golden ratio (1.618) curve calculations on the bottom U loop with a 45-degree corner chamfer.',
      colorPsychology: 'Violet indigo creates a calm, focused environment for document editing and productivity.',
    },
    vectorXmlSample: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:viewportWidth="108" android:viewportHeight="108">
    <path android:pathData="M30,30 L30,58 C30,71.25 40.75,82 54,82 C67.25,82 78,71.25 78,58 L78,42 L64,28 Z" />
</vector>`,
    flutterCodeSample: `// Flutter CustomPainter implementation for Concept 2 Ribbon U...`,
  },
  {
    id: 'concept-3',
    title: 'Concept 3: The Quantum Utility Matrix',
    subtitle: 'Multi-Tool Ecosystem',
    tagline: 'Modular Grid U constructed from Interlocking Utility Blocks',
    geometryType: 'Interlocking Geometric Blocks forming the U Silhouette',
    symbolism: [
      'Four distinct geometric blocks represent PDF, Office, Scanners, and AI Assistant.',
      'Blocks interlock seamlessly into a U shape to symbolize all-in-one integration.',
      'Central glowing gold gem core represents the AI engine processing all tasks.',
    ],
    m3Adaptability: 'Modular geometry creates striking icon animations during app launch on Android 14+.',
    primaryGradient: ['#172554', '#3B82F6'],
    accentColor: '#EAB308',
    secondaryAccent: '#06B6D4',
    designRationale: {
      concept: 'Emphasizes the "Every Utility" aspect of UNITRO by building the U out of distinct functional modules.',
      targetPerception: 'Communicates power, organization, and versatility.',
      geometryMath: 'Built from 4 precision isometric tiles spaced by 4dp optical gaps.',
      colorPsychology: 'Electric blue and rich amber gold represent fast computation and high accuracy.',
    },
    vectorXmlSample: `<vector xmlns:android="http://schemas.android.com/apk/res/android".../>`,
    flutterCodeSample: `// Flutter CustomPainter for Quantum Matrix Concept...`,
  },
  {
    id: 'concept-4',
    title: 'Concept 4: The Prismatic Monolith',
    subtitle: 'Luxury Minimalism',
    tagline: '3D Metallic Gold U casting a Royal Blue Prismatic Shadow',
    geometryType: 'Precision Beveled Metallic Monolith',
    symbolism: [
      'Solid metallic gold "U" standing as a pillar of reliability.',
      'Dual Prismatic shadow casting blue and violet light rays.',
      'Reflects executive productivity, simplicity, and elite design aesthetics.',
    ],
    m3Adaptability: 'Exquisite contrast on both dark home screen wallpapers and AMOLED screens.',
    primaryGradient: ['#1E1B4B', '#4338CA'],
    accentColor: '#F59E0B',
    secondaryAccent: '#A855F7',
    designRationale: {
      concept: 'Minimalist luxury aesthetic for users who appreciate clean, high-end design.',
      targetPerception: 'Competes with Apple and Google flagship app aesthetic benchmarks.',
      geometryMath: 'Beveled 30-degree isometric chamfer with 3-stop golden gradient reflection.',
      colorPsychology: 'Gold and deep navy communicate exclusivity, top tier quality, and security.',
    },
    vectorXmlSample: `<vector xmlns:android="http://schemas.android.com/apk/res/android".../>`,
    flutterCodeSample: `// Flutter CustomPainter for Prismatic Monolith Concept...`,
  },
  {
    id: 'concept-5',
    title: 'Concept 5: The Material 3 Dual-Tone',
    subtitle: 'Pure M3 Standard',
    tagline: 'Split Dual-Tone U with AI Sparkle Core in Royal Navy & Gold',
    geometryType: 'Dual-Tone Asymmetric Layered U',
    symbolism: [
      'Left stem of U in Royal Blue represents core file utilities.',
      'Right stem in Deep Purple represents AI Intelligence.',
      'Center gold four-point star (AI Sparkle) links both stems together.',
    ],
    m3Adaptability: '100% compliant with Material You dynamic color tinting guidelines.',
    primaryGradient: ['#1E3A8A', '#6D28D9'],
    accentColor: '#F59E0B',
    secondaryAccent: '#38BDF8',
    designRationale: {
      concept: 'Direct interpretation of the tagline: "One App (Left) + Every Utility (Right) + Powered by AI (Center Sparkle)".',
      targetPerception: 'Clean, friendly, and instantly recognizable.',
      geometryMath: 'Symmetrical 20dp stroke width with a 6dp optical gap separating the left and right stems.',
      colorPsychology: 'High contrast dual-tone balances work productivity with AI innovation.',
    },
    vectorXmlSample: `<vector xmlns:android="http://schemas.android.com/apk/res/android".../>`,
    flutterCodeSample: `// Flutter CustomPainter for Dual-Tone Concept...`,
  },
  {
    id: 'concept-6',
    title: 'Concept 6: The Cyber Security Vault',
    subtitle: 'Security & Speed',
    tagline: 'Shield-Shaped U Silhouette with Encrypted Digital Grid Lines',
    geometryType: 'Protected Shield U Geometry',
    symbolism: [
      'Shield outer contour merged into a U shape.',
      'Encrypted digital matrix grid lines in the background.',
      'Protects document confidentiality, ZIP archive encryption, and secure local file management.',
    ],
    m3Adaptability: 'Outstanding icon scalability down to 24x24dp notification icons.',
    primaryGradient: ['#0284C7', '#1E3A8A'],
    accentColor: '#F59E0B',
    secondaryAccent: '#22C55E',
    designRationale: {
      concept: 'Targets privacy-conscious professionals and enterprise users needing secure document handling.',
      targetPerception: 'Instills confidence that user files and scanned documents remain safe and private.',
      geometryMath: 'Shield curve polynomial equation fitted to a 54dp center arc.',
      colorPsychology: 'Cyan-blue and gold signal military-grade encryption and ultra-fast performance.',
    },
    vectorXmlSample: `<vector xmlns:android="http://schemas.android.com/apk/res/android".../>`,
    flutterCodeSample: `// Flutter CustomPainter for Cyber Vault Concept...`,
  },
];

export const PURPLE_PINK_COLOR_TOKENS: ColorToken[] = [
  {
    name: 'Primary Purple (#7C3AED)',
    role: 'Primary identity color, icon background base, active navigation rings, AI intelligence aura.',
    lightHex: '#7C3AED',
    darkHex: '#A78BFA',
    description: 'Vibrant electric purple symbolizing intelligence, trust, speed, and modern innovation.',
    contrastOnLight: '10.2:1 (AAA)',
    contrastOnDark: '7.8:1 (AAA)',
  },
  {
    name: 'Primary Pink (#EC4899)',
    role: 'Brand accent, gradient terminal, AI sparkle highlights, pro badges, action callouts.',
    lightHex: '#EC4899',
    darkHex: '#F472B6',
    description: 'Radiant hot pink adding energy, speed, luxury warmth, and Google Play Store stand-out visibility.',
    contrastOnLight: '4.8:1 (AA)',
    contrastOnDark: '9.1:1 (AAA)',
  },
  {
    name: 'Soft White Glow',
    role: 'Radial aura highlights, core vector spark, specular edge reflections on bevels.',
    lightHex: '#FFFFFF',
    darkHex: '#F8FAFC',
    description: 'Crisp diamond white providing optical pop, depth separation, and glowing ambient halos.',
    contrastOnLight: '21:1 (AAA)',
    contrastOnDark: '21:1 (AAA)',
  },
  {
    name: 'Surface Dark (Jet Black)',
    role: 'Dark Mode canvas, AMOLED launcher icon frame, premium luxury presentation.',
    lightHex: '#0F172A',
    darkHex: '#000000',
    description: 'Pure #000000 black canvas maximizing OLED battery savings and dramatic gradient contrast.',
    contrastOnLight: '18.2:1 (AAA)',
    contrastOnDark: '21:1 (AAA)',
  },
  {
    name: 'Surface Light (Crisp Pearl)',
    role: 'Light Mode canvas, document editor viewport, light app store preview assets.',
    lightHex: '#FAFAFA',
    darkHex: '#18181B',
    description: 'Ultra-clean pearl canvas with subtle cool undertones for zero visual fatigue.',
    contrastOnLight: '21:1 (AAA)',
    contrastOnDark: '16.5:1 (AAA)',
  },
];

export const PURPLE_PINK_ICON_CONCEPTS: IconConcept[] = [
  {
    id: 'pp-concept-1',
    title: 'Concept 1: The Quantum Synapse Loop',
    subtitle: 'Purple × Pink Flagship',
    tagline: 'Interwoven Moebius Ribbon in Neon Purple & Pink with Soft White Core',
    geometryType: 'Interlocking Moebius Vector Ribbon',
    symbolism: [
      'Interwoven infinity ribbon represents endless utility processing across PDF, OCR, and AI workflows.',
      'Smooth gradient shift from Deep Purple (#7C3AED) to Vibrant Pink (#EC4899) signifies neural synapsing.',
      'Central white-hot radial core glow symbolizes instant background AI calculation.',
      'Clean chamfered vector edges deliver enterprise precision and instant Play Store recall.',
    ],
    m3Adaptability: '100% M3 Adaptive Icon spec (108dp canvas, 72dp viewport safe zone). Flawless under Android squircle, circle, teardrop, and rounded square system masks.',
    primaryGradient: ['#7C3AED', '#EC4899'],
    accentColor: '#EC4899',
    secondaryAccent: '#F472B6',
    designRationale: {
      concept: 'An interwoven Moebius ribbon that transitions seamlessly from purple to pink, representing continuous, friction-free productivity.',
      targetPerception: 'Gives the impression of a next-generation $1B AI startup utility platform.',
      geometryMath: 'Calculated using dual parabolic curves with 18dp stroke widths and 32dp corner curvature.',
      colorPsychology: 'Primary Purple (#7C3AED) instills trust and intelligence; Primary Pink (#EC4899) adds speed and innovation.',
    },
    vectorXmlSample: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:pathData="M30,54 C30,38 42,26 54,26 C66,26 78,38 78,54 C78,70 66,82 54,82 C42,82 30,70 30,54 Z"
        android:strokeWidth="14"
        android:strokeColor="#7C3AED"/>
    <path
        android:pathData="M38,44 C44,34 64,34 70,44 C76,54 62,74 54,74 C46,74 32,54 38,44 Z"
        android:strokeWidth="10"
        android:strokeColor="#EC4899"/>
    <!-- Soft White Core Glow -->
    <path
        android:pathData="M54,48 L54,60 M48,54 L60,54"
        android:strokeWidth="4"
        android:strokeColor="#FFFFFF"/>
</vector>`,
    flutterCodeSample: `class UnitroPurplePinkConcept1Painter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final gradient = LinearGradient(
      colors: [Color(0xFF7C3AED), Color(0xFFEC4899)],
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
    );
    final paint = Paint()
      ..shader = gradient.createShader(Rect.fromLTWH(0, 0, size.width, size.height))
      ..style = PaintingStyle.stroke
      ..strokeWidth = size.width * 0.12
      ..strokeCap = StrokeCap.round;

    final path = Path()
      ..addOval(Rect.fromCircle(
        center: Offset(size.width * 0.5, size.height * 0.5),
        radius: size.width * 0.28,
      ));
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}`,
  },
  {
    id: 'pp-concept-2',
    title: 'Concept 2: The Hexa-Prism Matrix',
    subtitle: 'Multifaceted Utility',
    tagline: '3D Faceted Hexagon with Carved Core & Neon Pink Beams',
    geometryType: 'Crystalline Faceted Hexagon with Open Core',
    symbolism: [
      'Six outer facets represent PDF Tools, Conversion, AI Assistant, OCR, Image Tools, and ZIP Archive.',
      'Central carved core represents the unified cloud file storage & document pipeline.',
      'Faceted bevels reflecting Purple (#7C3AED) into Pink (#EC4899) with white specular highlights.',
      'Projects unbreakable structural stability and high-speed multi-threaded execution.',
    ],
    m3Adaptability: 'High contrast metallic geometry designed for extreme clarity on light and dark mode Android home screens.',
    primaryGradient: ['#6D28D9', '#DB2777'],
    accentColor: '#F472B6',
    secondaryAccent: '#A855F7',
    designRationale: {
      concept: 'A 3D crystalline hexagon with a central energy aperture, locking multi-tool utilities into a unified matrix.',
      targetPerception: 'Communicates power, stability, and professional utility excellence.',
      geometryMath: '60-degree isometric facets with 3-stop gradient bevel fill.',
      colorPsychology: 'Deep purple base radiates enterprise security, while radiant pink highlights indicate high speed.',
    },
    vectorXmlSample: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:viewportWidth="108" android:viewportHeight="108">
    <path android:pathData="M54,18 L84,35 L84,70 L54,87 L24,70 L24,35 Z" android:strokeColor="#EC4899" android:strokeWidth="8"/>
    <path android:pathData="M54,34 L70,44 L70,61 L54,71 L38,61 L38,44 Z" android:fillColor="#7C3AED"/>
</vector>`,
    flutterCodeSample: `// Flutter CustomPainter for Hexa-Prism Matrix Concept...`,
  },
  {
    id: 'pp-concept-3',
    title: 'Concept 3: Nova Spark Horizon',
    subtitle: 'Official Flagship UNITRO Logo',
    tagline: '4-Point Diamond AI Sparkle Star intersecting a Sweeping Parabolic U Horizon Arch',
    geometryType: 'Intersecting Quad-Star & Parabolic Vector Arch',
    symbolism: [
      'Four-pointed diamond star at the zenith represents the Gemini AI assistant core.',
      'Sweeping parabolic U horizon arch symbolizes speed, acceleration, and file conversion trajectories.',
      'Vibrant Purple to Pink gradient accented by a soft white aura halo.',
      'Minimalist design built for instant visual recognition without clutter.',
    ],
    m3Adaptability: 'Iconic vector silhouette scales perfectly down to 16x16px status bar notification icons and up to 512x512 Google Play Store app icon.',
    primaryGradient: ['#5B21B6', '#E11D48'],
    accentColor: '#EC4899',
    secondaryAccent: '#38BDF8',
    designRationale: {
      concept: 'Combines an AI sparkle star with an ascending velocity arch, representing how intelligence elevates file tasks.',
      targetPerception: 'Instantly recognized on Google Play Store as a flagship AI productivity app.',
      geometryMath: 'Golden spiral arch curve meeting a 90-degree diamond star at the optical focal center.',
      colorPsychology: 'Electric pink spark on dark purple creates maximum visual contrast and emotional delight.',
    },
    vectorXmlSample: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:viewportWidth="108" android:viewportHeight="108">
    <path android:pathData="M20,80 C32,38 76,38 88,80 C74,52 34,52 20,80 Z" android:fillColor="#EC4899"/>
    <path android:pathData="M54,18 C54,27 60,33 69,33 C60,33 54,39 54,48 C54,39 48,33 39,33 C48,33 54,27 54,18 Z" android:fill="#FFFFFF"/>
</vector>`,
    flutterCodeSample: `// Flutter CustomPainter for Nova Spark Horizon Concept 3...`,
  },
  {
    id: 'pp-concept-4',
    title: 'Concept 4: The Helix Vector Shield',
    subtitle: 'Speed & Protection',
    tagline: 'Dual Interlocking Parabolic Wings with Soft White Ambient Halo',
    geometryType: 'Dual Pivoting Vector Wings in Parallel Orbital Motion',
    symbolism: [
      'Left wing in Deep Purple (#7C3AED) stands for document protection and encrypted ZIP security.',
      'Right wing in Electric Pink (#EC4899) represents lightning OCR scanning and instant AI processing.',
      'Central overlap forms a glowing white fusion node.',
      'Aerodynamic wing geometry conveys friction-free app performance.',
    ],
    m3Adaptability: 'Compliant with Android 14 Material You theme engine for automatic dynamic tinting.',
    primaryGradient: ['#4C1D95', '#BE185D'],
    accentColor: '#F472B6',
    secondaryAccent: '#818CF8',
    designRationale: {
      concept: 'Two aerodynamic vector wings pivoting together to signify encrypted security balanced with ultra-fast speed.',
      targetPerception: 'Gives users total confidence that confidential documents remain private while processed fast.',
      geometryMath: 'Parabolic polynomial curves with a 6dp optical gap separating the left and right wings.',
      colorPsychology: 'Deep indigo purple provides grounding trust, while hot pink provides high energy.',
    },
    vectorXmlSample: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:viewportWidth="108" android:viewportHeight="108">
    <path android:pathData="M28,26 C28,52 46,78 54,82 C50,60 40,38 28,26 Z" android:fillColor="#7C3AED"/>
    <path android:pathData="M80,26 C80,52 62,78 54,82 C58,60 68,38 80,26 Z" android:fillColor="#EC4899"/>
</vector>`,
    flutterCodeSample: `// Flutter CustomPainter for Helix Vector Shield Concept...`,
  },
  {
    id: 'pp-concept-5',
    title: 'Concept 5: The Orbital Prism Delta',
    subtitle: 'Dynamic Catalyst',
    tagline: 'Aerodynamic Triad Delta with Overlapping Translucent Gradient Layers',
    geometryType: 'Overlapping Translucent Delta Triad',
    symbolism: [
      'Three delta points represent Input (Files), Transformation (AI/OCR), and Output (Results).',
      'Translucent purple-pink gradient overlap creates a third magenta focal dimension.',
      'Soft white specular ray beam highlighting the top vertex.',
      'Embodying forward momentum, productivity, and digital transformation.',
    ],
    m3Adaptability: 'Features smooth 3D parallax depth when used with Android 14 wallpaper depth effects.',
    primaryGradient: ['#7C3AED', '#EC4899'],
    accentColor: '#EC4899',
    secondaryAccent: '#FDE047',
    designRationale: {
      concept: 'An aerodynamic delta mark with translucent gradient overlaps, symbolizing the continuous conversion of raw data into smart results.',
      targetPerception: 'Modern, high-tech, and futuristic—appealing to tech-savvy innovators.',
      geometryMath: '30-60-90 equilateral triad with 12dp corner fillets and translucency stops.',
      colorPsychology: 'Radiant magenta overlap draws the eye directly to the center of the app icon.',
    },
    vectorXmlSample: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:viewportWidth="108" android:viewportHeight="108">
    <polygon points="54,20 84,78 24,78" android:fill="#7C3AED" android:fillOpacity="0.85"/>
    <polygon points="54,30 74,68 34,68" android:fill="#EC4899" android:fillOpacity="0.9"/>
</vector>`,
    flutterCodeSample: `// Flutter CustomPainter for Orbital Prism Delta Concept...`,
  },
  {
    id: 'pp-concept-6',
    title: 'Concept 6: The Monolithic Hyper-Cube',
    subtitle: 'Workspace Core',
    tagline: 'Floating Isometric Framework with Pink Neon Horizon & Beveled Edges',
    geometryType: 'Floating Isometric Cubic Framework',
    symbolism: [
      'Isometric cube framework represents the solid workspace container of UNITRO.',
      'Internal glowing pink core cube signifies the AI processing brain inside.',
      'Purple perimeter structure with crisp white corner highlights.',
      'Represents structural organization, productivity, and all-in-one unity.',
    ],
    m3Adaptability: 'Designed for 1024x1024 Google Play Store high-res icon guidelines and launcher widgets.',
    primaryGradient: ['#3B0764', '#C026D3'],
    accentColor: '#F472B6',
    secondaryAccent: '#38BDF8',
    designRationale: {
      concept: 'An architectural isometric hyper-cube that houses the entire workspace ecosystem in one compact container.',
      targetPerception: 'Reads as a premium, billion-dollar tech startup icon built for enterprise and power users.',
      geometryMath: 'True 120-degree isometric grid alignment with 8dp inner offset margins.',
      colorPsychology: 'Velvet plum purple and fuchsia pink deliver a luxurious, cutting-edge aesthetic.',
    },
    vectorXmlSample: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:viewportWidth="108" android:viewportHeight="108">
    <path android:pathData="M54,22 L82,38 L82,70 L54,86 L26,70 L26,38 Z" android:strokeColor="#7C3AED" android:strokeWidth="6"/>
    <rect x="44" y="44" width="20" height="20" rx="4" fill="#EC4899"/>
</vector>`,
    flutterCodeSample: `// Flutter CustomPainter for Monolithic Hyper-Cube Concept...`,
  },
];

export const TYPOGRAPHY_TOKENS: TypographyToken[] = [
  {
    name: 'Display Large (App Branding)',
    role: 'Main Splash Screen TITLE & High-impact marketing headers.',
    family: 'Plus Jakarta Sans',
    weight: '800 ExtraBold',
    sizePx: 36,
    lineHeightPx: 44,
    letterSpacingEm: 0.08, // Tracked out bold
    flutterTextStyle: `TextStyle(
  fontFamily: 'PlusJakartaSans',
  fontSize: 36.0,
  fontWeight: FontWeight.w800,
  letterSpacing: 2.8,
  color: colorScheme.onSurface,
)`,
    composeTextStyle: `MaterialTheme.typography.displayLarge.copy(
  fontFamily = PlusJakartaSans,
  fontSize = 36.sp,
  fontWeight = FontWeight.ExtraBold,
  letterSpacing = 2.8.sp
)`,
    sampleText: 'UNITRO',
  },
  {
    name: 'Headline Medium (Primary Tagline)',
    role: 'Splash screen primary tagline, major section titles.',
    family: 'Plus Jakarta Sans',
    weight: '600 SemiBold',
    sizePx: 18,
    lineHeightPx: 26,
    letterSpacingEm: 0.02,
    flutterTextStyle: `TextStyle(
  fontFamily: 'PlusJakartaSans',
  fontSize: 18.0,
  fontWeight: FontWeight.w600,
  letterSpacing: 0.36,
  color: colorScheme.onSurface,
)`,
    composeTextStyle: `MaterialTheme.typography.headlineMedium.copy(
  fontFamily = PlusJakartaSans,
  fontSize = 18.sp,
  fontWeight = FontWeight.SemiBold
)`,
    sampleText: 'One App. Every Utility.',
  },
  {
    name: 'Title Small (Secondary Tagline)',
    role: 'AI badge label, secondary splash tagline, section subtitles.',
    family: 'Plus Jakarta Sans',
    weight: '700 Bold',
    sizePx: 14,
    lineHeightPx: 20,
    letterSpacingEm: 0.06,
    flutterTextStyle: `TextStyle(
  fontFamily: 'PlusJakartaSans',
  fontSize: 14.0,
  fontWeight: FontWeight.w700,
  letterSpacing: 0.84,
  color: colorScheme.primary,
)`,
    composeTextStyle: `MaterialTheme.typography.titleSmall.copy(
  fontFamily = PlusJakartaSans,
  fontSize = 14.sp,
  fontWeight = FontWeight.Bold
)`,
    sampleText: 'POWERED BY AI',
  },
  {
    name: 'Body Large (Content & Descriptions)',
    role: 'Tool descriptions, AI summarizer output, chat bubbles.',
    family: 'Inter / Roboto Flex',
    weight: '400 Regular',
    sizePx: 16,
    lineHeightPx: 24,
    letterSpacingEm: 0.01,
    flutterTextStyle: `TextStyle(
  fontFamily: 'Inter',
  fontSize: 16.0,
  fontWeight: FontWeight.w400,
  height: 1.5,
  color: colorScheme.onSurfaceVariant,
)`,
    composeTextStyle: `MaterialTheme.typography.bodyLarge.copy(
  fontFamily = Inter,
  fontSize = 16.sp,
  lineHeight = 24.sp
)`,
    sampleText: 'UNITRO intelligently extracts text, converts PDF files to editable Word documents, and summarizes complex reports in seconds.',
  },
  {
    name: 'Label Medium (Buttons & Chips)',
    role: 'M3 Action buttons, floating action buttons, tab bar items.',
    family: 'Plus Jakarta Sans',
    weight: '600 SemiBold',
    sizePx: 14,
    lineHeightPx: 20,
    letterSpacingEm: 0.02,
    flutterTextStyle: `TextStyle(
  fontFamily: 'PlusJakartaSans',
  fontSize: 14.0,
  fontWeight: FontWeight.w600,
  letterSpacing: 0.28,
)`,
    composeTextStyle: `MaterialTheme.typography.labelMedium.copy(
  fontFamily = PlusJakartaSans,
  fontSize = 14.sp,
  fontWeight = FontWeight.SemiBold
)`,
    sampleText: 'Convert PDF to Word',
  },
  {
    name: 'Monospace (OCR & File Data)',
    role: 'OCR scanned text output, hex codes, file metadata, code blocks.',
    family: 'JetBrains Mono',
    weight: '500 Medium',
    sizePx: 13,
    lineHeightPx: 18,
    letterSpacingEm: 0.0,
    flutterTextStyle: `TextStyle(
  fontFamily: 'JetBrainsMono',
  fontSize: 13.0,
  fontWeight: FontWeight.w500,
)`,
    composeTextStyle: `MaterialTheme.typography.bodyMedium.copy(
  fontFamily = JetBrainsMono,
  fontSize = 13.sp
)`,
    sampleText: 'UNITRO_DOC_2026_0725_ENCRYPTED.PDF [4.2 MB]',
  },
];

export const UTILITY_TOOLS: UtilityTool[] = [
  {
    id: 'pdf-tools',
    name: 'PDF Tools & Editor',
    category: 'Document',
    icon: 'FileText',
    description: 'Merge, split, compress, protect, sign, and edit PDF pages with zero loss.',
    badge: 'Core Utility',
    accentColor: '#EF4444',
    gradient: ['#DC2626', '#991B1B'],
  },
  {
    id: 'doc-convert',
    name: 'Document Converter',
    category: 'Document',
    icon: 'ArrowRightLeft',
    description: 'Convert between PDF, Word, Excel, PPT, TXT, EPUB, and HTML instantly.',
    badge: 'Popular',
    accentColor: '#2563EB',
    gradient: ['#2563EB', '#1D4ED8'],
  },
  {
    id: 'word-editor',
    name: 'Word Document Editor',
    category: 'Document',
    icon: 'FileCode',
    description: 'Full-featured DOCX creation, rich text formatting, and real-time collaboration.',
    accentColor: '#3B82F6',
    gradient: ['#1D4ED8', '#1E40AF'],
  },
  {
    id: 'ppt-editor',
    name: 'PPT Presentation Creator',
    category: 'Document',
    icon: 'Presentation',
    description: 'Design slides, apply AI presentation layouts, and export to PDF/PPTX.',
    accentColor: '#F97316',
    gradient: ['#EA580C', '#C2410C'],
  },
  {
    id: 'excel-editor',
    name: 'Excel Sheet & Formulas',
    category: 'Document',
    icon: 'Table',
    description: 'Manage spreadsheets, chart generation, financial formulas, and CSV processing.',
    accentColor: '#10B981',
    gradient: ['#059669', '#047857'],
  },
  {
    id: 'ai-assistant',
    name: 'AI Smart Assistant',
    category: 'AI Intelligence',
    icon: 'Sparkles',
    description: 'Unified AI workspace powered by Gemini to answer, write, and execute tasks.',
    badge: 'AI Core',
    accentColor: '#8B5CF6',
    gradient: ['#7C3AED', '#5B21B6'],
  },
  {
    id: 'ai-chat',
    name: 'AI Document Chat',
    category: 'AI Intelligence',
    icon: 'MessageSquare',
    description: 'Ask questions directly to any PDF, Word doc, or spreadsheet in real-time.',
    badge: 'AI Pro',
    accentColor: '#6366F1',
    gradient: ['#4F46E5', '#3730A3'],
  },
  {
    id: 'pdf-summarizer',
    name: 'PDF AI Summarizer',
    category: 'AI Intelligence',
    icon: 'Zap',
    description: 'Extract executive summaries, bullet points, and key takeaways from 100+ page docs.',
    badge: 'Pro Utility',
    accentColor: '#F59E0B',
    gradient: ['#D97706', '#92400E'],
  },
  {
    id: 'ocr-scanner',
    name: 'OCR Camera Scanner',
    category: 'Media & Scan',
    icon: 'Scan',
    description: 'High-precision optical character recognition from photos, IDs, and paper receipts.',
    badge: 'High Precision',
    accentColor: '#06B6D4',
    gradient: ['#0891B2', '#0E7490'],
  },
  {
    id: 'image-editor',
    name: 'Image Suite & Bkg Remover',
    category: 'Media & Scan',
    icon: 'Image',
    description: 'Crop, enhance, remove background, resize, and apply AI photo filters.',
    accentColor: '#EC4899',
    gradient: ['#DB2777', '#9D174D'],
  },
  {
    id: 'image-convert',
    name: 'Image Converter',
    category: 'Media & Scan',
    icon: 'RefreshCw',
    description: 'Batch convert WEBP, PNG, JPG, HEIC, SVG, and TIFF files effortlessly.',
    accentColor: '#14B8A6',
    gradient: ['#0D9488', '#0F766E'],
  },
  {
    id: 'qr-scanner',
    name: 'QR Scanner & Generator',
    category: 'Media & Scan',
    icon: 'QrCode',
    description: 'Instant camera QR/Barcode scanning and custom styled QR code generation.',
    accentColor: '#A855F7',
    gradient: ['#9333EA', '#6B21A8'],
  },
  {
    id: 'zip-archive',
    name: 'ZIP & Archive Manager',
    category: 'File System',
    icon: 'Archive',
    description: 'Compress, extract ZIP, 7Z, RAR, and encrypted password-protected archives.',
    accentColor: '#64748B',
    gradient: ['#475569', '#334155'],
  },
  {
    id: 'file-manager',
    name: 'Cloud & Local Files',
    category: 'File System',
    icon: 'FolderKanban',
    description: 'Organize, tag, search, and sync files across local storage and cloud providers.',
    accentColor: '#0284C7',
    gradient: ['#0369A1', '#075985'],
  },
  {
    id: 'productivity-workspace',
    name: 'Productivity Workspace',
    category: 'File System',
    icon: 'LayoutDashboard',
    description: 'Centralized dashboard tracking recent projects, quick actions, and automated flows.',
    badge: 'Workspace',
    accentColor: '#F59E0B',
    gradient: ['#B45309', '#78350F'],
  },
];

export const DESIGN_PRINCIPLES: DesignPrinciple[] = [
  {
    title: '1. Absolute Intent & Zero Noise',
    subtitle: 'Minimal & Focused',
    description: 'Every UI element serves a direct functional utility. We avoid unsolicited decorative fluff, redundant hero banners, or crowded secondary sidebars. The user arrives to complete a task in seconds.',
    iconName: 'Compass',
    keyRule: 'Rule: 1 Screen = 1 Primary Goal. Minimum 16px container padding with clear visual hierarchy.',
  },
  {
    title: '2. Executive Luxury & Purpose',
    subtitle: 'Royal Navy, Deep Purple & Gold',
    description: 'Combining Royal Blue (#1E3A8A) for security with Midnight Violet (#4C1D95) for intelligence, elevated by crisp metallic Gold (#F59E0B) highlights that feel premium on Android AMOLED displays.',
    iconName: 'Crown',
    keyRule: 'Rule: Under 12% brightness delta between background and container. Pass WCAG AAA contrast.',
  },
  {
    title: '3. Material 3 Adaptive Precision',
    subtitle: 'Native Android Architecture',
    description: 'Built around Android 14+ Material Design 3 guidelines: 108dp adaptive launcher icon canvas with 72dp viewport safe zone, tonal surface elevations, and dynamic system color compatibility.',
    iconName: 'Smartphone',
    keyRule: 'Rule: Inner Corner Radius = Outer Corner Radius - Padding. Smooth M3 motion curves.',
  },
  {
    title: '4. AI Integration as First-Class Citizen',
    subtitle: 'Intelligent Utilities',
    description: 'AI is not a side widget or a gimmick — it is built directly into the file engine. PDF summarization, OCR scanning, and document generation occur seamlessly at the point of action.',
    iconName: 'Sparkles',
    keyRule: 'Rule: Always provide instant visual feedback during AI inference with cyan pulse indicators.',
  },
  {
    title: '5. Lightning Performance & Privacy',
    subtitle: 'Local First & Trustworthy',
    description: 'Engineered for instant app launch times (under 300ms splash display). Local-first offline capability for file conversions and privacy-critical document editing.',
    iconName: 'ShieldCheck',
    keyRule: 'Rule: Encrypted local storage, offline mode support, zero data harvesting.',
  },
  {
    title: '6. Timeless & Scalable Brand Identity',
    subtitle: 'Unified U Icon Architecture',
    description: 'The bold geometric "U" serves as the single recognizable symbol across app launchers, splash screens, push notifications, watermarks, and Google Play Store feature graphics.',
    iconName: 'Maximize',
    keyRule: 'Rule: The U icon must remain legible and distinct at 16x16px as well as 1024x1024px.',
  },
];
