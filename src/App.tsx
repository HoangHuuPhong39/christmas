import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { ChristmasMusicEngine } from './audio/christmasSynth';
import { PhotoLightbox } from './components/PhotoLightbox';
import { PhotoUploadModal } from './components/PhotoUploadModal';
import { TypewriterCardOverlay } from './components/TypewriterCardOverlay';
import { WelcomeIntroModal } from './components/WelcomeIntroModal';
import { WinterNightScene } from './components/WinterNightScene';
import { DEFAULT_CARD_DRAFT, HOLIDAY_TRACKS } from './data/christmasContent';
import { buildPersonalizedCard } from './data/relationshipWishes';
import type {
  CardDraft,
  ExperienceStage,
  RelationshipId,
  TreePhotoItem,
} from './types/christmas';
import {
  getChristmasCountdown,
  padCountdownUnit,
  type CountdownSnapshot,
} from './utils/countdown';

export default function App() {
  const [stage, setStage] = useState<ExperienceStage>('intro');
  const [activeCard, setActiveCard] = useState<CardDraft>(DEFAULT_CARD_DRAFT);
  const [assemblyKey, setAssemblyKey] = useState(0);
  const [santaFlightKey, setSantaFlightKey] = useState(0);
  const [hasViewedCard, setHasViewedCard] = useState(false);

  // User photos (2-6) attached onto the 3D Christmas tree
  const [treePhotos, setTreePhotos] = useState<TreePhotoItem[]>([]);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [lightboxPhotoId, setLightboxPhotoId] = useState<string | null>(null);

  const [countdown, setCountdown] = useState<CountdownSnapshot>(() =>
    getChristmasCountdown(new Date()),
  );

  // Audio engine (defaults to /audio/christmas.mp3)
  const synthRef = useRef<ChristmasMusicEngine | null>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);

  const defaultTrack = HOLIDAY_TRACKS[0];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getChristmasCountdown(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const engine = new ChristmasMusicEngine();
    engine.setVolume(0.68);
    engine.setMuted(false);
    synthRef.current = engine;
    return () => {
      engine.dispose();
      synthRef.current = null;
    };
  }, []);

  const handleToggleMusic = () => {
    const engine = synthRef.current;
    if (!engine) return;
    if (isMusicPlaying) {
      engine.pause();
      setIsMusicPlaying(false);
    } else {
      engine.play(defaultTrack, false);
      setIsMusicPlaying(true);
    }
  };

  const handleIntroConfirm = (
    name: string,
    relationship: RelationshipId,
    customRelationship?: string,
  ) => {
    const personalized = buildPersonalizedCard(
      name,
      relationship,
      customRelationship,
    );
    setActiveCard(personalized);
    setHasViewedCard(false);
    setAssemblyKey((k) => k + 1);
    setStage('tree');

    const engine = synthRef.current;
    if (engine && !isMusicPlaying) {
      engine.play(defaultTrack, false);
      setIsMusicPlaying(true);
    }
  };

  const handleTreeTap = () => {
    // 1st tap: Summon Santa & Reindeer flying from afar to deliver the personalized card
    if (!hasViewedCard) {
      setSantaFlightKey((k) => k + 1);
      setStage('santa');
      synthRef.current?.playSantaSleighChime();
      return;
    }

    // 2nd tap (after card viewed): Open 2-6 photo picker to hang photos on the 3D tree
    setIsPhotoModalOpen(true);
  };

  const handleCloseCard = () => {
    setHasViewedCard(true);
    setStage('tree');
  };

  const handleAttachPhotos = (nextPhotos: TreePhotoItem[]) => {
    setTreePhotos(nextPhotos);
    setIsPhotoModalOpen(false);
    synthRef.current?.playSantaSleighChime();
  };

  return (
    <div
      data-testid="christmas-experience"
      data-stage={stage}
      className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#030814] text-slate-100"
    >
      {/* 3D Particle Christmas Tree, Aurora, Detailed Crystalline Snowflakes, 3D Polaroid Photos & Santa Flyby */}
      <WinterNightScene
        stage={stage}
        snowIntensity="heavy"
        assemblyKey={assemblyKey}
        santaFlightKey={santaFlightKey}
        photos={treePhotos}
        onTreeTap={handleTreeTap}
        onPhotoTap={(photo) => setLightboxPhotoId(photo.id)}
        onSantaFlightComplete={() => setStage('card')}
      />

      {/* Minimal Top Bar: Compact Countdown (Left) + Single Music Toggle (Right) */}
      <header
        className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-2 px-3 py-3 sm:px-5 sm:py-4"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div
          aria-label="Đếm ngược Giáng Sinh"
          className="festive-glass pointer-events-auto flex items-center gap-2 rounded-full border border-white/12 px-3.5 py-1.5 text-xs"
        >
          <span className="font-display text-xs font-bold tracking-wide text-[#f6e28b] sm:text-sm">
            {countdown.isChristmasDay
              ? `Merry Christmas ${countdown.targetYear}`
              : `Noel ${countdown.targetYear}`}
          </span>
          {!countdown.isChristmasDay && (
            <span className="font-mono text-[11px] text-slate-200 tabular-nums">
              {padCountdownUnit(countdown.days)}n{' '}
              {padCountdownUnit(countdown.hours)}:
              {padCountdownUnit(countdown.minutes)}:
              {padCountdownUnit(countdown.seconds)}
            </span>
          )}
        </div>

        {stage !== 'intro' && (
          <button
            type="button"
            data-testid="music-toggle-button"
            onClick={handleToggleMusic}
            aria-label={isMusicPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc Giáng Sinh'}
            title={isMusicPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc'}
            className="festive-glass pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-[#f6e28b] transition-transform hover:border-[#f6e28b]/55 active:scale-95"
          >
            {isMusicPlaying ? (
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />
            )}
          </button>
        )}
      </header>

      {/* Main Stage */}
      <main className="relative min-h-[100dvh] w-full">
        {stage === 'intro' && (
          <WelcomeIntroModal onConfirm={handleIntroConfirm} />
        )}

        {/* Subtle Whisper Guidance on the Snowy Hill */}
        {stage === 'tree' && !isPhotoModalOpen && !lightboxPhotoId && (
          <div
            className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex flex-col items-center gap-1.5 px-4 sm:bottom-5"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            {!hasViewedCard && (
              <p
                data-testid="tree-hint-text"
                className="rounded-full bg-[#061224]/70 px-4 py-1.5 text-center font-display text-xs font-semibold text-slate-100 backdrop-blur-sm"
              >
                Chạm vào cây thông để đón Ông Già Noel
              </p>
            )}

            {hasViewedCard && treePhotos.length === 0 && (
              <p
                data-testid="tree-hint-text"
                className="rounded-full bg-[#061224]/75 px-4 py-1.5 text-center font-display text-xs font-semibold text-[#f6e28b] backdrop-blur-sm"
              >
                Chạm vào cây thông lần nữa để gắn 2–6 ảnh kỷ niệm của bạn
              </p>
            )}

            {treePhotos.length > 0 && (
              <div className="pointer-events-auto flex max-w-[calc(100vw-24px)] items-center gap-2 rounded-full bg-[#061224]/78 px-3.5 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur-sm sm:gap-2.5 sm:px-4 sm:text-xs">
                <span className="truncate">
                  <span className="sm:hidden">Xoay 3D · Chạm ảnh</span>
                  <span className="hidden sm:inline">
                    Kéo ngang xoay 3D · Chạm ảnh để phóng to
                  </span>
                </span>
                <span aria-hidden="true" className="shrink-0 text-white/30">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => setIsPhotoModalOpen(true)}
                  className="shrink-0 whitespace-nowrap text-[#f6e28b] underline-offset-2 hover:underline"
                >
                  Đổi ảnh
                </button>
                <span aria-hidden="true" className="shrink-0 text-white/30">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => setStage('card')}
                  className="shrink-0 whitespace-nowrap text-emerald-300 underline-offset-2 hover:underline"
                >
                  Xem thiệp
                </button>
              </div>
            )}
          </div>
        )}

        {/* Santa & Reindeer Flyby Caption */}
        {stage === 'santa' && (
          <div
            className="fixed inset-x-0 bottom-4 z-20 flex flex-wrap items-center justify-center gap-2.5 px-4 sm:bottom-5"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <p
              role="status"
              aria-live="polite"
              className="festive-glass rounded-full border border-[#f6e28b]/30 px-4 py-1.5 text-center font-display text-xs font-bold text-[#f6e28b] sm:text-sm"
            >
              Ông già Noel và đàn tuần lộc đang mang thiệp tới...
            </p>
            <button
              type="button"
              data-testid="skip-santa-button"
              onClick={() => setStage('card')}
              className="rounded-full bg-[#f6e28b] px-3.5 py-1.5 font-display text-xs font-bold text-[#091827] shadow-sm transition-colors hover:bg-[#fef08a]"
            >
              Mở ngay
            </button>
          </div>
        )}

        {/* Personalized Greeting Card Overlay */}
        {stage === 'card' && (
          <TypewriterCardOverlay
            card={activeCard}
            onCloseToTree={handleCloseCard}
          />
        )}

        {/* 2-6 Photo Picker Modal */}
        {isPhotoModalOpen && (
          <PhotoUploadModal
            initialPhotos={treePhotos}
            onConfirm={handleAttachPhotos}
            onClose={() => setIsPhotoModalOpen(false)}
          />
        )}

        {/* Polaroid Photo Zoom Lightbox */}
        {lightboxPhotoId && treePhotos.length > 0 && (
          <PhotoLightbox
            photos={treePhotos}
            activeId={lightboxPhotoId}
            onChangeActive={setLightboxPhotoId}
            onEditPhotos={() => {
              setLightboxPhotoId(null);
              setIsPhotoModalOpen(true);
            }}
            onClose={() => setLightboxPhotoId(null)}
          />
        )}
      </main>
    </div>
  );
}
