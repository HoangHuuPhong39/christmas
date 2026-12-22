import { useRef, useState } from 'react';
import { ImagePlus, Sparkles, Trash2, X } from 'lucide-react';
import type { TreePhotoItem } from '../types/christmas';
import { CalligraphicHeading } from './CalligraphicHeading';
import { FestiveSnowPineFrame } from './FestiveSnowPineFrame';

interface PhotoUploadModalProps {
  initialPhotos: TreePhotoItem[];
  onConfirm: (photos: TreePhotoItem[]) => void;
  onClose: () => void;
}

const MIN_PHOTOS = 2;
const MAX_PHOTOS = 6;

export function PhotoUploadModal({
  initialPhotos,
  onConfirm,
  onClose,
}: PhotoUploadModalProps) {
  const [items, setItems] = useState<TreePhotoItem[]>(initialPhotos);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const remainingSlots = MAX_PHOTOS - items.length;
    if (remainingSlots <= 0) {
      setNotice(`Tối đa ${MAX_PHOTOS} ảnh trên cây thông nhé!`);
      e.target.value = '';
      return;
    }

    const accepted = files.slice(0, remainingSlots);
    const added: TreePhotoItem[] = accepted.map((file, idx) => ({
      id: `tree-photo-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      url: URL.createObjectURL(file),
      name: file.name.replace(/\.[^.]+$/, ''),
    }));

    setItems((prev) => [...prev, ...added]);
    if (files.length > remainingSlots) {
      setNotice(`Chỉ gắn tối đa ${MAX_PHOTOS} ảnh đẹp nhất thôi nha!`);
    } else {
      setNotice(null);
    }
    e.target.value = '';
  };

  const handleRemove = (id: string) => {
    setItems((prev) => prev.filter((p) => p.id !== id));
    setNotice(null);
  };

  const canConfirm = items.length >= MIN_PHOTOS && items.length <= MAX_PHOTOS;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chọn 2 đến 6 ảnh gắn lên cây thông"
      data-testid="photo-upload-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#030a14]/76 px-5 py-16 backdrop-blur-sm sm:px-6 sm:py-20"
    >
      <FestiveSnowPineFrame
        variant="navy"
        className="max-h-[86dvh] max-w-[440px]"
      >
        <div className="max-h-[76dvh] overflow-y-auto">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng chọn ảnh"
            className="absolute top-3 right-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-black/25 text-slate-300 transition-colors hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          <CalligraphicHeading
            text="Gắn ảnh lên cây thông"
            as="h2"
            className="px-7 text-[30px] sm:text-[36px]"
            startDelayMs={100}
            charStepMs={48}
          />
          <p className="mt-1.5 text-center text-xs text-slate-300">
            Chọn từ {MIN_PHOTOS} đến {MAX_PHOTOS} ảnh kỷ niệm từ máy ({items.length}/{MAX_PHOTOS})
          </p>

          {/* Hidden multi-image file picker */}
          <input
            ref={fileInputRef}
            data-testid="photo-file-input"
            type="file"
            accept="image/*"
            multiple
            onChange={handleFilesSelected}
            className="sr-only"
            aria-label="Chọn ảnh từ máy"
          />

          {/* Upload trigger area */}
          {items.length < MAX_PHOTOS && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#f6e28b]/45 bg-[#060f1e]/60 px-4 py-5 text-center shadow-inner transition-colors hover:border-[#f6e28b]/80 hover:bg-[#f6e28b]/[0.12]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f6e28b]/18 text-[#f6e28b]">
                <ImagePlus className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-display text-xs font-bold text-[#fef08a]">
                Chọn ảnh từ máy ({MAX_PHOTOS - items.length} chỗ trống)
              </span>
            </button>
          )}

          {/* Selected photo thumbnails */}
          {items.length > 0 && (
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="group relative aspect-[4/5] overflow-hidden rounded-xl border border-[#f6e28b]/35 bg-[#fffdf7] p-1 pb-3 shadow-md"
                >
                  <img
                    src={item.url}
                    alt={item.name}
                    className="h-full w-full rounded-lg object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    aria-label={`Xóa ảnh ${item.name}`}
                    className="absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-white transition-colors hover:bg-rose-600"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {notice && (
            <p role="status" className="mt-3 text-center text-xs text-amber-200">
              {notice}
            </p>
          )}

          {/* Confirm action */}
          <div className="mt-5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-2xl border border-white/18 bg-white/6 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/12"
            >
              Để sau
            </button>
            <button
              type="button"
              data-testid="confirm-attach-photos"
              disabled={!canConfirm}
              onClick={() => onConfirm(items)}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#f6e28b] px-4 py-2 font-display text-xs font-bold text-[#091827] shadow-[0_5px_0_#a18229,0_10px_24px_rgba(246,226,139,0.35)] transition-all hover:bg-[#fef08a] active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>
                {canConfirm
                  ? `Gắn ${items.length} ảnh lên cây thông`
                  : `Chọn ít nhất ${MIN_PHOTOS} ảnh`}
              </span>
            </button>
          </div>
        </div>
      </FestiveSnowPineFrame>
    </div>
  );
}
