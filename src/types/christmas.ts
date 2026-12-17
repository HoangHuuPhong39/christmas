export type SnowIntensity = 'off' | 'gentle' | 'heavy';

export type ExperienceStage = 'passcode' | 'tree' | 'santa' | 'card';

export type RecipientCategory = 'partner' | 'family' | 'friends' | 'colleagues';

export interface CardDraft {
  passcode: string;
  passcodeHint: string;
  headline: string;
  recipient: string;
  message: string;
  sender: string;
  trackId: string;
}

export interface SavedCard extends CardDraft {
  id: string;
  createdAt: string;
}

export interface WishTemplate {
  id: string;
  category: RecipientCategory;
  title: string;
  headline: string;
  message: string;
}

export type VowelFormantId = 'ee' | 'ih' | 'oo' | 'uh' | 'eh' | 'ae' | 'ah' | 'oh';

export interface NoteEvent {
  /** Note name like 'G4', 'C5', or null for rest */
  note: string | null;
  /** Duration in beats */
  beats: number;
  /** Optional harmony notes played softly underneath */
  chord?: string[];
  /** Optional sung syllable for vocal formant choir tracks */
  syllable?: string;
  /** Vowel formant shape for singing synthesis */
  vowel?: VowelFormantId;
  /** Soft fricative consonant onset ('s' | 'sh' | 'h' | 'ch') */
  consonant?: 's' | 'sh' | 'h' | 'ch';
  /** Full display lyric line shown while singing */
  lyricLine?: string;
  /** Optional sleigh bell accent on beat */
  bell?: boolean;
}

export interface HolidayTrack {
  id: string;
  title: string;
  vietnameseTitle: string;
  composer: string;
  mood: string;
  bpm: number;
  timbre: 'vocal-choir' | 'celesta' | 'musicbox' | 'warmbell';
  /** Optional static audio URL (e.g. /audio/christmas.mp3) played via HTMLAudioElement */
  audioSrc?: string;
  melody: NoteEvent[];
}
