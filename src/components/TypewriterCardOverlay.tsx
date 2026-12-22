import { useEffect, useState } from 'react';
import { Download, RotateCcw, X } from 'lucide-react';
import type { CardDraft } from '../types/christmas';
import { exportCardAsPng } from '../utils/cardCanvasExporter';
import { CalligraphicHeading } from './CalligraphicHeading';
import { FestiveSnowPineFrame } from './FestiveSnowPineFrame';

interface TypewriterCardOverlayProps {
  card: CardDraft;
  onCloseToTree: () => void;
}

export function TypewriterCardOverlay({
  card,
  onCloseToTree,
}: TypewriterCardOverlayProps) {
  const fullMessage = card.message.trim();
  const [typedCount, setTypedCount] = useState(0);
  const [replaySeed, setReplaySeed] = useState(0);
  const [isExporting, setIsExporting] = useState(false);

  const isDone = typedCount >= fullMessage.length;

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setTypedCount(fullMessage.length);
      return;
    }

    setTypedCount(0);
    let current = 0;
    const timer = window.setInterval(() => {
      current += 1;
      setTypedCount(current);
      if (current >= fullMessage.length) {
        window.clearInterval(timer);
      }
    }, 32);

    return () => window.clearInterval(timer);
  }, [fullMessage, replaySeed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseToTree();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCloseToTree]);

  const handleDownload = async () => {
    setIsExporting(true);
    try {
      await exportCardAsPng(card);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Thiệp chúc mừng: ${card.headline}`}
      data-testid="typewriter-card-overlay"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#030a14]/76 px-5 py-16 backdrop-blur-sm sm:px-6 sm:py-20"
    >
      <FestiveSnowPineFrame
        variant="pine"
        className="max-h-[86dvh] max-w-[540px]"
      >
        <div className="max-h-[76dvh] overflow-y-auto">
          <button
            type="button"
            data-testid="close-card-button"
            onClick={onCloseToTree}
            aria-label="Đóng thiệp quay lại cây thông"
            className="absolute top-3 right-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-black/25 text-[#d4e3da] transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6e28b]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          <CalligraphicHeading
            text={card.headline}
            as="h2"
            className="px-7 text-[32px] sm:text-[40px]"
            startDelayMs={120}
            charStepMs={48}
          />

          {/* Thick recessed velvet letter paper inside card */}
          <div
            onClick={() => {
              if (!isDone) setTypedCount(fullMessage.length);
            }}
            className="mt-5 min-h-[135px] rounded-2xl border-2 border-[#f6e28b]/22 bg-black/28 p-5 text-left font-display text-[15px] leading-[1.85] text-[#f3f7f4] shadow-[inset_0_4px_14px_rgba(0,0,0,0.45)] sm:min-h-[165px] sm:p-6 sm:text-[16.5px]"
          >
            <p className="whitespace-pre-line">
              <span>{fullMessage.slice(0, typedCount)}</span>
              <span
                aria-hidden="true"
                className="animate-cursor-blink ml-0.5 inline-block h-[1.15em] w-[2px] translate-y-[2px] bg-[#f6e28b] align-baseline"
              />
            </p>

            {isDone && (
              <div
                data-testid="card-signature"
                className="mt-6 flex justify-end"
              >
                <CalligraphicHeading
                  text={`— ${card.sender}`}
                  as="p"
                  className="justify-end text-right text-[24px] sm:text-[26px]"
                  startDelayMs={60}
                  charStepMs={45}
                />
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#f6e28b]/25 pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setReplaySeed((s) => s + 1)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/18 bg-white/6 px-3 py-1.5 text-xs font-medium text-[#d9e5de] whitespace-nowrap transition-colors hover:bg-white/14 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Gõ lại</span>
              </button>

              <button
                type="button"
                onClick={handleDownload}
                disabled={isExporting}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/18 bg-white/6 px-3 py-1.5 text-xs font-medium text-[#d9e5de] whitespace-nowrap transition-colors hover:bg-white/14 hover:text-white disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isExporting ? 'Đang tải...' : 'Tải ảnh'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onCloseToTree}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#f6e28b] px-4 py-1.5 font-display text-xs font-bold text-[#091827] whitespace-nowrap shadow-[0_4px_0_#a18229,0_8px_20px_rgba(246,226,139,0.35)] transition-all hover:bg-[#fef08a] active:translate-y-0.5"
            >
              <span>Đóng thiệp</span>
            </button>
          </div>
        </div>
      </FestiveSnowPineFrame>
    </div>
  );
}
