import { useEffect, useState } from 'react';
import { Download, RotateCcw, Sparkles, X } from 'lucide-react';
import type { CardDraft } from '../types/christmas';
import { exportCardAsPng } from '../utils/cardCanvasExporter';

interface TypewriterCardOverlayProps {
  card: CardDraft;
  onCloseToTree: () => void;
  onOpenCustomizer: () => void;
}

export function TypewriterCardOverlay({
  card,
  onCloseToTree,
  onOpenCustomizer,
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
    }, 38);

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
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#040c12]/65 px-3 py-14 backdrop-blur-[2px] sm:px-4 sm:py-16"
    >
      <div className="animate-card-pop relative max-h-[86dvh] w-full max-w-[540px] overflow-y-auto rounded-2xl border border-[#d8cc8f]/50 bg-[#0b2318]/95 px-5 py-6 shadow-[0_28px_80px_rgba(0,0,0,0.65)] sm:px-9 sm:py-10">
        <button
          type="button"
          onClick={onCloseToTree}
          aria-label="Đóng thiệp quay lại cây thông"
          className="absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#c7d6ce]/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5ee9e] sm:top-3.5 sm:right-3.5"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Warm Pastel-Gold Title matching Reference ("Chào Công Chúa") */}
        <h2 className="px-6 text-center font-display text-xl font-bold tracking-tight text-[#f6ee9e] sm:text-[28px] [text-wrap:balance]">
          {card.headline}
        </h2>

        {/* Typewriter Message Body */}
        <div
          onClick={() => {
            if (!isDone) setTypedCount(fullMessage.length);
          }}
          className="mt-5 min-h-[120px] text-left font-display text-[15px] leading-[1.8] text-[#f3f7f4] sm:mt-6 sm:min-h-[150px] sm:text-[16.5px] sm:leading-[1.85]"
        >
          <p className="whitespace-pre-line">
            <span>{fullMessage.slice(0, typedCount)}</span>
            <span
              aria-hidden="true"
              className="animate-cursor-blink ml-0.5 inline-block h-[1.15em] w-[2px] translate-y-[2px] bg-white align-baseline"
            />
          </p>

          {isDone && (
            <p className="mt-6 text-right font-display text-sm font-semibold text-[#f6ee9e]/90">
              — {card.sender}
            </p>
          )}
        </div>

        {/* Clean Action Footer */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#d8cc8f]/20 pt-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReplaySeed((s) => s + 1)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#d9e5de] whitespace-nowrap shrink-0 transition-colors hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Gõ lại</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={isExporting}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#d9e5de] whitespace-nowrap shrink-0 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isExporting ? 'Đang tải...' : 'Tải ảnh PNG'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCustomizer}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#f6ee9e] px-3.5 py-1.5 text-xs font-semibold text-[#0b2318] whitespace-nowrap shrink-0 transition-colors hover:bg-[#fef08a]"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tạo thiệp gửi bạn bè</span>
          </button>
        </div>
      </div>
    </div>
  );
}
