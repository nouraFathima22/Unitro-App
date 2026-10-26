/**
 * UNITRO AI Language & Intent Detection Engine
 * 
 * Provides instantaneous, invisible detection of:
 * - Tamil script (தமிழ்)
 * - Thanglish / Tanglish (Tamil written in English alphabet)
 * - Mixed Tamil + English (code-mixed technical phrasing)
 * - English
 * 
 * Also classifies conversational vs. heavy document tasks to ensure sub-second response times.
 */

export type DetectedLanguage = 'tamil' | 'thanglish' | 'mixed' | 'english';

export interface MessageStyleAnalysis {
  language: DetectedLanguage;
  isCasual: boolean;
  isShortOrIncomplete: boolean;
  isThanglish: boolean;
  isTamilScript: boolean;
  isMixed: boolean;
  informalMarkers: string[];
}

// Common Thanglish vocabulary & particles for instant local detection
const THANGLISH_WORDS = new Set([
  'vanakkam', 'epdi', 'eppadi', 'iruka', 'irukaanga', 'irukinga', 'irukeenga', 'iruken', 'irukken',
  'enna', 'ennada', 'ethu', 'edhu', 'ithu', 'idhu', 'enga', 'engada', 'inga', 'anga',
  'avan', 'ava', 'avanga', 'namma', 'neenga', 'naan', 'enakku', 'enaku', 'unaku', 'unakku',
  'namakku', 'ethuku', 'edhuku', 'ethukku', 'yen', 'yaen', 'yaar', 'yaaru',
  'pannu', 'pannunga', 'panren', 'panreenga', 'panna', 'mudiyuma', 'mudiyala', 'mudiyum',
  'sollu', 'solunga', 'solungalen', 'kudu', 'kudunga', 'vachiko', 'vaanga', 'ponga',
  'paaru', 'paarunga', 'varuthu', 'varala', 'irukku', 'illai', 'illa', 'illapa',
  'podu', 'eduthu', 'anuppu', 'katu', 'theriyuma', 'theriyala', 'puriyala', 'purinjitha', 'purinjatha',
  'romba', 'konjam', 'seekiram', 'vegama', 'seri', 'sari', 'ama', 'aama',
  'apdi', 'appadi', 'ippadi', 'ipdi', 'nalla', 'nallaa', 'supera', 'semma',
  'machi', 'nanba', 'thala', 'thalaiva', 'mame', 'mama', 'machan', 'machan',
  'pa', 'daa', 'di', 'yaa', 'paa', 'ah', 'aa'
]);

// Words that indicate informal / colloquial style
const INFORMAL_MARKERS = [
  'bro', 'nanba', 'machi', 'thala', 'ji', 'dude', 'buddy', 'boss',
  'da', 'di', 'pa', 'yaa', 'seri', 'sari'
];

/**
 * Detect language and writing style from input text.
 * Completely invisible to the user.
 */
