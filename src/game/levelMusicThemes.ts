/**
 * Bespoke procedural background music compositions for every level (1–25).
 * Each level defines its own musical key/scale, tempo, swing feel, lead instrument,
 * harmonic accompaniment, percussion groove, ambient drone tuning, and 4 melodic phrases.
 */

export type LeadInstrument =
  | 'bansuri'
  | 'shehnai'
  | 'sitar'
  | 'santoor'
  | 'brass'
  | 'steelpan'
  | 'epiano'
  | 'organ'
  | 'accordion'
  | 'bellchime';

export type AccompStyle =
  | 'santoor'
  | 'walking_bass'
  | 'samba_bass'
  | 'sub_pad'
  | 'accordion_oompah'
  | 'plucked_guitar'
  | 'cello_drone'
  | 'synth_chords'
  | 'tanpura_pluck'
  | 'brass_stabs';

export type PercussionGroove =
  | 'tabla'
  | 'dholak'
  | 'samba'
  | 'jazz_swing'
  | 'stadium_rock'
  | 'marching_band'
  | 'train_chug'
  | 'eerie_pulse'
  | 'bossa_lounge'
  | 'folk_clap';

export interface LevelMusicTheme {
  levelId: number;
  title: string;
  genre: string;
  /** Scale frequencies in Hz (indexed by phrase entries; -1 = musical rest). */
  scale: readonly number[];
  /** Four melodic phrases (each element is a scale index or -1 for rest). */
  phrases: readonly (readonly number[])[];
  /** Repeating bass/harmony scale indices (shifted down an octave or two). */
  bassPattern: readonly number[];
  /** Base step duration in seconds during active play. */
  playBeatSec: number;
  /** Base step duration in seconds on menu / preview screen. */
  menuBeatSec: number;
  /** Optional swing ratio (0 = straight, 0.14–0.18 = authentic jazz/samba bounce). */
  swing: number;
  lead: LeadInstrument;
  accomp: AccompStyle;
  groove: PercussionGroove;
  /** Lead loudness multiplier (0.14–0.26). */
  leadVolume: number;
  /** Accompaniment loudness multiplier (0.06–0.16). */
  accompVolume: number;
  /** Percussion loudness multiplier (0.08–0.22). */
  grooveVolume: number;
  /** Echo/delay send amount (0.12–0.45). */
  reverbSend: number;
  /** Continuous harmonic drone/pad frequencies [root, fifth, octave] in Hz. */
  droneFreqs: readonly [number, number, number];
  /** Continuous drone gain (0.02–0.16). */
  droneGain: number;
  /** Continuous drone lowpass filter cutoff Hz. */
  droneCutoff: number;
}

