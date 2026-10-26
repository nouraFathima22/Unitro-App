/**
 * UNITRO Chat Title Analyzer
 *
 * Automatically analyzes the complete conversation to determine its main topic / purpose.
 * Replaces generic titles (e.g. "I want to make a report", "Hi bro", "New Chat") with short,
 * meaningful, title-cased titles (strictly 2–4 words).
 *
 * Examples:
 * - Report on Data Analytics -> "Data Analytics"
 * - PDF conversion discussion -> "PDF to Word"
 * - App development discussion -> "UNITRO App Development"
 * - Resume discussion -> "Resume Creation"
 *
 * Automatically upgrades title as the conversation develops and the main topic becomes clearer.
 */

export interface ChatMessageLike {
  sender: 'user' | 'ai';
  text: string;
  attachments?: any[];
  linkedFile?: any;
}

export interface LinkedFileLike {
  name: string;
  category?: string;
}

// Check if a title is generic or unhelpful
export function isGenericTitle(title: string | undefined | null): boolean {
  if (!title) return true;
  const t = title.trim().toLowerCase();

  // Standard placeholders
  if (
    t === 'new chat' ||
    t === 'conversation' ||
    t === 'untitled' ||
    t === 'untitled conversation' ||
    t === 'academic report' ||
    t === 'general discussion' ||
    t === 'new conversation' ||
    t === 'chat' ||
    t === 'untitled chat' ||
    t.startsWith('conversation') ||
    t.startsWith('chat_')
  ) {
    return true;
  }

  // Generic conversational starters or raw first user messages
  const genericPatterns = [
    /^hi\b/i,
    /^hello\b/i,
    /^hey\b/i,
    /^bro\b/i,
    /^hi bro\b/i,
    /^hey bro\b/i,
    /^vanakkam\b/i,
    /^namaste\b/i,
    /^i want\b/i,
    /^i need\b/i,
    /^can you\b/i,
    /^could you\b/i,
    /^please\b/i,
    /^help me\b/i,
    /^make a report\b/i,
    /^create a report\b/i,
    /^generate a report\b/i,
    /^write a report\b/i,
    /^i want to make a report\b/i,
    /^how to\b/i,
    /^what is\b/i,
    /^tell me\b/i,
    /^give me\b/i,
    /^test\b/i,
    /^testing\b/i,
  ];

  return genericPatterns.some((p) => p.test(t));
}

// Convert string to clean Title Case
function toTitleCase(str: string): string {
  const acronyms = new Set([
    'PDF', 'DOCX', 'DOC', 'AI', 'IoT', 'API', 'UI', 'UX', 'ML', 'ATS', 'CV',
    'UNITRO', 'SQL', 'GCP', 'AWS', 'JSON', 'HTML', 'CSS', 'RAM', 'CPU', 'APK',
    'PNG', 'JPG', 'JPEG', 'ZIP', 'RAR', '7Z', 'TAR', 'RFID', 'GPS', 'AES', 'LLM'
  ]);

  const minorWords = new Set(['to', 'for', 'and', 'in', 'on', 'of', 'at', 'by', 'with', 'a', 'an', 'the']);

  const words = str.trim().split(/\s+/);
  return words
    .map((w, index) => {
      const clean = w.replace(/[^a-zA-Z0-9]/g, '');
      const upper = clean.toUpperCase();
      if (acronyms.has(upper)) {
        return upper === 'IOT' ? 'IoT' : upper;
      }
      const lower = clean.toLowerCase();
      if (index > 0 && minorWords.has(lower)) {
        return lower;
      }
      return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
    })
    .filter(Boolean)
    .join(' ');
}

