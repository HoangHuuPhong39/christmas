import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Gift,
  Lock,
  Menu,
  Music,
  Pause,
  Play,
  SkipForward,
  Snowflake,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ChristmasMusicEngine } from './audio/christmasSynth';
import { CustomizeDrawer } from './components/CustomizeDrawer';
import { PasscodeModal } from './components/PasscodeModal';
import { TypewriterCardOverlay } from './components/TypewriterCardOverlay';
import { WinterNightScene } from './components/WinterNightScene';
import {
  DEFAULT_CARD_DRAFT,
  HOLIDAY_TRACKS,
  INITIAL_SAVED_CARDS,
  getTrackIndexById,
} from './data/christmasContent';
import type {
  CardDraft,
  ExperienceStage,
  SavedCard,
  SnowIntensity,
} from './types/christmas';
import { decodeCardFromParam } from './utils/cardCodec';
import {
  getChristmasCountdown,
  padCountdownUnit,
  type CountdownSnapshot,
} from './utils/countdown';

const STORAGE_KEY = 'noel-atelier-interactive-cards-v6';

function loadInitialSavedCards(): SavedCard[] {
  if (typeof window === 'undefined') return INITIAL_SAVED_CARDS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SAVED_CARDS;
    const parsed = JSON.parse(raw) as SavedCard[];
    return Array.isArray(parsed) ? parsed : INITIAL_SAVED_CARDS;
  } catch {
    return INITIAL_SAVED_CARDS;
  }
}

function readInitialDraftFromUrl(): CardDraft {
  if (typeof window === 'undefined') return DEFAULT_CARD_DRAFT;
  const params = new URLSearchParams(window.location.search);
  return decodeCardFromParam(params.get('card')) ?? DEFAULT_CARD_DRAFT;
}

function readInitialStageFromUrl(): ExperienceStage {
  if (typeof window === 'undefined') return 'passcode';
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1' ? 'tree' : 'passcode';
}

