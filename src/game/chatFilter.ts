export type EmoteType =
  | 'laugh'
  | 'surprise'
  | 'wave'
  | 'dance'
  | 'clap'
  | 'cry'
  | 'chicken'
  | 'nagin'
  | 'banana_slip'
  | 'selfie'
  | 'robot'
  | 'tease';

export type ReportReason =
  | 'inappropriate_chat'
  | 'harassment'
  | 'spam'
  | 'cheating'
  | 'other';

export const MAX_CHAT_LENGTH = 140;
export const MAX_REPORT_DETAILS_LENGTH = 120;

export interface QuickChatOption {
  id: string;
  text: string;
}

export const QUICK_CHAT_MESSAGES: QuickChatOption[] = [
  { id: 'come_find_me', text: 'Come find me!' },
  { id: 'where_are_you', text: 'Where are you?' },
  { id: 'lets_play', text: "Let's play!" },
  { id: 'found_someone', text: 'I found someone!' },
  { id: 'wait_for_me', text: 'Wait for me!' },
  { id: 'good_spot', text: 'Nice hiding spot!' },
];

export interface EmoteDefinition {
  id: EmoteType;
  label: string;
  icon: string;
  bubbleText: string;
  chatAction: string;
  category?: 'classic' | 'funny';
}

export interface LevelSignatureGesture {
  levelId: number;
  emote: EmoteType;
  label: string;
  icon: string;
  bubbleText: string;
  chatAction: string;
}

export const EMOTE_DEFINITIONS: EmoteDefinition[] = [
  {
    id: 'laugh',
    label: 'Laugh',
    icon: '😂',
    bubbleText: '😂 Ha ha ha!',
    chatAction: 'is laughing 😂',
    category: 'classic',
  },
  {
    id: 'surprise',
    label: 'Surprised',
    icon: '😮',
    bubbleText: '😮 Arre waah!',
    chatAction: 'looks surprised 😮',
    category: 'classic',
  },
  {
    id: 'wave',
    label: 'Wave',
    icon: '👋',
    bubbleText: '👋 Hello!',
    chatAction: 'waved 👋',
    category: 'classic',
  },
  {
    id: 'dance',
    label: 'Dance',
    icon: '💃',
    bubbleText: '💃 Dancing!',
    chatAction: 'started dancing 💃',
    category: 'classic',
  },
  {
    id: 'clap',
    label: 'Clap',
    icon: '👏',
    bubbleText: '👏 Wah wah!',
    chatAction: 'is clapping 👏',
    category: 'classic',
  },
  {
    id: 'cry',
    label: 'Cry',
    icon: '😭',
    bubbleText: '😭 Oh no!',
    chatAction: 'is crying 😭',
    category: 'classic',
  },
  {
    id: 'chicken',
    label: 'Chicken',
    icon: '🐔',
    bubbleText: '🐔 Bawk bawk!',
    chatAction: 'did the chicken flap 🐔',
    category: 'funny',
  },
  {
    id: 'nagin',
    label: 'Nagin',
    icon: '🐍',
    bubbleText: '🐍 Been bajao!',
    chatAction: 'did the Nagin dance 🐍',
    category: 'funny',
  },
  {
    id: 'banana_slip',
    label: 'Slip!',
    icon: '🍌',
    bubbleText: '🍌 Whoa-oa-oa!',
    chatAction: 'slipped comically 🍌',
    category: 'funny',
  },
  {
    id: 'selfie',
    label: 'Selfie',
    icon: '🤳',
    bubbleText: '🤳 Cheese! *click*',
    chatAction: 'struck a funny selfie pose 🤳',
    category: 'funny',
  },
  {
    id: 'robot',
    label: 'Robot',
    icon: '🤖',
    bubbleText: '🤖 Beep boop!',
    chatAction: 'went full robot mode 🤖',
    category: 'funny',
  },
  {
    id: 'tease',
    label: 'Tease',
    icon: '😜',
    bubbleText: '😜 Catch me!',
    chatAction: 'did a cheeky peek-a-boo 😜',
    category: 'funny',
  },
];