// Ensure length is strictly 2–4 words
function formatShortTitle(title: string): string {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'General Discussion';

  // If 1 word, pair with a meaningful context noun
  if (words.length === 1) {
    const w = words[0].toLowerCase();
    if (w.includes('resume') || w.includes('cv')) return 'Resume Creation';
    if (w.includes('report')) return 'Academic Report';
    if (w.includes('app') || w.includes('unitro')) return 'UNITRO App Development';
    if (w.includes('pdf')) return 'PDF Document';
    if (w.includes('design')) return 'UI Design System';
    if (w.includes('data')) return 'Data Analytics';
    return toTitleCase(`${words[0]} Overview`);
  }

  // If 2 to 4 words, keep as is
  if (words.length <= 4) {
    return toTitleCase(words.join(' '));
  }

  // If > 4 words, pick the most impactful 2-4 words
  // First, strip trailing redundant words like 'Report', 'Overview', 'Project' if too long
  let filtered = words.filter((w) => !/^(the|a|an|comprehensive|detailed|complete|full)$/i.test(w));
  if (filtered.length > 4) {
    filtered = filtered.slice(0, 4);
  }
  return toTitleCase(filtered.join(' '));
}

interface ScoredTitle {
  title: string;
  score: number; // 0 (vague) to 100 (exact authoritative topic)
}

/**
 * Automatically analyze the complete conversation and identify its main topic/purpose.
 */