export default function App() {
  const [activeCard, setActiveCard] = useState<CardDraft>(readInitialDraftFromUrl);
  const [stage, setStage] = useState<ExperienceStage>(readInitialStageFromUrl);
  const [assemblyKey, setAssemblyKey] = useState(0);
  const [santaFlightKey, setSantaFlightKey] = useState(0);
  const [snowIntensity, setSnowIntensity] = useState<SnowIntensity>('gentle');
  const [countdown, setCountdown] = useState<CountdownSnapshot>(() =>
    getChristmasCountdown(new Date()),
  );
  const [savedCards, setSavedCards] = useState<SavedCard[]>(loadInitialSavedCards);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  // Unified Menu state (consolidates Music, Tap Tree, Snow, Create Card, Lock Pass)
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showTrackListInMenu, setShowTrackListInMenu] = useState(false);

  // Web Audio holiday vocal choir + custom MP3 music state
  const synthRef = useRef<ChristmasMusicEngine | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [trackIndex, setTrackIndex] = useState(() =>
    getTrackIndexById(readInitialDraftFromUrl().trackId),
  );
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [activeLyric, setActiveLyric] = useState<string | null>(null);
  const [customTrackName, setCustomTrackName] = useState<string | null>(null);

  const currentTrack = HOLIDAY_TRACKS[trackIndex] ?? HOLIDAY_TRACKS[0];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getChristmasCountdown(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedCards));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedCards]);

  useEffect(() => {
    const engine = new ChristmasMusicEngine();
    engine.setVolume(0.62);
    engine.setMuted(false);
    engine.setLyricListener((line) => setActiveLyric(line));
    synthRef.current = engine;
    return () => {
      engine.dispose();
      synthRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMenuOpen]);

  const startMusicIfNeeded = (preferredTrackId?: string) => {
    const engine = synthRef.current;
    if (!engine) return;
    if (engine.hasCustomAudio()) {
      engine.play(currentTrack, false);
      setIsMusicPlaying(true);
      return;
    }
    const idx = preferredTrackId ? getTrackIndexById(preferredTrackId) : trackIndex;
    setTrackIndex(idx);
    engine.play(HOLIDAY_TRACKS[idx], false);
    setIsMusicPlaying(true);
  };

  const handleToggleMusic = () => {
    const engine = synthRef.current;
    if (!engine) return;
    if (isMusicPlaying) {
      engine.pause();
      setIsMusicPlaying(false);
    } else {
      engine.play(currentTrack, false);
      setIsMusicPlaying(true);
    }
  };

  const handleSelectTrack = (index: number) => {
    const safeIdx =
      ((index % HOLIDAY_TRACKS.length) + HOLIDAY_TRACKS.length) %
      HOLIDAY_TRACKS.length;
    setTrackIndex(safeIdx);
    setCustomTrackName(null);
    const engine = synthRef.current;
    if (engine) {
      engine.play(HOLIDAY_TRACKS[safeIdx], true);
      setIsMusicPlaying(true);
    }
  };

  const handleCustomAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !synthRef.current) return;
    const cleanName = file.name.replace(/\.[^.]+$/, '');
    setCustomTrackName(cleanName);
    synthRef.current.playCustomAudioFile(file);
    setIsMusicPlaying(true);
    setShowTrackListInMenu(false);
    e.target.value = '';
  };

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    synthRef.current?.setMuted(nextMuted);
  };

  const handleCycleSnow = () => {
    setSnowIntensity((prev) =>
      prev === 'gentle' ? 'heavy' : prev === 'heavy' ? 'off' : 'gentle',
    );
  };

  const handleUnlockPasscode = () => {
    setAssemblyKey((k) => k + 1);
    setStage('tree');
    if (!isMusicPlaying) {
      startMusicIfNeeded(activeCard.trackId);
    }
  };

  const handleTriggerSantaAndCard = () => {
    setIsMenuOpen(false);
    setSantaFlightKey((k) => k + 1);
    setStage('santa');
    synthRef.current?.playSantaSleighChime();
    if (!isMusicPlaying) {
      startMusicIfNeeded(activeCard.trackId);
    }
  };

  const handleSaveCard = (validDraft: CardDraft) => {
    const newCard: SavedCard = {
      ...validDraft,
      headline: validDraft.headline.trim(),
      recipient: validDraft.recipient.trim(),
      message: validDraft.message.trim(),
      sender: validDraft.sender.trim(),
      passcodeHint: validDraft.passcodeHint.trim(),
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    setSavedCards((prev) => [newCard, ...prev]);
    setActiveCard(newCard);
    setTrackIndex(getTrackIndexById(newCard.trackId));
  };

  const handleDeleteSavedCard = (id: string) => {
    setSavedCards((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePreviewFromLock = (validDraft: CardDraft) => {
    setActiveCard(validDraft);
    setTrackIndex(getTrackIndexById(validDraft.trackId));
    setIsCustomizerOpen(false);
    setIsMenuOpen(false);
    setStage('passcode');
  };

  const snowLabel =
    snowIntensity === 'heavy'
      ? 'Tuyết dày'
      : snowIntensity === 'off'
        ? 'Tắt tuyết'
        : 'Tuyết rơi';

  return (
    <div
      data-testid="christmas-experience"
      data-stage={stage}
      className="relative min-h-[100dvh] w-full overflow-hidden bg-[#030814] text-slate-100"
    >
      {/* Full-Viewport Responsive Starry Sky, Shooting Stars, 3D Rotatable Tree, Gifts & Santa Flyby */}
      <WinterNightScene
        stage={stage}
        snowIntensity={snowIntensity}
        assemblyKey={assemblyKey}
        santaFlightKey={santaFlightKey}
        onTreeTap={handleTriggerSantaAndCard}
        onSantaFlightComplete={() => setStage('card')}
      />

      {/* Minimal Floating Top Bar: Compact Countdown (Left) + Single Unified Menu Button (Right) */}
      <header
        className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-3.5"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div
          aria-label="Đồng hồ đếm ngược đến Lễ Giáng Sinh"
          className="pointer-events-auto flex min-w-0 items-center gap-1.5 rounded-xl border border-white/15 bg-[#0b162a]/88 px-2.5 py-2 text-[11px] text-slate-200 shadow-sm sm:gap-2.5 sm:px-3.5 sm:text-xs"
        >
          <span className="font-display font-semibold text-[#f6ee9e] whitespace-nowrap shrink-0">
            {countdown.isChristmasDay
              ? `Merry Christmas ${countdown.targetYear}`
              : `Giáng Sinh ${countdown.targetYear}`}
          </span>
          {!countdown.isChristmasDay && (
            <>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <span className="font-mono text-[11px] text-slate-100 tabular-nums whitespace-nowrap shrink-0 sm:text-xs">
                {padCountdownUnit(countdown.days)}n{' '}
                {padCountdownUnit(countdown.hours)}:
                {padCountdownUnit(countdown.minutes)}:
                {padCountdownUnit(countdown.seconds)}
              </span>
            </>
          )}
        </div>

        {/* Single Unified Menu Trigger */}
        <div className="pointer-events-auto relative shrink-0">
          <button
            type="button"
            data-testid="unified-menu-button"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-expanded={isMenuOpen}
            aria-haspopup="dialog"
            aria-label={isMenuOpen ? 'Đóng menu điều khiển' : 'Mở menu điều khiển'}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#f6ee9e]/35 bg-[#0b162a]/92 px-3.5 py-2 text-xs font-semibold text-[#f6ee9e] shadow-md transition-colors hover:bg-[#162742] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6ee9e]"
          >
            {isMenuOpen ? (
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>Menu</span>
            {isMusicPlaying && !muted && (
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]"
              />
            )}
          </button>
        </div>
      </header>

      {/* Unified Floating Menu Panel (All 5 Controls: Music, Tap Tree, Snow, Create Card, Lock Pass) */}
      {isMenuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setIsMenuOpen(false)}
            className="fixed inset-0 z-30 bg-black/45"
          />
          <nav
            role="dialog"
            aria-label="Menu điều khiển Giáng Sinh"
            data-testid="unified-menu-panel"
            className="fixed top-16 right-3 z-40 max-h-[calc(100dvh-5rem)] w-[min(330px,calc(100vw-24px))] overflow-y-auto rounded-2xl border border-white/15 bg-[#0b162a]/96 p-3.5 text-slate-100 shadow-2xl sm:top-[68px] sm:right-6"
          >
            {/* 1. Music & Track Selection Section */}
            <div className="rounded-xl border border-white/10 bg-[#081120] p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <Music className="h-4 w-4 shrink-0 text-[#f6ee9e]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-400">
                      Nhạc Giáng Sinh
                    </p>
                    <p className="truncate text-xs font-semibold text-white">
                      {customTrackName ?? currentTrack.vietnameseTitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                >
                  {muted ? (
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="mt-2.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleMusic}
                  aria-pressed={isMusicPlaying}
                  className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#f6ee9e] px-3 py-1.5 font-display text-xs font-bold text-[#0b2318] transition-colors hover:bg-[#fef08a]"
                >
                  {isMusicPlaying ? (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isMusicPlaying ? 'Tạm dừng' : 'Phát nhạc'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectTrack(trackIndex + 1)}
                  aria-label="Chuyển bài hát tiếp theo"
                  title="Bài tiếp theo"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowTrackListInMenu((v) => !v)}
                  aria-expanded={showTrackListInMenu}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <span>Chọn bài</span>
                  {showTrackListInMenu ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              {showTrackListInMenu && (
                <div className="mt-2.5 space-y-1 border-t border-white/10 pt-2.5">
                  {HOLIDAY_TRACKS.map((track, idx) => {
                    const selected = !customTrackName && idx === trackIndex;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => handleSelectTrack(idx)}
                        aria-pressed={selected}
                        className={`flex min-h-9 w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                          selected
                            ? 'bg-[#1f3454] font-semibold text-white'
                            : 'text-slate-300 hover:bg-white/8'
                        }`}
                      >
                        <span className="truncate">{track.vietnameseTitle}</span>
                        <span className="text-[10px] text-[#f6ee9e] whitespace-nowrap shrink-0">
                          {selected && isMusicPlaying ? 'Đang phát' : 'Nghe'}
                        </span>
                      </button>
                    );
                  })}

                  <div className="pt-1.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="audio/*"
                      onChange={handleCustomAudioUpload}
                      className="sr-only"
                      aria-label="Chọn file nhạc MP3 có giọng hát thật từ máy của bạn"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[#f6ee9e]/30 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#f6ee9e] transition-colors hover:bg-white/10"
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tải nhạc MP3 riêng (có lời)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 2–5. Primary Scene & Card Actions */}
            <div className="mt-2.5 space-y-1.5">
              <button
                type="button"
                disabled={stage === 'passcode'}
                onClick={handleTriggerSantaAndCard}
                className="flex min-h-11 w-full items-center justify-between gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-950/45 px-3.5 py-2.5 text-left text-xs font-semibold text-emerald-100 transition-colors hover:bg-emerald-900/55 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#f6ee9e]" aria-hidden="true" />
                  <span>Chạm vào cây thông nhé 🎄</span>
                </span>
                <span className="text-[11px] font-medium text-emerald-300 whitespace-nowrap shrink-0">
                  {stage === 'passcode' ? 'Nhập pass trước' : 'Mở thiệp'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCycleSnow}
                className="flex min-h-11 w-full items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-left text-xs font-medium text-slate-100 transition-colors hover:bg-white/10"
              >
                <span className="flex items-center gap-2.5">
                  <Snowflake className="h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
                  <span>Hiệu ứng tuyết rơi</span>
                </span>
                <span className="rounded-md bg-sky-500/20 px-2 py-0.5 text-[11px] font-semibold text-sky-200 whitespace-nowrap shrink-0">
                  {snowLabel}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  setIsCustomizerOpen(true);
                }}
                className="flex min-h-11 w-full items-center justify-between gap-2.5 rounded-xl border border-[#f6ee9e]/25 bg-[#f6ee9e]/10 px-3.5 py-2.5 text-left text-xs font-semibold text-[#f6ee9e] transition-colors hover:bg-[#f6ee9e]/18"
              >
                <span className="flex items-center gap-2.5">
                  <Gift className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Tạo thiệp gửi tặng</span>
                </span>
                <span className="text-[11px] font-medium text-[#f6ee9e]/80 whitespace-nowrap shrink-0">
                  Tùy chỉnh
                </span>
              </button>

              {stage !== 'passcode' && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    setStage('passcode');
                  }}
                  className="flex min-h-11 w-full items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-left text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <span className="flex items-center gap-2.5">
                    <Lock className="h-4 w-4 shrink-0 text-[#86efac]" aria-hidden="true" />
                    <span>Khóa pass</span>
                  </span>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                    Màn hình khóa
                  </span>
                </button>
              )}
            </div>
          </nav>
        </>
      )}

      {/* Main Interactive Stage */}
      <main className="relative min-h-[100dvh] w-full">
        {stage === 'passcode' && (
          <PasscodeModal
            expectedPasscode={activeCard.passcode}
            onUnlock={handleUnlockPasscode}
          />
        )}

        {/* Clean Minimal Snow-Hill Whisper Hint on Tree Stage (Direct Tap/Drag still active!) */}
        {stage === 'tree' && (
          <div
            className="pointer-events-none fixed inset-x-0 bottom-2.5 z-20 flex flex-col items-center gap-1 px-4 sm:bottom-4"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            {isMusicPlaying && activeLyric && !isMenuOpen && (
              <p
                aria-live="off"
                className="mb-1 max-w-[min(320px,calc(100vw-32px))] truncate rounded-full border border-white/15 bg-[#0b162a]/88 px-3 py-1 font-display text-[11px] font-semibold text-[#f6ee9e] shadow-sm"
              >
                {activeLyric}
              </p>
            )}
            <p className="text-center font-display text-[11px] font-semibold text-slate-600/90 sm:text-xs">
              Chạm vào cây thông để mở thiệp · Kéo ngang để xoay 3D
            </p>
          </div>
        )}

        {/* Santa & Reindeer Flyby Caption on the Snow Hill */}
        {stage === 'santa' && (
          <div
            className="fixed inset-x-0 bottom-3.5 z-20 flex flex-wrap items-center justify-center gap-2.5 px-4 sm:bottom-5"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <p
              role="status"
              aria-live="polite"
              className="rounded-full bg-white/88 px-4 py-1.5 text-center font-display text-xs font-bold text-[#1e293b] shadow-sm sm:px-5 sm:py-2 sm:text-sm"
            >
              Ông già Noel và đàn tuần lộc đang mang thiệp tới...
            </p>
            <button
              type="button"
              onClick={() => setStage('card')}
              className="rounded-full border border-slate-300 bg-white/92 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-white sm:py-2"
            >
              Mở ngay
            </button>
          </div>
        )}

        {stage === 'card' && (
          <TypewriterCardOverlay
            card={activeCard}
            onCloseToTree={() => setStage('tree')}
            onOpenCustomizer={() => setIsCustomizerOpen(true)}
          />
        )}
      </main>

      {/* Slide-Over Card Customizer & Saved Cards Library */}
      <CustomizeDrawer
        isOpen={isCustomizerOpen}
        draft={activeCard}
        savedCards={savedCards}
        onClose={() => setIsCustomizerOpen(false)}
        onDraftChange={setActiveCard}
        onSaveCard={handleSaveCard}
        onLoadSavedCard={(card) => setActiveCard(card)}
        onDeleteSavedCard={handleDeleteSavedCard}
        onPreviewFromLock={handlePreviewFromLock}
      />
    </div>
  );
}