export function detectLanguageAndStyle(rawText: string): MessageStyleAnalysis {
  const text = (rawText || '').trim();
  const lower = text.toLowerCase();

  // 1. Check for Tamil script (Unicode block \u0B80-\u0BFF)
  const tamilCharsMatch = text.match(/[\u0B80-\u0BFF]/g);
  const tamilCharCount = tamilCharsMatch ? tamilCharsMatch.length : 0;
  const englishWordMatches = text.match(/[A-Za-z]{2,}/g) || [];
  const englishWordCount = englishWordMatches.length;

  const isTamilScript = tamilCharCount > 3;

  // 2. Check for Thanglish words and phrases
  // Tokenize words (lowercase, alphanumeric)
  const tokens = lower.split(/[^a-z0-9_]+/).filter(Boolean);
  let thanglishMatchCount = 0;
  const detectedInformal: string[] = [];

  for (const token of tokens) {
    if (THANGLISH_WORDS.has(token)) {
      thanglishMatchCount++;
    }
    // Check for common Thanglish suffix patterns: -la, -ku, -oda, -ah, -aa, -unga, -ra
    if (
      (token.endsWith('la') && token.length > 3) ||
      (token.endsWith('ku') && token.length > 3) ||
      (token.endsWith('ah') && token.length > 3) ||
      (token.endsWith('aa') && token.length > 3) ||
      (token.endsWith('unga') && token.length > 4) ||
      (token.endsWith('pannu') && token.length > 5) ||
      (token.endsWith('iruku') && token.length > 5)
    ) {
      thanglishMatchCount++;
    }

    if (INFORMAL_MARKERS.includes(token)) {
      detectedInformal.push(token);
    }
  }

  // Also check common multi-word Thanglish patterns
  if (
    lower.includes('epdi iruk') ||
    lower.includes('enna pan') ||
    lower.includes('fix pannu') ||
    lower.includes('explain pannu') ||
    lower.includes('help pannu') ||
    lower.includes('kooda') ||
    lower.includes('romba thanks') ||
    lower.includes('super ah') ||
    lower.includes('short ah') ||
    lower.includes('simpler aa') ||
    lower.includes('kudu bro') ||
    lower.includes('solunga bro')
  ) {
    thanglishMatchCount += 2;
  }

  let language: DetectedLanguage = 'english';

  if (isTamilScript) {
    // If predominantly Tamil script with some English technical terms
    if (englishWordCount >= 2 && tamilCharCount > 5) {
      language = 'mixed';
    } else {
      language = 'tamil';
    }
  } else if (thanglishMatchCount >= 1) {
    // If English technical words are heavily present alongside Thanglish verbs/particles
    const techWords = tokens.filter(t => 
      ['code', 'error', 'fix', 'bug', 'function', 'react', 'api', 'report', 'app', 'python', 'database', 'project'].includes(t)
    );
    if (techWords.length >= 1 && thanglishMatchCount >= 1) {
      language = 'mixed';
    } else {
      language = 'thanglish';
    }
  } else {
    language = 'english';
  }

  const isShortOrIncomplete = tokens.length <= 4;
  const isCasual = detectedInformal.length > 0 || isShortOrIncomplete || thanglishMatchCount > 0;

  return {
    language,
    isCasual,
    isShortOrIncomplete,
    isThanglish: language === 'thanglish',
    isTamilScript: language === 'tamil',
    isMixed: language === 'mixed',
    informalMarkers: detectedInformal,
  };
}

/**
 * Rapidly check whether a user message is a casual conversation, general question,
 * quick query, or if it is an explicit multi-page academic report generation task.
 * 
 * Casual queries bypass heavy document processing, OCR, multi-page formatting prompts,
 * giving instantaneous AI responses.
 */
export function isLightweightCasualChat(prompt: string, hasAttachment: boolean, isConfirmingReport: boolean): boolean {
  if (hasAttachment) {
    // Has a file attachment, might need document reading/synthesis
    return false;
  }

  if (isConfirmingReport) {
    // User is confirming synthesis of a previously summarized report
    return false;
  }

  const lower = (prompt || '').toLowerCase().trim();

  // Explicit report synthesis keywords
  const explicitReportTriggers = [
    'generate report', 'create report', 'make report', 'write report', 'draft report',
    'project report', 'seminar report', 'internship report', 'thesis report', 'lab report',
    'ieee paper', 'generate the document', 'full report', 'multipage report',
    'architecture', 'diagram', 'flowchart', 'comparison table', 'add table', 'table add',
    'diagram add', 'chart add', 'add chart', 'add graph', 'visual', 'system architecture',
    'data flow', 'block diagram'
  ];

  for (const trigger of explicitReportTriggers) {
    if (lower.includes(trigger)) {
      return false;
    }
  }

  // If user explicitly asks for "X pages" or "X page" with report context
  if (/\b\d+\s*(page|pages|pg|pgs)\b/i.test(lower) && (lower.includes('report') || lower.includes('project') || lower.includes('doc'))) {
    return false;
  }

  // Everything else is a lightweight chat/query!
  return true;
}

