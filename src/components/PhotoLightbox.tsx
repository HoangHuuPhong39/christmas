import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus, X } from 'lucide-react';
import type { TreePhotoItem } from '../types/christmas';
import { CalligraphicHeading } from './CalligraphicHeading';

interface PhotoLightboxProps {
  photos: TreePhotoItem[];
  activeId: string;
  onChangeActive: (id: string) => void;
  onEditPhotos: () => void;
  onClose: () => void;
}

export function PhotoLightbox({
  photos,
  activeId,
  onChangeActive,
  onEditPhotos,
  onClose,
}: PhotoLightboxProps) {
  const index = Math.max(
    0,
    photos.findIndex((p) => p.id === activeId),
  );
  const active = photos[index];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        const next = photos[(index + 1) % photos.length];
        onChangeActive(next.id);
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        const prev = photos[(index - 1 + photos.length) % photos.length];
        onChangeActive(prev.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [index, photos, onChangeActive, onClose]);

  if (!active) return null;

  const goPrev = () => {
    const prev = photos[(index - 1 + photos.length) % photos.length];
    onChangeActive(prev.id);
  };

  const goNext = () => {
    const next = photos[(index + 1) % photos.length];
    onChangeActive(next.id);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh kỷ niệm trên cây thông"
      data-testid="photo-lightbox"
      onClick={onClose}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#020814]/82 px-4 py-12 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-card-pop relative flex max-w-[440px] flex-col items-center"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng ảnh"
          className="absolute -top-11 right-0 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/18 bg-white/10 text-white hover:bg-white/20"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Polaroid Frame */}
        <div className="relative rounded-2xl border border-[#f6e28b]/50 bg-[#fffdf7] p-3 pb-10 shadow-[0_30px_80px_rgba(0,0,0,0.75)] sm:p-4 sm:pb-12">
          <img
            src={active.url}
            alt={active.name}
            className="max-h-[62dvh] w-auto max-w-[min(360px,80vw)] rounded-lg object-contain"
          />
          <div className="absolute inset-x-4 bottom-2 flex justify-center">
            <CalligraphicHeading
              key={active.id}
              text={`Kỷ niệm #${index + 1} / ${photos.length}`}
              as="p"
              colorClass="text-[#1e293b]"
              className="text-[22px]"
              startDelayMs={60}
              charStepMs={42}
            />
          </div>
        </div>

        {/* Navigation & Change Photos */}
        <div className="mt-4 flex items-center gap-2.5">
          {photos.length > 1 && (
            <button
              type="button"
              onClick={goPrev}
              aria-label="Ảnh trước"
              className="festive-glass inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/18 text-white hover:border-[#f6e28b]/60"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onEditPhotos}
            className="festive-glass inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#f6e28b]/40 px-4 py-2 text-xs font-semibold text-[#f6e28b] hover:bg-[#f6e28b]/15"
          >
            <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Thêm / Đổi ảnh</span>
          </button>

          {photos.length > 1 && (
            <button
              type="button"
              onClick={goNext}
              aria-label="Ảnh tiếp theo"
              className="festive-glass inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/18 text-white hover:border-[#f6e28b]/60"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