export const FUNNY_EMOTE_DEFINITIONS: EmoteDefinition[] =
  EMOTE_DEFINITIONS.filter((e) => e.category === 'funny');

export const CLASSIC_EMOTE_DEFINITIONS: EmoteDefinition[] =
  EMOTE_DEFINITIONS.filter((e) => e.category !== 'funny');

/**
 * Every level (1–30) has its own themed Signature Funny Gesture!
 * Players can trigger it from the top of the gesture tray, and ambient NPCs
 * also spontaneously perform their level's signature comedy move.
 */
export const LEVEL_SIGNATURE_GESTURES: Record<number, LevelSignatureGesture> = {
  1: { levelId: 1, emote: 'chicken', label: 'Gully Murga Flap', icon: '🐔', bubbleText: '🐔 Kukdoo-koo gully!', chatAction: 'did the Gully Murga Flap 🐔' },
  2: { levelId: 2, emote: 'banana_slip', label: 'Mango Peel Slip', icon: '🥭', bubbleText: '🥭 Slipped on an aam!', chatAction: 'slipped on a mango peel 🥭' },
  3: { levelId: 3, emote: 'nagin', label: 'Bazaar Nagin', icon: '🐍', bubbleText: '🐍 Bazaar Nagin!', chatAction: 'broke into the Bazaar Nagin 🐍' },
  4: { levelId: 4, emote: 'robot', label: 'PT Drill Robot', icon: '🤖', bubbleText: '🤖 Left-right PT drill!', chatAction: 'marched like a PT drill robot 🤖' },
  5: { levelId: 5, emote: 'tease', label: 'Haveli Peek-a-Boo', icon: '😜', bubbleText: '😜 Dhappa from haveli!', chatAction: 'did a Haveli Peek-a-Boo 😜' },
  6: { levelId: 6, emote: 'banana_slip', label: 'Puddle Splash Slip', icon: '🌧️', bubbleText: '🌧️ Whoa! Slippery!', chatAction: 'slipped in a monsoon puddle 🌧️' },
  7: { levelId: 7, emote: 'selfie', label: 'Ghat Sunset Selfie', icon: '🤳', bubbleText: '🤳 Riverside pose!', chatAction: 'took a Ghat Sunset Selfie 🤳' },
  8: { levelId: 8, emote: 'nagin', label: 'Mela Dhol Nagin', icon: '🐍', bubbleText: '🐍 Dhol pe Nagin!', chatAction: 'did the Mela Dhol Nagin 🐍' },
  9: { levelId: 9, emote: 'tease', label: 'Fort Watch Tease', icon: '😜', bubbleText: '😜 Catch me on the fort!', chatAction: 'teased from the Old Fort 😜' },
  10: { levelId: 10, emote: 'chicken', label: 'Train Chase Flap', icon: '🚂', bubbleText: '🚂 Wait for the train!', chatAction: 'flapped chasing the train 🚂' },
  11: { levelId: 11, emote: 'nagin', label: 'Harvest Bhangra', icon: '🌾', bubbleText: '🌾 Balle harvest!', chatAction: 'danced in the harvest fields 🌾' },
  12: { levelId: 12, emote: 'banana_slip', label: 'Muddy Bank Slip', icon: '🦆', bubbleText: '🦆 Careful, muddy!', chatAction: 'wobbled by the village pond 🦆' },
  13: { levelId: 13, emote: 'selfie', label: 'Royal Palace Pose', icon: '👑', bubbleText: '👑 Royal selfie!', chatAction: 'struck a Royal Palace pose 👑' },
  14: { levelId: 14, emote: 'robot', label: 'Mela Wind-Up Toy', icon: '🎪', bubbleText: '🎪 Wind-up Mela toy!', chatAction: 'danced like a Mela toy robot 🎪' },
  15: { levelId: 15, emote: 'banana_slip', label: 'Ice Patch Slip', icon: '❄️', bubbleText: '❄️ Whoa! Icy slide!', chatAction: 'slid on a Himalayan ice patch ❄️' },
  16: { levelId: 16, emote: 'selfie', label: 'Monument Selfie', icon: '📸', bubbleText: '📸 Statue selfie!', chatAction: 'snapped a Statue of Unity selfie 📸' },
  17: { levelId: 17, emote: 'chicken', label: 'Sixer Duck Walk', icon: '🏏', bubbleText: '🏏 Duck walk celebration!', chatAction: 'did the Cricket Duck Walk 🏏' },
  18: { levelId: 18, emote: 'selfie', label: 'Kartavya Selfie', icon: '🤳', bubbleText: '🤳 India Gate pose!', chatAction: 'posed at India Gate 🤳' },
  19: { levelId: 19, emote: 'banana_slip', label: 'Luggage Belt Slip', icon: '🧳', bubbleText: '🧳 Belt wobble!', chatAction: 'wobbled on the luggage belt 🧳' },
  20: { levelId: 20, emote: 'nagin', label: 'Shaadi Nagin', icon: '🎺', bubbleText: '🎺 Shaadi Nagin dance!', chatAction: 'stole the show with Shaadi Nagin 🎺' },
  21: { levelId: 21, emote: 'robot', label: 'Mannequin Freeze', icon: '🛍️', bubbleText: '🛍️ I am a mannequin!', chatAction: 'froze like a mall mannequin 🛍️' },
  22: { levelId: 22, emote: 'chicken', label: 'Beach Crab Flap', icon: '🦀', bubbleText: '🦀 Crab walk!', chatAction: 'did the Beach Crab Walk 🦀' },
  23: { levelId: 23, emote: 'robot', label: '404 Bug Robot', icon: '💻', bubbleText: '💻 404 Dance Found!', chatAction: 'glitched into 404 Robot Mode 💻' },
  24: { levelId: 24, emote: 'tease', label: 'Coaster Tease', icon: '🎢', bubbleText: '🎢 Woo-hoo catch me!', chatAction: 'did a cheeky coaster tease 🎢' },
  25: { levelId: 25, emote: 'banana_slip', label: 'Aisle 5 Slip', icon: '🛒', bubbleText: '🛒 Clean-up aisle 5!', chatAction: 'slipped in Super Hypermarket 🛒' },
  26: { levelId: 26, emote: 'selfie', label: 'Eiffel Pinch Pose', icon: '🗼', bubbleText: '🗼 Pinching the tower!', chatAction: 'did the Eiffel Tower pinch pose 🗼' },
  27: { levelId: 27, emote: 'chicken', label: 'Harbour Seagull', icon: '🕊️', bubbleText: '🕊️ Harbour seagull!', chatAction: 'flapped like a Sydney seagull 🕊️' },
  28: { levelId: 28, emote: 'selfie', label: 'Sky-High Selfie', icon: '🏙️', bubbleText: '🏙️ Top of the world!', chatAction: 'took a Burj Khalifa sky selfie 🏙️' },
  29: { levelId: 29, emote: 'tease', label: 'Carnival Tease', icon: '🎭', bubbleText: '🎭 Venetian carnival!', chatAction: 'did a Venetian Carnival tease 🎭' },
  30: { levelId: 30, emote: 'robot', label: 'Shibuya Cyber Bot', icon: '🤖', bubbleText: '🤖 Tokyo cyber dance!', chatAction: 'danced like a Shibuya Cyber Bot 🤖' },
};