/**
 * Generates an intelligent, conversational fallback response matching the user's
 * detected language (Tamil, Thanglish, Mixed, English) and context.
 */
export function generateAdaptiveFallback(
  userPrompt: string,
  history: { sender: string; text: string }[],
  userName: string = 'Friend'
): string {
  const analysis = detectLanguageAndStyle(userPrompt);
  const lower = (userPrompt || '').toLowerCase().trim();

  // Find last context from previous AI message or user message
  const prevMessages = history.slice(0, -1);
  const lastAiMsg = [...prevMessages].reverse().find(m => m.sender === 'ai')?.text || '';
  const lastUserMsg = [...prevMessages].reverse().find(m => m.sender === 'user')?.text || '';

  // 1. Greetings
  const isGreeting =
    /^(hi|hello|hey|vanakkam|hoi|ola|வணக்கம்|ஹலோ|good\s*(morning|afternoon|evening))\b/i.test(lower) ||
    lower === 'hi' ||
    lower === 'hello' ||
    lower === 'hey' ||
    lower === 'vanakkam' ||
    lower.includes('வணக்கம்');

  if (isGreeting) {
    if (analysis.language === 'tamil') {
      return `வணக்கம் ${userName}! எப்படி இருக்கீங்க? உங்களுக்கு நான் இன்று என்ன உதவி செய்ய வேண்டும்?`;
    }
    if (analysis.language === 'thanglish' || analysis.language === 'mixed') {
      return `Vanakkam bro! 👋 Epdi irukinga? Enna help venum inniku? Edhavathu question irundha kelunga, ready ah iruken!`;
    }
    return `Hello ${userName}! 👋 How can I help you today? Whether you have questions or need assistance with documents or writing, I'm here to help.`;
  }

  // 2. Casual "How are you?" / "Epdi iruka"
  if (
    lower.includes('how are you') ||
    lower.includes('epdi iruka') ||
    lower.includes('epdi irukinga') ||
    lower.includes('eppadi irukkeenga') ||
    lower.includes('எப்படி இருக்கீங்க') ||
    lower.includes('எப்படி இருக்கிறீர்கள்') ||
    lower.includes("what's up") ||
    lower.includes('whats up')
  ) {
    if (analysis.language === 'tamil') {
      return `நான் மிக நன்றாக இருக்கிறேன்! நன்றி. நீங்கள் எப்படி இருக்கிறீர்கள்? என்ன தலைப்பில் நாம் பேசலாம்?`;
    }
    if (analysis.language === 'thanglish' || analysis.language === 'mixed') {
      return `Super ah iruken bro! 😊 Neenga epdi irukinga? Inniku enna task panna porom?`;
    }
    return `I'm doing great, thank you! 😊 How are you? What can I help you with today?`;
  }

  // 3. Short context-dependent commands: "ithu fix pannu", "fix it", "change it"
  if (
    lower.includes('fix pannu') ||
    lower.includes('ithu fix') ||
    lower.includes('idhu fix') ||
    lower.includes('fix it') ||
    lower.includes('sari pannu') ||
    lower.includes('சரி பண்ணு')
  ) {
    if (analysis.language === 'tamil') {
      return `கண்டிப்பாக! நீங்கள் குறிப்பிட்ட முந்தைய விஷயத்தை சரிசெய்கிறேன். கூடுதல் விவரங்கள் தேவைப்பட்டால் சொல்லுங்கள்.`;
    }
    if (analysis.language === 'thanglish' || analysis.language === 'mixed') {
      return `Kandippa bro! Previous context vechu idhula enna issue nu check panni fix panren. Innum konjam specific details irundha kooda sollunga, udane update panren!`;
    }
    return `Sure! I've noted your request to fix this based on our recent conversation. If there are specific requirements you'd like to adjust, let me know!`;
  }

  // 4. "What can you do" / "Enna panna mudiyum"
  if (
    lower.includes('what can you do') ||
    lower.includes('who are you') ||
    lower.includes('enna panna mudiyum') ||
    lower.includes('enna panra') ||
    lower.includes('என்ன செய்ய முடியும்')
  ) {
    if (analysis.language === 'tamil') {
      return `நான் UNITRO AI உதவியாளர்! என்னால் செய்யக்கூடியவை:
1. **உரையாடல் & சந்தேகங்கள்**: உங்கள் கேள்விகளுக்கு உடனுக்குடன் பதிலளிப்பேன்.
2. **ஆவணங்கள் & அறிக்கைகள்**: கல்லூரி ப்ராஜெக்ட் ரிப்போர்ட், ஆய்வு கட்டுரைகள் Word (.docx) மற்றும் PDF வடிவில் உருவாக்குவேன்.
3. **தமிழ் & தங்கிலீஷ் ஆதரவு**: தமிழ் மற்றும் Tanglish உரையாடல்களை முழுமையாகப் புரிந்து கொள்வேன்.
4. **எழுத்து உதவி**: சுருக்கம் (Summary), இலக்கண திருத்தம், மறுஎழுத்து (Paraphrasing).

உங்களுக்கு என்ன உதவி தேவை?`;
    }
    if (analysis.language === 'thanglish' || analysis.language === 'mixed') {
      return `Naan dhaan UNITRO AI bro! Ennala idhellam panna mudiyum:
1. **Fast Chat & Doubts**: Simple questions, coding doubts, general concepts ku fast ah answer kudupen.
2. **Tamil & Thanglish Support**: Neenga Thanglish la sonnalum purinjukitu athula reply pannuven.
3. **Academic & Project Reports**: College project reports, seminar docs export panlaam (.docx & .pdf).
4. **Writing & Summarizing**: Text short panna, grammar fix panna, rewrite panna help panren.

Bro, ungalukku ipo enna venum? Sollunga!`;
    }
    return `I am UNITRO AI, your intelligent assistant and document specialist! Here is what I can do:
1. **Conversational Assistance**: Instant answers to coding, academic, and general queries.
2. **Multi-Language Understanding**: Natural fluency in English, Tamil, and Thanglish.
3. **Academic & Technical Reports**: Generate publication-standard documents downloadable as Word (.docx) and PDF.
4. **Text Polish & Synthesis**: Rewrite, summarize, and refine text.

How can I assist you right now?`;
  }

  // 5. Thanks / Appreciation
  if (
    lower.includes('thanks') ||
    lower.includes('nandri') ||
    lower.includes('நன்றி') ||
    lower.includes('super bro') ||
    lower.includes('semma') ||
    lower.includes('thank you')
  ) {
    if (analysis.language === 'tamil') {
      return `மிக்க மகிழ்ச்சி! எப்போது உதவி தேவைப்பட்டாலும் கேளுங்கள்.`;
    }
    if (analysis.language === 'thanglish' || analysis.language === 'mixed') {
      return `You're most welcome bro! 😊 Vera edhavathu help venumna eppo vena kelunga!`;
    }
    return `You're very welcome! Let me know whenever you need any further help!`;
  }

  // 6. Generic conversational fallback
  if (analysis.language === 'tamil') {
    return `நீங்கள் கேட்ட "${userPrompt.slice(0, 60)}" என்பதைப் புரிந்து கொண்டேன். இதுபற்றி மேலும் விரிவாக விளக்கவா அல்லது குறிப்புகள் தரவா?`;
  }
  if (analysis.language === 'thanglish' || analysis.language === 'mixed') {
    return `Got it bro! Neenga sonna "${userPrompt.slice(0, 60)}" pathi understand pannikiten. Idhula ungalukku specific ah enna venum nu sonningana, udane clear ah explain panren!`;
  }
  return `I understand! Regarding "${userPrompt.slice(0, 60)}", I am here to help. Feel free to ask more details or let me know what you'd like to do next!`;
}