export const LEVEL_MUSIC_THEMES: Record<number, LevelMusicTheme> = {
  // 1. Traditional Village — Nostalgic 1995 Evening Raag Bhupali (D major pentatonic)
  1: {
    levelId: 1,
    title: '1995 Evening Raag Bhupali',
    genre: 'Village Folk Bansuri',
    scale: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99],
    phrases: [
      [0, 1, 2, 3, -1, 4, 3, 2, 1, 0, -1, -1],
      [2, 3, 4, 5, -1, 4, 3, 2, 3, -1, 1, 0],
      [5, 4, 3, 2, -1, 1, 2, 3, 2, 1, 0, -1],
      [3, 4, 5, 6, 5, -1, 4, 3, 2, 1, 0, -1],
    ],
    bassPattern: [0, 3, 0, 4],
    playBeatSec: 0.52,
    menuBeatSec: 0.66,
    swing: 0,
    lead: 'bansuri',
    accomp: 'santoor',
    groove: 'tabla',
    leadVolume: 0.22,
    accompVolume: 0.09,
    grooveVolume: 0.16,
    reverbSend: 0.36,
    droneFreqs: [73.42, 110.0, 146.83],
    droneGain: 0.15,
    droneCutoff: 460,
  },

  // 2. School Campus — Bright Playful Recess Melody (C major diatonic)
  2: {
    levelId: 2,
    title: 'Recess Bell Playtime',
    genre: 'Playful Schoolyard Chimes',
    scale: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25],
    phrases: [
      [0, 2, 4, 2, 5, 4, 2, -1, 1, 3, 4, -1],
      [4, 5, 7, 5, 4, 2, 0, -1, 2, 4, 2, 0],
      [2, 4, 5, 7, -1, 5, 4, 2, 3, 2, 1, -1],
      [0, 4, 2, 5, 4, 7, -1, 5, 4, 2, 0, -1],
    ],
    bassPattern: [0, 4, 3, 4],
    playBeatSec: 0.38,
    menuBeatSec: 0.5,
    swing: 0.05,
    lead: 'bellchime',
    accomp: 'plucked_guitar',
    groove: 'folk_clap',
    leadVolume: 0.18,
    accompVolume: 0.11,
    grooveVolume: 0.14,
    reverbSend: 0.22,
    droneFreqs: [65.41, 98.0, 130.81],
    droneGain: 0.05,
    droneCutoff: 380,
  },

  // 3. Mango Farm — Sunlit Pastoral Orchard Folk (G major)
  3: {
    levelId: 3,
    title: 'Summer Orchard Breeze',
    genre: 'Pastoral Folk Flute',
    scale: [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 739.99, 783.99],
    phrases: [
      [0, 2, 4, 5, 4, -1, 2, 1, 0, 2, 1, -1],
      [4, 5, 7, 5, 4, 2, -1, 1, 2, 4, 2, -1],
      [2, 4, 5, 4, 2, 0, -1, 1, 3, 2, 0, -1],
      [0, 1, 2, 4, 5, 7, -1, 5, 4, 2, 0, -1],
    ],
    bassPattern: [0, 4, 2, 4],
    playBeatSec: 0.44,
    menuBeatSec: 0.56,
    swing: 0.06,
    lead: 'bansuri',
    accomp: 'plucked_guitar',
    groove: 'folk_clap',
    leadVolume: 0.21,
    accompVolume: 0.11,
    grooveVolume: 0.13,
    reverbSend: 0.3,
    droneFreqs: [98.0, 146.83, 196.0],
    droneGain: 0.09,
    droneCutoff: 420,
  },

  // 4. Old Market — Lively 1990s Bazaar Groove (A Dorian / Raag Kafi)
  4: {
    levelId: 4,
    title: 'Bustling Bazaar Folk',
    genre: 'Upbeat Sitar & Dholak',
    scale: [220.0, 246.94, 261.63, 293.66, 329.63, 369.99, 392.0, 440.0],
    phrases: [
      [0, 2, 3, 4, 3, 2, 4, -1, 6, 4, 3, 2],
      [4, 6, 7, 6, 4, 3, 2, -1, 3, 4, 2, 0],
      [0, 3, 4, 6, 4, 3, 2, 3, 4, -1, 2, 0],
      [7, 6, 4, 6, 4, 3, 2, -1, 4, 3, 0, -1],
    ],
    bassPattern: [0, 4, 3, 4],
    playBeatSec: 0.33,
    menuBeatSec: 0.44,
    swing: 0.04,
    lead: 'sitar',
    accomp: 'santoor',
    groove: 'dholak',
    leadVolume: 0.2,
    accompVolume: 0.1,
    grooveVolume: 0.18,
    reverbSend: 0.26,
    droneFreqs: [110.0, 164.81, 220.0],
    droneGain: 0.1,
    droneCutoff: 500,
  },

  // 5. Railway Colony — Nostalgic Steam-Engine Chug Melody (E major)
  5: {
    levelId: 5,
    title: 'Deccan Express Chug',
    genre: 'Railway Rhythm Folk',
    scale: [329.63, 369.99, 415.3, 440.0, 493.88, 554.37, 622.25, 659.25],
    phrases: [
      [0, 2, 4, 4, 5, 4, 2, -1, 1, 2, 4, -1],
      [4, 5, 7, 5, 4, 2, 1, -1, 2, 4, 2, 0],
      [0, 1, 2, 4, 2, 4, 5, -1, 4, 2, 1, 0],
      [7, 5, 4, 2, 4, 5, 4, -1, 2, 1, 0, -1],
    ],
    bassPattern: [0, 4, 3, 4],
    playBeatSec: 0.31,
    menuBeatSec: 0.42,
    swing: 0.08,
    lead: 'accordion',
    accomp: 'walking_bass',
    groove: 'train_chug',
    leadVolume: 0.18,
    accompVolume: 0.12,
    grooveVolume: 0.16,
    reverbSend: 0.22,
    droneFreqs: [82.41, 123.47, 164.81],
    droneGain: 0.06,
    droneCutoff: 360,
  },

  // 6. Haunted Haveli — Mysterious Midnight Gothic Mansion (C harmonic minor)
  6: {
    levelId: 6,
    title: 'Midnight Haveli Mystery',
    genre: 'Spooky Gothic Organ',
    scale: [261.63, 293.66, 311.13, 349.23, 392.0, 415.3, 493.88, 523.25],
    phrases: [
      [0, -1, 2, 4, 5, -1, 4, 2, 1, -1, 6, 0],
      [4, -1, 5, 6, 7, -1, 5, 4, 2, -1, 1, 0],
      [2, 4, -1, 5, 4, 2, -1, 1, 2, 0, -1, -1],
      [7, -1, 6, 5, 4, -1, 2, 1, 6, 0, -1, -1],
    ],
    bassPattern: [0, 5, 4, 6],
    playBeatSec: 0.56,
    menuBeatSec: 0.72,
    swing: 0,
    lead: 'organ',
    accomp: 'cello_drone',
    groove: 'eerie_pulse',
    leadVolume: 0.18,
    accompVolume: 0.12,
    grooveVolume: 0.15,
    reverbSend: 0.45,
    droneFreqs: [65.41, 98.0, 123.47],
    droneGain: 0.14,
    droneCutoff: 310,
  },

  // 7. River Village — Lyrical Boatman Bhatiali Song (F major pentatonic)
  7: {
    levelId: 7,
    title: 'Narmada Boatman Song',
    genre: 'Flowing Riverside Flute',
    scale: [349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99, 880.0],
    phrases: [
      [0, 1, 2, 3, -1, 4, 3, 2, -1, 1, 0, -1],
      [3, 4, 5, -1, 4, 3, 2, 1, 2, -1, 0, -1],
      [2, 3, 4, 3, 2, -1, 1, 2, 1, 0, -1, -1],
      [5, 4, 3, 2, 3, -1, 2, 1, 0, -1, -1, -1],
    ],
    bassPattern: [0, 3, 1, 0],
    playBeatSec: 0.54,
    menuBeatSec: 0.68,
    swing: 0,
    lead: 'bansuri',
    accomp: 'tanpura_pluck',
    groove: 'tabla',
    leadVolume: 0.21,
    accompVolume: 0.1,
    grooveVolume: 0.13,
    reverbSend: 0.42,
    droneFreqs: [87.31, 130.81, 174.61],
    droneGain: 0.13,
    droneCutoff: 410,
  },

  // 8. Festival Village — Vibrant Diwali & Holi Celebration (Bb major)
  8: {
    levelId: 8,
    title: 'Diwali & Holi Celebration',
    genre: 'Festive Shehnai & Dholak',
    scale: [233.08, 261.63, 293.66, 311.13, 349.23, 392.0, 440.0, 466.16],
    phrases: [
      [0, 2, 4, 5, 4, 2, 4, 5, 7, -1, 5, 4],
      [7, 5, 4, 2, 4, 5, 4, -1, 2, 1, 0, -1],
      [4, 5, 4, 2, 0, 2, 4, 5, 7, 5, 4, -1],
      [2, 4, 5, 7, 5, 4, 2, 1, 2, 0, -1, -1],
    ],
    bassPattern: [0, 4, 3, 4],
    playBeatSec: 0.3,
    menuBeatSec: 0.4,
    swing: 0.04,
    lead: 'shehnai',
    accomp: 'santoor',
    groove: 'dholak',
    leadVolume: 0.17,
    accompVolume: 0.11,
    grooveVolume: 0.2,
    reverbSend: 0.3,
    droneFreqs: [116.54, 174.61, 233.08],
    droneGain: 0.11,
    droneCutoff: 520,
  },

  // 9. Hill Station Toy Town — Charming Shimla Mountain Waltz (G major)
  9: {
    levelId: 9,
    title: 'Shimla Toy-Train Waltz',
    genre: 'Alpine Folk Accordion',
    scale: [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 739.99, 783.99],
    phrases: [
      [0, 2, 4, 2, 4, 5, 4, -1, 2, 1, 2, -1],
      [4, 5, 7, 5, 4, 2, 4, -1, 2, 1, 0, -1],
      [1, 2, 4, 5, 4, 2, 1, -1, 0, 2, 4, -1],
      [7, 6, 5, 4, 2, 4, 2, -1, 1, 0, -1, -1],
    ],
    bassPattern: [0, 4, 3, 4],
    playBeatSec: 0.36,
    menuBeatSec: 0.46,
    swing: 0.06,
    lead: 'accordion',
    accomp: 'accordion_oompah',
    groove: 'train_chug',
    leadVolume: 0.19,
    accompVolume: 0.12,
    grooveVolume: 0.13,
    reverbSend: 0.28,
    droneFreqs: [98.0, 146.83, 196.0],
    droneGain: 0.05,
    droneCutoff: 400,
  },

  // 10. Desert Fort & Bazaar — Rajasthani Thar Caravan (D Phrygian Dominant)
  10: {
    levelId: 10,
    title: 'Rajasthani Thar Mirage',
    genre: 'Desert Sitar & Folk Dhol',
    scale: [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33],
    phrases: [
      [0, 1, 2, 4, 5, 4, 2, 1, 2, -1, 1, 0],
      [4, 5, 7, 5, 4, 3, 2, 1, 2, 4, 1, 0],
      [2, 4, 5, 4, 2, 1, 0, -1, 1, 2, 1, 0],
      [7, 5, 4, 5, 4, 2, 1, 2, 0, -1, -1, -1],
    ],
    bassPattern: [0, 4, 1, 0],
    playBeatSec: 0.34,
    menuBeatSec: 0.46,
    swing: 0.05,
    lead: 'sitar',
    accomp: 'tanpura_pluck',
    groove: 'dholak',
    leadVolume: 0.21,
    accompVolume: 0.11,
    grooveVolume: 0.19,
    reverbSend: 0.36,
    droneFreqs: [73.42, 110.0, 146.83],
    droneGain: 0.14,
    droneCutoff: 470,
  },

  // 11. Monsoon Tea Estate — Misty Raag Megh Malhar Rain (Eb major / Dorian feel)
  11: {
    levelId: 11,
    title: 'Misty Megh Malhar Rain',
    genre: 'Monsoon Flute & Rain Chords',
    scale: [311.13, 349.23, 392.0, 415.3, 466.16, 523.25, 554.37, 622.25],
    phrases: [
      [0, 1, 3, 4, -1, 6, 4, 3, 1, -1, 0, -1],
      [3, 4, 6, 7, -1, 6, 4, 3, 4, -1, 1, 0],
      [4, 3, 1, 3, 4, -1, 3, 1, 0, -1, -1, -1],
      [7, 6, 4, 3, -1, 4, 3, 1, 0, -1, -1, -1],
    ],
    bassPattern: [0, 4, 3, 1],
    playBeatSec: 0.5,
    menuBeatSec: 0.64,
    swing: 0,
    lead: 'bansuri',
    accomp: 'synth_chords',
    groove: 'tabla',
    leadVolume: 0.2,
    accompVolume: 0.1,
    grooveVolume: 0.12,
    reverbSend: 0.44,
    droneFreqs: [77.78, 116.54, 155.56],
    droneGain: 0.11,
    droneCutoff: 370,
  },

  // 12. Coastal Lighthouse Cove — Sunny Sea-Breeze Calypso (C major)
  12: {
    levelId: 12,
    title: 'Sea-Breeze Calypso Cove',
    genre: 'Tropical Steelpan & Guitar',
    scale: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25],
    phrases: [
      [4, 2, 4, 5, -1, 4, 2, 0, 2, 4, 2, -1],
      [5, 4, 5, 7, -1, 5, 4, 2, 4, 2, 0, -1],
      [2, 4, 5, 4, 2, 0, 2, -1, 3, 2, 0, -1],
      [7, 5, 4, 2, 4, 5, 4, -1, 2, 0, -1, -1],
    ],
    bassPattern: [0, 3, 4, 0],
    playBeatSec: 0.34,
    menuBeatSec: 0.44,
    swing: 0.1,
    lead: 'steelpan',
    accomp: 'plucked_guitar',
    groove: 'bossa_lounge',
    leadVolume: 0.2,
    accompVolume: 0.11,
    grooveVolume: 0.15,
    reverbSend: 0.3,
    droneFreqs: [65.41, 98.0, 130.81],
    droneGain: 0.04,
    droneCutoff: 350,
  },

  // 13. Royal Palace Gardens — Classical Court Raag Yaman (F Lydian)
  13: {
    levelId: 13,
    title: 'Royal Darbar Raag Yaman',
    genre: 'Regal Classical Sitar & Santoor',
    scale: [349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 698.46],
    phrases: [
      [1, 2, 3, 4, -1, 5, 6, 7, -1, 6, 5, 4],
      [4, 3, 2, 3, 4, -1, 2, 1, 0, -1, 1, 2],
      [5, 4, 3, 2, 3, 4, 5, -1, 4, 3, 2, 1],
      [7, 6, 5, 4, 3, 2, 1, 2, 0, -1, -1, -1],
    ],
    bassPattern: [0, 4, 1, 4],
    playBeatSec: 0.44,
    menuBeatSec: 0.56,
    swing: 0,
    lead: 'sitar',
    accomp: 'santoor',
    groove: 'tabla',
    leadVolume: 0.21,
    accompVolume: 0.11,
    grooveVolume: 0.15,
    reverbSend: 0.38,
    droneFreqs: [87.31, 130.81, 174.61],
    droneGain: 0.14,
    droneCutoff: 490,
  },

  // 14. Grand Village Mela — Joyful Fairground Carousel & Dhol (F major)
  14: {
    levelId: 14,
    title: 'Fairground Mela Carousel',
    genre: 'Carnival Accordion & Dhol',
    scale: [349.23, 392.0, 440.0, 466.16, 523.25, 587.33, 659.25, 698.46],
    phrases: [
      [0, 2, 4, 5, 4, 2, 0, 2, 4, 5, 7, -1],
      [7, 5, 4, 3, 2, 4, 5, 4, 2, 1, 0, -1],
      [2, 4, 5, 4, 2, 3, 2, 1, 0, 2, 4, -1],
      [4, 5, 7, 5, 4, 2, 4, 2, 1, 0, -1, -1],
    ],
    bassPattern: [0, 4, 3, 4],
    playBeatSec: 0.27,
    menuBeatSec: 0.37,
    swing: 0.08,
    lead: 'accordion',
    accomp: 'brass_stabs',
    groove: 'dholak',
    leadVolume: 0.19,
    accompVolume: 0.12,
    grooveVolume: 0.2,
    reverbSend: 0.24,
    droneFreqs: [87.31, 130.81, 174.61],
    droneGain: 0.06,
    droneCutoff: 420,
  },

  // 15. Himalayan Snow Hamlet — Crystalline Mountain Bells (A minor pentatonic)
  15: {
    levelId: 15,
    title: 'Himalayan Snowfall Bells',
    genre: 'Crystalline Mountain Chimes',
    scale: [440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66],
    phrases: [
      [0, -1, 2, 3, -1, 4, 3, 2, -1, 1, 0, -1],
      [3, -1, 4, 5, -1, 6, 5, 4, -1, 3, 2, -1],
      [5, 4, -1, 3, 2, -1, 1, 2, 3, -1, 0, -1],
      [4, 3, 2, -1, 1, 0, -1, 2, 0, -1, -1, -1],
    ],
    bassPattern: [0, 3, 2, 0],
    playBeatSec: 0.56,
    menuBeatSec: 0.7,
    swing: 0,
    lead: 'bellchime',
    accomp: 'sub_pad',
    groove: 'folk_clap',
    leadVolume: 0.17,
    accompVolume: 0.1,
    grooveVolume: 0.09,
    reverbSend: 0.45,
    droneFreqs: [110.0, 164.81, 220.0],
    droneGain: 0.11,
    droneCutoff: 340,
  },

  // 16. Statue of Unity — Majestic Monumental Anthem (D major)
  16: {
    levelId: 16,
    title: 'Narmada Monumental Anthem',
    genre: 'Heroic Orchestral Brass',
    scale: [293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 554.37, 587.33],
    phrases: [
      [0, -1, 4, 4, 5, 4, 2, -1, 3, 2, 0, -1],
      [4, -1, 5, 6, 7, -1, 6, 5, 4, -1, 2, -1],
      [2, 4, 5, 4, 2, 0, -1, 1, 2, 4, -1, -1],
      [7, -1, 5, 4, 5, 7, -1, 4, 2, 0, -1, -1],
    ],
    bassPattern: [0, 4, 3, 4],
    playBeatSec: 0.44,
    menuBeatSec: 0.56,
    swing: 0,
    lead: 'brass',
    accomp: 'cello_drone',
    groove: 'marching_band',
    leadVolume: 0.19,
    accompVolume: 0.13,
    grooveVolume: 0.16,
    reverbSend: 0.36,
    droneFreqs: [73.42, 110.0, 146.83],
    droneGain: 0.1,
    droneCutoff: 400,
  },

  // 17. International Cricket Stadium — Electrifying Stadium Hype (E Mixolydian)
  17: {
    levelId: 17,
    title: 'Championship Stadium Hype',
    genre: 'Stadium Rock & Brass Fanfare',
    scale: [329.63, 369.99, 415.3, 440.0, 493.88, 554.37, 587.33, 659.25],
    phrases: [
      [0, 0, 4, -1, 6, 4, 2, -1, 0, 2, 4, 6, 7, -1, 6, 4],
      [7, -1, 6, 4, 6, 7, -1, 4, 2, 4, 2, 0, -1, 2, 4, -1],
      [0, 4, 4, 6, 4, 2, 0, -1, 2, 4, 6, 4, 2, 0, -1, -1],
      [7, 7, 6, 4, 6, 4, 2, -1, 4, 6, 7, -1, 4, 2, 0, -1],
    ],
    bassPattern: [0, 0, 6, 4],
    playBeatSec: 0.24,
    menuBeatSec: 0.34,
    swing: 0.04,
    lead: 'brass',
    accomp: 'brass_stabs',
    groove: 'stadium_rock',
    leadVolume: 0.2,
    accompVolume: 0.14,
    grooveVolume: 0.22,
    reverbSend: 0.26,
    droneFreqs: [82.41, 123.47, 164.81],
    droneGain: 0.04,
    droneCutoff: 380,
  },

  // 18. India Gate – New Delhi — Ceremonial Republic Parade (C major)
  18: {
    levelId: 18,
    title: 'Kartavya Path Parade March',
    genre: 'Ceremonial Brass & Snare',
    scale: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25],
    phrases: [
      [0, 2, 4, -1, 4, 5, 4, 2, 4, -1, 2, 0],
      [4, 4, 7, -1, 6, 5, 4, 2, 3, 4, 2, -1],
      [0, 4, 2, 4, 5, 4, 2, 0, 1, 2, 4, -1],
      [7, 5, 4, 2, 4, 5, 7, -1, 4, 2, 0, -1],
    ],
    bassPattern: [0, 4, 3, 4],
    playBeatSec: 0.34,
    menuBeatSec: 0.45,
    swing: 0,
    lead: 'brass',
    accomp: 'cello_drone',
    groove: 'marching_band',
    leadVolume: 0.2,
    accompVolume: 0.12,
    grooveVolume: 0.18,
    reverbSend: 0.32,
    droneFreqs: [65.41, 98.0, 130.81],
    droneGain: 0.07,
    droneCutoff: 380,
  },

  // 19. International Airport — Sleek Jetset Departure Lounge (F major 7)
  19: {
    levelId: 19,
    title: 'Jetset Departure Lounge',
    genre: 'Ambient Chill Electric Piano',
    scale: [349.23, 392.0, 440.0, 466.16, 523.25, 587.33, 659.25, 698.46],
    phrases: [
      [2, 4, 6, -1, 5, 4, 2, -1, 1, 2, 4, -1],
      [6, 5, 4, 2, -1, 4, 5, 6, 7, -1, 4, -1],
      [0, 2, 4, 6, -1, 4, 2, 1, 2, -1, 0, -1],
      [4, 6, 5, 4, 2, -1, 1, 2, 4, -1, -1, -1],
    ],
    bassPattern: [0, 3, 1, 4],
    playBeatSec: 0.4,
    menuBeatSec: 0.52,
    swing: 0.08,
    lead: 'epiano',
    accomp: 'synth_chords',
    groove: 'bossa_lounge',
    leadVolume: 0.19,
    accompVolume: 0.11,
    grooveVolume: 0.12,
    reverbSend: 0.34,
    droneFreqs: [87.31, 130.81, 174.61],
    droneGain: 0.05,
    droneCutoff: 320,
  },

  // 20. Modern University Campus — Upbeat Indie Lo-Fi Campus Beats (A minor 9)
  20: {
    levelId: 20,
    title: 'Campus Indie Lo-Fi Beats',
    genre: 'Lo-Fi Chill-Hop Guitar & Keys',
    scale: [220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0],
    phrases: [
      [0, 2, 4, 6, -1, 4, 2, 3, 2, 0, -1, -1],
      [4, 6, 7, 6, -1, 4, 3, 2, 4, -1, 2, 0],
      [2, 4, 3, 2, 0, -1, 2, 3, 4, 6, 4, -1],
      [7, 6, 4, 3, 2, -1, 4, 2, 0, -1, -1, -1],
    ],
    bassPattern: [0, 5, 2, 6],
    playBeatSec: 0.35,
    menuBeatSec: 0.46,
    swing: 0.12,
    lead: 'epiano',
    accomp: 'plucked_guitar',
    groove: 'bossa_lounge',
    leadVolume: 0.19,
    accompVolume: 0.12,
    grooveVolume: 0.14,
    reverbSend: 0.28,
    droneFreqs: [55.0, 82.41, 110.0],
    droneGain: 0.04,
    droneCutoff: 300,
  },

  // 21. Indian Marriage Celebration — Joyous Baraat Shehnai & Dhol (D major)
  21: {
    levelId: 21,
    title: 'Shaadi Baraat Shehnai & Dhol',
    genre: 'Indian Wedding Baraat',
    scale: [293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 554.37, 587.33],
    phrases: [
      [4, 5, 7, 5, 4, 2, 4, 5, 4, 2, 1, 0],
      [0, 2, 4, 5, 7, 5, 4, 5, 7, -1, 5, 4],
      [7, 6, 5, 4, 5, 4, 2, 4, 2, 1, 2, 0],
      [2, 4, 5, 7, 5, 4, 2, 4, 5, 4, 0, -1],
    ],
    bassPattern: [0, 4, 0, 4],
    playBeatSec: 0.26,
    menuBeatSec: 0.36,
    swing: 0.05,
    lead: 'shehnai',
    accomp: 'brass_stabs',
    groove: 'dholak',
    leadVolume: 0.18,
    accompVolume: 0.13,
    grooveVolume: 0.22,
    reverbSend: 0.28,
    droneFreqs: [73.42, 110.0, 146.83],
    droneGain: 0.1,
    droneCutoff: 500,
  },

  // 22. ValueMart Hypermarket — Cheerful Retro-Modern Supermarket Pop (G major)
  22: {
    levelId: 22,
    title: 'ValueMart Sunny Aisles',
    genre: 'Breezy Supermarket Pop',
    scale: [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 739.99, 783.99],
    phrases: [
      [0, 2, 4, 2, 5, 4, 2, -1, 3, 2, 1, 0],
      [2, 4, 5, 7, 5, 4, 2, -1, 4, 2, 1, -1],
      [4, 2, 0, 2, 4, 5, 4, -1, 2, 3, 2, 0],
      [5, 7, 5, 4, 2, 4, 2, 1, 0, -1, -1, -1],
    ],
    bassPattern: [0, 3, 4, 0],
    playBeatSec: 0.32,
    menuBeatSec: 0.42,
    swing: 0.07,
    lead: 'epiano',
    accomp: 'walking_bass',
    groove: 'folk_clap',
    leadVolume: 0.19,
    accompVolume: 0.11,
    grooveVolume: 0.13,
    reverbSend: 0.2,
    droneFreqs: [98.0, 146.83, 196.0],
    droneGain: 0.03,
    droneCutoff: 340,
  },

  // 23. Luxury Mega Shopping Mall — Chic Boutique Nu-Disco Lounge (Ab major)
  23: {
    levelId: 23,
    title: 'Boutique Atrium Synth-Lounge',
    genre: 'Chic Nu-Disco Lounge',
    scale: [415.3, 466.16, 523.25, 554.37, 622.25, 698.46, 783.99, 830.61],
    phrases: [
      [4, 2, 4, 6, -1, 5, 4, 2, 0, 2, 4, -1],
      [6, 7, 6, 4, 2, -1, 4, 5, 4, 2, 0, -1],
      [2, 4, 5, 4, 2, 0, 2, -1, 4, 6, 4, -1],
      [7, 6, 4, 2, 4, -1, 2, 1, 0, -1, -1, -1],
    ],
    bassPattern: [0, 5, 3, 4],
    playBeatSec: 0.3,
    menuBeatSec: 0.4,
    swing: 0.06,
    lead: 'epiano',
    accomp: 'synth_chords',
    groove: 'bossa_lounge',
    leadVolume: 0.19,
    accompVolume: 0.12,
    grooveVolume: 0.15,
    reverbSend: 0.32,
    droneFreqs: [103.83, 155.56, 207.65],
    droneGain: 0.04,
    droneCutoff: 360,
  },

  // 24. Statue of Liberty – New York — Classic Manhattan Swing Jazz (Bb major blues-swing)
  24: {
    levelId: 24,
    title: 'Manhattan Harbor Swing Jazz',
    genre: 'NYC Big-Band Swing Jazz',
    scale: [233.08, 261.63, 277.18, 293.66, 349.23, 392.0, 415.3, 466.16],
    phrases: [
      [0, 3, 4, 5, -1, 6, 5, 4, 3, 2, 0, -1],
      [4, 5, 7, 5, 4, 3, 2, 3, 4, -1, 3, 0],
      [3, 4, 5, 6, 5, 4, 3, -1, 2, 3, 0, -1],
      [7, 6, 5, 4, 3, 4, 5, -1, 3, 1, 0, -1],
    ],
    bassPattern: [0, 3, 4, 5],
    playBeatSec: 0.3,
    menuBeatSec: 0.4,
    swing: 0.16,
    lead: 'brass',
    accomp: 'walking_bass',
    groove: 'jazz_swing',
    leadVolume: 0.2,
    accompVolume: 0.14,
    grooveVolume: 0.17,
    reverbSend: 0.28,
    droneFreqs: [58.27, 87.31, 116.54],
    droneGain: 0.03,
    droneCutoff: 300,
  },

  // 25. Rio de Janeiro – Brazil — High-Energy Copacabana Carnival Samba Batucada (G major / Mixolydian)
  25: {
    levelId: 25,
    title: 'Copacabana Carnival Samba',
    genre: 'Rio Carnival Samba Batucada',
    scale: [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99],
    phrases: [
      [4, 4, 5, 4, 2, 4, 5, 7, -1, 5, 4, 2, 4, 2, 0, -1],
      [7, 5, 4, 5, 7, -1, 6, 5, 4, 2, 4, 5, 4, 2, 0, -1],
      [0, 2, 4, 2, 4, 5, 4, 2, 5, 4, 2, 1, 2, 4, 5, -1],
      [7, 7, 5, 4, 5, 7, 5, 4, 2, 4, 5, 4, 2, 0, -1, -1],
    ],
    bassPattern: [0, 4, 2, 4],
    playBeatSec: 0.22,
    menuBeatSec: 0.3,
    swing: 0.11,
    lead: 'steelpan',
    accomp: 'samba_bass',
    groove: 'samba',
    leadVolume: 0.21,
    accompVolume: 0.14,
    grooveVolume: 0.22,
    reverbSend: 0.24,
    droneFreqs: [98.0, 146.83, 196.0],
    droneGain: 0.03,
    droneCutoff: 340,
  },

  // 26. Eiffel Tower – Paris — Charming Parisian Accordion Musette Chanson (F major / D minor)
  26: {
    levelId: 26,
    title: 'Champ de Mars Musette',
    genre: 'Parisian Café Accordion Chanson',
    scale: [349.23, 392.0, 440.0, 466.16, 523.25, 587.33, 659.25, 698.46],
    phrases: [
      [4, 5, 4, 2, 4, 7, 6, 5, 4, 2, 1, 2, 4, 2, 0, -1],
      [2, 4, 5, 7, 6, 5, 4, 2, 5, 4, 2, 1, 0, 2, 4, -1],
      [7, 6, 5, 4, 5, 4, 2, 0, 2, 4, 5, 4, 2, 1, 0, -1],
      [0, 2, 4, 5, 7, 5, 4, 2, 4, 5, 4, 2, 1, 0, -1, -1],
    ],
    bassPattern: [0, 4, 5, 3],
    playBeatSec: 0.28,
    menuBeatSec: 0.37,
    swing: 0.14,
    lead: 'accordion',
    accomp: 'accordion_oompah',
    groove: 'bossa_lounge',
    leadVolume: 0.21,
    accompVolume: 0.14,
    grooveVolume: 0.16,
    reverbSend: 0.3,
    droneFreqs: [87.31, 130.81, 174.61],
    droneGain: 0.028,
    droneCutoff: 310,
  },

  // 27. Sydney Opera House – Australia — Sunlit Harbour Coastal Lounge Groove (E major / C# minor)
  27: {
    levelId: 27,
    title: 'Sydney Harbour Breeze',
    genre: 'Coastal Harbour Acoustic Lounge',
    scale: [329.63, 369.99, 415.3, 440.0, 493.88, 554.37, 622.25, 659.25],
    phrases: [
      [0, 2, 4, 6, 7, 6, 4, 2, 4, 5, 4, 2, 1, 2, 0, -1],
      [4, 6, 7, -1, 6, 4, 2, 4, 5, 4, 2, 1, 2, 4, 2, -1],
      [7, 6, 5, 4, 2, 4, 6, 4, 2, 1, 0, 2, 4, 2, 0, -1],
      [2, 4, 6, 7, 6, 4, 5, 4, 2, 0, 1, 2, 4, -1, 0, -1],
    ],
    bassPattern: [0, 3, 4, 5],
    playBeatSec: 0.27,
    menuBeatSec: 0.36,
    swing: 0.12,
    lead: 'epiano',
    accomp: 'plucked_guitar',
    groove: 'bossa_lounge',
    leadVolume: 0.2,
    accompVolume: 0.14,
    grooveVolume: 0.17,
    reverbSend: 0.29,
    droneFreqs: [82.41, 123.47, 164.81],
    droneGain: 0.026,
    droneCutoff: 320,
  },

  // 28. Burj Khalifa – Dubai — Shimmering Downtown Skyline Mirage (D Phrygian-Hijaz modern lounge)
  28: {
    levelId: 28,
    title: 'Dubai Skyline Mirage',
    genre: 'Modern Arabian Skyline Lounge',
    scale: [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33],
    phrases: [
      [4, 5, 4, 2, 1, 2, 4, 7, -1, 5, 4, 2, 1, 0, -1, -1],
      [7, 6, 5, 4, 5, 4, 2, 1, 2, 4, 5, 4, 2, 1, 0, -1],
      [0, 1, 2, 4, 5, 4, 2, 1, 4, 2, 1, 0, 1, 2, 4, -1],
      [4, 7, 6, 5, 4, 2, 4, 5, 4, 2, 1, 2, 0, -1, 0, -1],
    ],
    bassPattern: [0, 4, 1, 4],
    playBeatSec: 0.25,
    menuBeatSec: 0.34,
    swing: 0.08,
    lead: 'santoor',
    accomp: 'synth_chords',
    groove: 'tabla',
    leadVolume: 0.21,
    accompVolume: 0.15,
    grooveVolume: 0.19,
    reverbSend: 0.32,
    droneFreqs: [73.42, 110.0, 146.83],
    droneGain: 0.032,
    droneCutoff: 330,
  },

  // 29. Venice Grand Canal – Italy — Romantic Sunset Venetian Gondola Serenade (G major / E minor)
  29: {
    levelId: 29,
    title: 'Venetian Gondola Serenade',
    genre: 'Sunset Accordion & Mandolin Lounge',
    scale: [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 739.99, 783.99],
    phrases: [
      [4, 5, 4, 2, 0, 2, 4, 7, -1, 6, 5, 4, 2, 1, 0, -1],
      [2, 4, 5, 7, 6, 5, 4, 2, 4, 5, 4, 2, 1, 2, 0, -1],
      [7, 6, 5, 4, 2, 4, 5, 4, 2, 0, 1, 2, 4, -1, 2, -1],
      [0, 2, 4, 5, 4, 2, 1, 0, 2, 4, 5, 4, 2, 0, -1, -1],
    ],
    bassPattern: [0, 4, 5, 3],
    playBeatSec: 0.29,
    menuBeatSec: 0.38,
    swing: 0.13,
    lead: 'accordion',
    accomp: 'plucked_guitar',
    groove: 'bossa_lounge',
    leadVolume: 0.21,
    accompVolume: 0.14,
    grooveVolume: 0.15,
    reverbSend: 0.34,
    droneFreqs: [98.0, 146.83, 196.0],
    droneGain: 0.025,
    droneCutoff: 310,
  },

  // 30. Shibuya Crossing – Tokyo — Electric Twilight Shibuya City-Pop Groove (F minor 9 / Japanese pentatonic)
  30: {
    levelId: 30,
    title: 'Shibuya Neon City-Pop',
    genre: 'Tokyo Twilight Synth-Funk',
    scale: [349.23, 392.0, 415.3, 466.16, 523.25, 554.37, 622.25, 698.46],
    phrases: [
      [0, 2, 4, 6, 7, 6, 4, 2, 3, 4, 6, 4, 2, 0, -1, -1],
      [7, 6, 4, 6, 7, -1, 4, 3, 2, 4, 6, 4, 2, 1, 0, -1],
      [4, 6, 7, 6, 4, 2, 3, 4, 6, 7, 6, 4, 2, 0, 2, -1],
      [2, 4, 6, 4, 2, 0, 2, 3, 4, 6, 4, 2, 0, -1, 0, -1],
    ],
    bassPattern: [0, 5, 6, 4],
    playBeatSec: 0.23,
    menuBeatSec: 0.32,
    swing: 0.09,
    lead: 'epiano',
    accomp: 'synth_chords',
    groove: 'jazz_swing',
    leadVolume: 0.22,
    accompVolume: 0.16,
    grooveVolume: 0.2,
    reverbSend: 0.31,
    droneFreqs: [87.31, 130.81, 174.61],
    droneGain: 0.03,
    droneCutoff: 340,
  },
};

export function getLevelMusicTheme(levelId: number): LevelMusicTheme {
  return LEVEL_MUSIC_THEMES[levelId] ?? LEVEL_MUSIC_THEMES[1];
}