export function getLevelSignatureGesture(levelId: number): LevelSignatureGesture {
  return LEVEL_SIGNATURE_GESTURES[levelId] ?? LEVEL_SIGNATURE_GESTURES[1];
}

export const ALLOWED_EMOTES = new Set<EmoteType>(
  EMOTE_DEFINITIONS.map((e) => e.id),
);

export const REPORT_REASON_OPTIONS: Array<{ id: ReportReason; label: string }> =
  [
    { id: 'inappropriate_chat', label: 'Bad language / Inappropriate chat' },
    { id: 'harassment', label: 'Harassment or bullying' },
    { id: 'spam', label: 'Spamming messages or emotes' },
    { id: 'cheating', label: 'Unfair play / Glitching' },
    { id: 'other', label: 'Other issue' },
  ];

export const ALLOWED_REPORT_REASONS = new Set<ReportReason>(
  REPORT_REASON_OPTIONS.map((r) => r.id),
);

export function getEmoteDefinition(id: EmoteType): EmoteDefinition {
  return (
    EMOTE_DEFINITIONS.find((e) => e.id === id) ?? EMOTE_DEFINITIONS[0]
  );
}

// Basic family-friendly profanity & abusive-word filter list (English + common Hinglish)
const BLOCKED_TERMS: string[] = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'dick',
  'pussy',
  'cunt',
  'slut',
  'whore',
  'faggot',
  'nigger',
  'retard',
  'moron',
  'idiot',
  'stupid',
  'dumbass',
  'bullshit',
  'motherfucker',
  'madarchod',
  'behenchod',
  'bhenchod',
  'chutiya',
  'chutiye',
  'bhosdike',
  'bhosdi',
  'gandu',
  'harami',
  'kamina',
  'kamine',
  'kutta',
  'kutte',
  'kutti',
  'saala',
  'saale',
  'randi',
  'mc',
  'bc',
  'bkl',
  'mkc',
  'kill yourself',
  'kys',
];