export function analyzeConversationTitle(
  messages: ChatMessageLike[],
  linkedFiles?: LinkedFileLike[],
  currentTitle?: string
): string {
  const candidateScores: ScoredTitle[] = [];

  // If existing title is already specific and non-generic, keep it as candidate
  if (currentTitle && !isGenericTitle(currentTitle)) {
    const wordCount = currentTitle.trim().split(/\s+/).length;
    if (wordCount >= 2 && wordCount <= 4) {
      candidateScores.push({ title: currentTitle.trim(), score: 60 });
    }
  }

  const userMessages = (messages || []).filter((m) => m.sender === 'user');
  const allMessagesText = (messages || []).map((m) => m.text || '').join('\n');
  const userTextCombined = userMessages.map((m) => m.text || '').join('\n');
  const fullTextLower = allMessagesText.toLowerCase();

  // 1. Check generated documents or academic reports inside AI messages (Authoritative Topic)
  for (const msg of messages || []) {
    if (msg.sender === 'ai' && msg.text) {
      // Look for main H1 heading: # Title or # Title: Subtitle
      const headingMatch = msg.text.match(/^#\s+([^\n\r]+)/m);
      if (headingMatch && headingMatch[1]) {
        let cleanHead = headingMatch[1].replace(/[*_#`]/g, '').trim();
        // Remove prefixes like "Internship Report on", "A Study on"
        cleanHead = cleanHead
          .replace(/^(internship report on|project report on|comprehensive report on|study on|a study on|report on)\s+/i, '')
          .replace(/^(academic report:|report:|project:)\s+/i, '')
          .replace(/\s+(internship report|project report|comprehensive report|final report)$/i, '')
          .trim();

        // Check if it's a specific domain
        if (cleanHead.toLowerCase().includes('data analytics')) {
          candidateScores.push({ title: 'Data Analytics', score: 98 });
        } else if (cleanHead.toLowerCase().includes('iot smart agriculture') || (cleanHead.toLowerCase().includes('iot') && cleanHead.toLowerCase().includes('agriculture'))) {
          candidateScores.push({ title: 'IoT Smart Agriculture', score: 98 });
        } else if (cleanHead.toLowerCase().includes('autonomous edge computing')) {
          candidateScores.push({ title: 'Autonomous Edge Computing', score: 98 });
        } else if (cleanHead.length > 2) {
          const shortTitle = formatShortTitle(cleanHead);
          candidateScores.push({ title: shortTitle, score: 92 });
        }
      }
    }
  }

  // 2. Specific Topic & Purpose Signature Rules across the conversation
  // --- PDF & File Tools ---
  if (
    fullTextLower.includes('pdf to word') ||
    fullTextLower.includes('convert pdf to word') ||
    fullTextLower.includes('pdf to docx') ||
    fullTextLower.includes('convert pdf to docx')
  ) {
    candidateScores.push({ title: 'PDF to Word', score: 95 });
  } else if (
    fullTextLower.includes('word to pdf') ||
    fullTextLower.includes('convert word to pdf') ||
    fullTextLower.includes('docx to pdf') ||
    fullTextLower.includes('convert docx to pdf')
  ) {
    candidateScores.push({ title: 'Word to PDF', score: 95 });
  } else if (
    fullTextLower.includes('image to pdf') ||
    fullTextLower.includes('jpg to pdf') ||
    fullTextLower.includes('png to pdf') ||
    fullTextLower.includes('photos to pdf')
  ) {
    candidateScores.push({ title: 'Image to PDF', score: 95 });
  } else if (fullTextLower.includes('merge pdf') || fullTextLower.includes('combine pdf')) {
    candidateScores.push({ title: 'PDF Merge', score: 95 });
  } else if (fullTextLower.includes('split pdf') || fullTextLower.includes('extract pdf pages')) {
    candidateScores.push({ title: 'PDF Split', score: 95 });
  } else if (fullTextLower.includes('page numbers') || fullTextLower.includes('number pdf') || fullTextLower.includes('pdf numbering')) {
    candidateScores.push({ title: 'PDF Page Numbers', score: 95 });
  } else if (fullTextLower.includes('pdf margin') || fullTextLower.includes('pdf border') || fullTextLower.includes('page margin')) {
    candidateScores.push({ title: 'PDF Page Margins', score: 95 });
  } else if (fullTextLower.includes('compress pdf') || fullTextLower.includes('reduce pdf')) {
    candidateScores.push({ title: 'PDF Compression', score: 95 });
  } else if (fullTextLower.includes('extract zip') || fullTextLower.includes('unzip') || fullTextLower.includes('extract rar') || fullTextLower.includes('extract 7z')) {
    candidateScores.push({ title: 'Archive Extraction', score: 95 });
  } else if (fullTextLower.includes('create zip') || fullTextLower.includes('zip folder') || fullTextLower.includes('zip archive')) {
    candidateScores.push({ title: 'ZIP Archive', score: 95 });
  } else if (fullTextLower.includes('png to jpg') || fullTextLower.includes('jpg to png')) {
    candidateScores.push({ title: 'Image Converter', score: 95 });
  }

  // --- App & Software Development ---
  if (
    fullTextLower.includes('unitro app') ||
    fullTextLower.includes('unitro development') ||
    fullTextLower.includes('unitro android') ||
    fullTextLower.includes('unitro feature') ||
    (fullTextLower.includes('unitro') && (fullTextLower.includes('app') || fullTextLower.includes('develop') || fullTextLower.includes('code') || fullTextLower.includes('bug') || fullTextLower.includes('ui')))
  ) {
    candidateScores.push({ title: 'UNITRO App Development', score: 96 });
  } else if (fullTextLower.includes('mobile app') || fullTextLower.includes('android app') || fullTextLower.includes('flutter') || fullTextLower.includes('react native')) {
    candidateScores.push({ title: 'Mobile App Development', score: 90 });
  } else if (fullTextLower.includes('react') || fullTextLower.includes('next.js') || fullTextLower.includes('frontend')) {
    candidateScores.push({ title: 'React Development', score: 88 });
  } else if (fullTextLower.includes('database') || fullTextLower.includes('firestore') || fullTextLower.includes('postgresql') || fullTextLower.includes('schema')) {
    candidateScores.push({ title: 'Database Design', score: 88 });
  } else if (fullTextLower.includes('api integration') || fullTextLower.includes('rest api') || fullTextLower.includes('backend service')) {
    candidateScores.push({ title: 'API Integration', score: 88 });
  }

  // --- Career & Professional ---
  if (
    fullTextLower.includes('resume') ||
    fullTextLower.includes('curriculum vitae') ||
    fullTextLower.includes('make a resume') ||
    fullTextLower.includes('create resume') ||
    fullTextLower.includes('ats resume') ||
    fullTextLower.includes('cv creation')
  ) {
    candidateScores.push({ title: 'Resume Creation', score: 95 });
  } else if (fullTextLower.includes('cover letter') || fullTextLower.includes('job application letter')) {
    candidateScores.push({ title: 'Cover Letter', score: 92 });
  } else if (fullTextLower.includes('portfolio') || fullTextLower.includes('showcase project')) {
    candidateScores.push({ title: 'Portfolio Design', score: 90 });
  } else if (fullTextLower.includes('interview prep') || fullTextLower.includes('interview question')) {
    candidateScores.push({ title: 'Interview Preparation', score: 90 });
  }

  // --- Academic & Technical Domains ---
  if (
    fullTextLower.includes('data analytics') ||
    fullTextLower.includes('business analytics') ||
    fullTextLower.includes('big data analytics') ||
    (fullTextLower.includes('toptech') && fullTextLower.includes('data'))
  ) {
    candidateScores.push({ title: 'Data Analytics', score: 96 });
  } else if (
    fullTextLower.includes('iot smart agriculture') ||
    fullTextLower.includes('smart agriculture') ||
    (fullTextLower.includes('iot') && fullTextLower.includes('agriculture'))
  ) {
    candidateScores.push({ title: 'IoT Smart Agriculture', score: 96 });
  } else if (fullTextLower.includes('autonomous edge') || fullTextLower.includes('edge computing')) {
    candidateScores.push({ title: 'Autonomous Edge Computing', score: 94 });
  } else if (fullTextLower.includes('machine learning') || fullTextLower.includes('deep learning') || fullTextLower.includes('neural network')) {
    candidateScores.push({ title: 'Machine Learning', score: 92 });
  } else if (fullTextLower.includes('artificial intelligence') || fullTextLower.includes('generative ai')) {
    candidateScores.push({ title: 'Artificial Intelligence', score: 90 });
  } else if (fullTextLower.includes('cybersecurity') || fullTextLower.includes('network security') || fullTextLower.includes('penetration testing')) {
    candidateScores.push({ title: 'Cybersecurity Architecture', score: 92 });
  } else if (fullTextLower.includes('cloud computing') || fullTextLower.includes('cloud architecture') || fullTextLower.includes('devops')) {
    candidateScores.push({ title: 'Cloud Computing', score: 92 });
  } else if (fullTextLower.includes('blockchain') || fullTextLower.includes('smart contract') || fullTextLower.includes('web3')) {
    candidateScores.push({ title: 'Blockchain Technology', score: 92 });
  } else if (fullTextLower.includes('renewable energy') || fullTextLower.includes('solar energy') || fullTextLower.includes('solar power')) {
    candidateScores.push({ title: 'Renewable Energy', score: 92 });
  } else if (fullTextLower.includes('supply chain') || fullTextLower.includes('logistics management')) {
    candidateScores.push({ title: 'Supply Chain Systems', score: 90 });
  } else if (fullTextLower.includes('digital marketing') || fullTextLower.includes('social media marketing')) {
    candidateScores.push({ title: 'Digital Marketing', score: 90 });
  } else if (fullTextLower.includes('financial analysis') || fullTextLower.includes('fintech') || fullTextLower.includes('stock analysis')) {
    candidateScores.push({ title: 'Financial Analysis', score: 90 });
  }

  // 3. Extract core noun phrase / subject from user prompts if not matched yet
  for (const uMsg of userMessages) {
    const raw = uMsg.text || '';
    if (!raw.trim()) continue;

    // Clean conversational fluff from start
    let cleaned = raw
      .replace(/[\n\r]+/g, ' ')
      // Remove greetings
      .replace(/^(hi|hello|hey|bro|vanakkam|namaste|good morning|good afternoon|dear|sir|ma'am|please)\b\s*/gi, '')
      .replace(/^(can you help me with|can you please help me with|can you prepare|can you generate|can you write|can you create|can you make)\b\s*/gi, '')
      .replace(/^(i want to make a report on|i want to make a report about|i want to create a report on|i want to generate a report on|i want to write a report on|i want a report on|i need a report on|i want a report about|i need a report about)\b\s*/gi, '')
      .replace(/^(i want to|i want|i need to|i need|make a|create a|generate a|write a|prepare a|give me a|give me)\b\s*/gi, '')
      .replace(/^(report on|report about|report for|discussion on|discussion about|questions on|help with)\b\s*/gi, '')
      // Remove page counts: e.g. "2 page", "28 pages", "5 page report"
      .replace(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twenty|twenty-eight)\s*(page|pages|pg|pgs)\s*(report|document)?\b/gi, '')
      // Remove redundant academic prefixes
      .replace(/^(internship report for|internship report on|project report on|project report for|academic report on)\b\s*/gi, '')
      .trim();

    // Check if cleaned has substantive content
    if (cleaned.length >= 3) {
      // If prompt was like "IoT Smart Agriculture", cleaned will be "IoT Smart Agriculture"
      // Check if it's not a generic message
      if (!isGenericTitle(cleaned)) {
        // Strip trailing punctuation
        cleaned = cleaned.replace(/[?.!,:;]+$/, '').trim();
        const short = formatShortTitle(cleaned);
        const wCount = short.split(/\s+/).length;
        if (wCount >= 2 && wCount <= 4) {
          candidateScores.push({ title: short, score: 82 });
        }
      }
    }
  }

  // 4. Check attached or linked files (e.g., Data_Analytics_Toptech.docx -> "Data Analytics")
  if (linkedFiles && linkedFiles.length > 0) {
    for (const f of linkedFiles) {
      if (f.name) {
        const base = f.name.replace(/\.[a-zA-Z0-9]+$/, '').replace(/[_-]+/g, ' ').trim();
        if (!isGenericTitle(base)) {
          const short = formatShortTitle(base);
          candidateScores.push({ title: short, score: 75 });
        }
      }
    }
  }

  // 5. Select the highest scoring title candidate
  if (candidateScores.length > 0) {
    // Sort descending by score
    candidateScores.sort((a, b) => b.score - a.score);
    const best = candidateScores[0];
    if (best.score >= 50) {
      return best.title;
    }
  }

  // Fallback if conversation is completely empty or strictly greetings with no topic yet
  if (userMessages.length === 0) {
    return 'New Conversation';
  }

  // If user only sent a single greeting like "Hi bro", keep title as "General Discussion"
  // until the conversation develops and the main topic becomes clearer
  return 'General Discussion';
}

/**
 * Sanitizes and upgrades a saved chat session's title if it has a generic title.
 * Used when loading chat history or displaying in the drawer.
 */
export function sanitizeChatTitle(
  currentTitle: string | undefined | null,
  messages?: ChatMessageLike[],
  linkedFiles?: LinkedFileLike[]
): string {
  // If title is generic or needs analysis:
  if (isGenericTitle(currentTitle)) {
    if (messages && messages.length > 0) {
      return analyzeConversationTitle(messages, linkedFiles, currentTitle);
    }
    return 'General Discussion';
  }

  // If current title is valid, check if conversation reveals an authoritative higher topic
  if (messages && messages.length > 0) {
    const analyzed = analyzeConversationTitle(messages, linkedFiles, currentTitle);
    if (analyzed && !isGenericTitle(analyzed) && analyzed !== 'General Discussion') {
      return analyzed;
    }
  }

  return currentTitle ? formatShortTitle(currentTitle) : 'General Discussion';
}