function normalizeToken(word: string): string {
  return word
    .toLowerCase()
    .replace(/[@4]/g, 'a')
    .replace(/[3]/g, 'e')
    .replace(/[1!|]/g, 'i')
    .replace(/[0]/g, 'o')
    .replace(/[$5]/g, 's')
    .replace(/[7]/g, 't')
    .replace(/[^a-z]/g, '')
    .replace(/(.)\1{2,}/g, '$1$1');
}

const SINGLE_WORD_BLOCKSET = new Set(
  BLOCKED_TERMS.filter((t) => !t.includes(' ')),
);
const PHRASE_BLOCKLIST = BLOCKED_TERMS.filter((t) => t.includes(' '));

export interface FilteredChatResult {
  text: string;
  wasFiltered: boolean;
  empty: boolean;
}

export function filterChatMessage(raw: unknown): FilteredChatResult {
  if (typeof raw !== 'string') {
    return { text: '', wasFiltered: false, empty: true };
  }

  // Strip control characters, zero-width chars, and collapse whitespace
  let cleaned = raw
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\uFEFF]/g, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_CHAT_LENGTH);

  if (!cleaned) {
    return { text: '', wasFiltered: false, empty: true };
  }

  let wasFiltered = false;

  // Mask external URLs to prevent link spam
  const urlRegex = /\b(?:https?:\/\/|www\.)\S+/gi;
  if (urlRegex.test(cleaned)) {
    cleaned = cleaned.replace(urlRegex, '[link removed]');
    wasFiltered = true;
  }

  // Filter multi-word abusive phrases
  for (const phrase of PHRASE_BLOCKLIST) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\b`, 'gi');
    if (re.test(cleaned)) {
      cleaned = cleaned.replace(re, '***');
      wasFiltered = true;
    }
  }

  // Filter single-word profanity with basic leetspeak & repeated-char normalization
  const tokens = cleaned.split(' ');
  const sanitizedTokens = tokens.map((tok) => {
    const norm = normalizeToken(tok);
    if (!norm) return tok;
    const dedup = norm.replace(/(.)\1+/g, '$1');
    if (
      SINGLE_WORD_BLOCKSET.has(norm) ||
      (dedup.length >= 3 && SINGLE_WORD_BLOCKSET.has(dedup))
    ) {
      wasFiltered = true;
      return '***';
    }
    return tok;
  });

  return {
    text: sanitizedTokens.join(' ').slice(0, MAX_CHAT_LENGTH),
    wasFiltered,
    empty: false,
  };
}
