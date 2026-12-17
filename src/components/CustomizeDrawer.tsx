import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Lock,
  Play,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  HOLIDAY_TRACKS,
  RECIPIENT_CATEGORIES,
  WISH_TEMPLATES,
} from '../data/christmasContent';
import type {
  CardDraft,
  RecipientCategory,
  SavedCard,
} from '../types/christmas';
import { exportCardAsPng } from '../utils/cardCanvasExporter';
import {
  buildShareableCardUrl,
  hasValidationErrors,
  validateCardDraft,
  type CardValidationErrors,
} from '../utils/cardCodec';
import { sanitizePasscode } from '../utils/passcode';

interface CustomizeDrawerProps {
  isOpen: boolean;
  draft: CardDraft;
  savedCards: SavedCard[];
  onClose: () => void;
  onDraftChange: (next: CardDraft) => void;
  onSaveCard: (validDraft: CardDraft) => void;
  onLoadSavedCard: (card: SavedCard) => void;
  onDeleteSavedCard: (id: string) => void;
  onPreviewFromLock: (validDraft: CardDraft) => void;
}

export function CustomizeDrawer({
  isOpen,
  draft,
  savedCards,
  onClose,
  onDraftChange,
  onSaveCard,
  onLoadSavedCard,
  onDeleteSavedCard,
  onPreviewFromLock,
}: CustomizeDrawerProps) {
  const [activeTab, setActiveTab] = useState<'editor' | 'saved'>('editor');
  const [category, setCategory] = useState<RecipientCategory>('friends');
  const [errors, setErrors] = useState<CardValidationErrors>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const templates = WISH_TEMPLATES.filter((w) => w.category === category);

  const updateField = <K extends keyof CardDraft>(key: K, value: CardDraft[K]) => {
    onDraftChange({ ...draft, [key]: value });
    if (key in errors) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key as keyof CardValidationErrors];
        return next;
      });
    }
    if (statusMessage) setStatusMessage(null);
  };

  const runValidation = (): boolean => {
    const nextErrors = validateCardDraft(draft);
    setErrors(nextErrors);
    return !hasValidationErrors(nextErrors);
  };

  const handleSave = () => {
    if (!runValidation()) {
      setStatusMessage(null);
      return;
    }
    onSaveCard(draft);
    setStatusMessage('Đã lưu tấm thiệp vào danh sách của bạn.');
  };

  const handleCopyLink = async () => {
    if (!runValidation()) {
      setStatusMessage(null);
      return;
    }
    const url = buildShareableCardUrl(window.location.href, draft);
    setShareUrl(url);
    try {
      await navigator.clipboard.writeText(url);
      setStatusMessage(
        'Đã sao chép liên kết gửi tặng! Người nhận mở ra sẽ nhập pass và xem cây thông của riêng họ.',
      );
    } catch {
      setStatusMessage('Liên kết gửi tặng đã sẵn sàng bên dưới để bạn sao chép.');
    }
  };

  const handleDownloadPng = async () => {
    if (!runValidation()) {
      setStatusMessage(null);
      return;
    }
    setIsExporting(true);
    try {
      await exportCardAsPng(draft);
      setStatusMessage('Đã tải xuống ảnh thiệp Giáng Sinh (PNG).');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePreview = () => {
    if (!runValidation()) {
      setStatusMessage(null);
      return;
    }
    onPreviewFromLock(draft);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tùy chỉnh thiệp Giáng Sinh gửi tặng bạn bè và gia đình"
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
    >
      <div className="flex h-[100dvh] w-full max-w-[520px] flex-col border-l border-white/12 bg-[#0c1627] text-slate-100 shadow-2xl">
        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5 sm:px-5 sm:py-4"
          style={{ paddingTop: 'max(0.875rem, env(safe-area-inset-top))' }}
        >
          <div>
            <h2 className="font-display text-lg font-bold text-[#f6ee9e]">
              Tùy chỉnh thiệp gửi tặng
            </h2>
            <p className="text-xs text-slate-400">
              Đặt mật khẩu bí mật, viết lời chúc và gửi liên kết cho người thân
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng tùy chỉnh thiệp"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-200 transition-colors hover:bg-white/10"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="border-b border-white/10 px-5 py-3">
          <div
            role="tablist"
            aria-label="Chế độ bảng tùy chỉnh"
            className="inline-flex rounded-lg border border-white/10 bg-[#070f1d] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'editor'}
              onClick={() => setActiveTab('editor')}
              className={`min-h-9 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'editor'
                  ? 'bg-[#1c2b46] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Soạn thiệp mới
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'saved'}
              onClick={() => setActiveTab('saved')}
              className={`min-h-9 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'saved'
                  ? 'bg-[#1c2b46] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Thiệp đã lưu ({savedCards.length})
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {activeTab === 'editor' ? (
            <div className="space-y-5">
              {/* Passcode & Hint */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="custom-passcode"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Mật khẩu 4 chữ số <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="custom-passcode"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={draft.passcode}
                    onChange={(e) =>
                      updateField('passcode', sanitizePasscode(e.target.value))
                    }
                    placeholder="1010"
                    aria-invalid={Boolean(errors.passcode)}
                    className={`mt-1.5 min-h-10 w-full rounded-lg border bg-[#070f1d] px-3 py-2 font-mono text-base tracking-widest text-white focus:border-[#f6ee9e] focus:outline-none sm:text-sm ${
                      errors.passcode ? 'border-rose-400' : 'border-white/15'
                    }`}
                  />
                  {errors.passcode && (
                    <p role="alert" className="mt-1 text-xs text-rose-300">
                      {errors.passcode}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="custom-hint"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Gợi ý mật khẩu (hiển thị dưới bàn phím)
                  </label>
                  <input
                    id="custom-hint"
                    type="text"
                    maxLength={60}
                    value={draft.passcodeHint}
                    onChange={(e) => updateField('passcodeHint', e.target.value)}
                    placeholder="Ví dụ: Ngày sinh nhật của cậu"
                    className="mt-1.5 min-h-10 w-full rounded-lg border border-white/15 bg-[#070f1d] px-3 py-2 text-base text-white placeholder:text-slate-500 focus:border-[#f6ee9e] focus:outline-none sm:text-sm"
                  />
                </div>
              </div>

              {/* Wish Templates by Recipient */}
              <div className="border-t border-white/10 pt-4">
                <span className="block text-xs font-medium text-slate-300">
                  Mẫu lời chúc gợi ý nhanh
                </span>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {RECIPIENT_CATEGORIES.map((cat) => {
                    const active = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`min-h-8 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'bg-[#213352] text-[#f6ee9e]'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        onDraftChange({
                          ...draft,
                          headline: tpl.headline,
                          message: tpl.message,
                        });
                        setErrors((prev) => ({
                          ...prev,
                          headline: undefined,
                          message: undefined,
                        }));
                      }}
                      className="rounded-lg border border-white/10 bg-[#081222] px-3 py-2.5 text-left transition-colors hover:border-[#f6ee9e]/50"
                    >
                      <p className="text-xs font-semibold text-[#f6ee9e]">
                        {tpl.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-300">
                        {tpl.message}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Card Text Fields */}
              <div className="space-y-3.5 border-t border-white/10 pt-4">
                <div>
                  <label
                    htmlFor="custom-headline"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Tiêu đề thiệp <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="custom-headline"
                    type="text"
                    maxLength={60}
                    value={draft.headline}
                    onChange={(e) => updateField('headline', e.target.value)}
                    placeholder="Giáng Sinh vui vẻ nhé!"
                    aria-invalid={Boolean(errors.headline)}
                    className={`mt-1.5 min-h-10 w-full rounded-lg border bg-[#070f1d] px-3 py-2 text-base text-white focus:border-[#f6ee9e] focus:outline-none sm:text-sm ${
                      errors.headline ? 'border-rose-400' : 'border-white/15'
                    }`}
                  />
                  {errors.headline && (
                    <p role="alert" className="mt-1 text-xs text-rose-300">
                      {errors.headline}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="custom-recipient"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Tên người nhận <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="custom-recipient"
                      type="text"
                      maxLength={60}
                      value={draft.recipient}
                      onChange={(e) => updateField('recipient', e.target.value)}
                      placeholder="Ví dụ: Ba Mẹ, Minh Thư..."
                      aria-invalid={Boolean(errors.recipient)}
                      className={`mt-1.5 min-h-10 w-full rounded-lg border bg-[#070f1d] px-3 py-2 text-base text-white focus:border-[#f6ee9e] focus:outline-none sm:text-sm ${
                        errors.recipient ? 'border-rose-400' : 'border-white/15'
                      }`}
                    />
                    {errors.recipient && (
                      <p role="alert" className="mt-1 text-xs text-rose-300">
                        {errors.recipient}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="custom-sender"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Tên người gửi <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="custom-sender"
                      type="text"
                      maxLength={60}
                      value={draft.sender}
                      onChange={(e) => updateField('sender', e.target.value)}
                      placeholder="Tên của bạn"
                      aria-invalid={Boolean(errors.sender)}
                      className={`mt-1.5 min-h-10 w-full rounded-lg border bg-[#070f1d] px-3 py-2 text-base text-white focus:border-[#f6ee9e] focus:outline-none sm:text-sm ${
                        errors.sender ? 'border-rose-400' : 'border-white/15'
                      }`}
                    />
                    {errors.sender && (
                      <p role="alert" className="mt-1 text-xs text-rose-300">
                        {errors.sender}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="custom-message"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Lời chúc Giáng Sinh <span className="text-rose-400">*</span>
                    </label>
                    <span className="text-xs text-slate-400 tabular-nums">
                      {draft.message.length}/360
                    </span>
                  </div>
                  <textarea
                    id="custom-message"
                    rows={4}
                    maxLength={360}
                    value={draft.message}
                    onChange={(e) => updateField('message', e.target.value)}
                    placeholder="Viết lời chúc sẽ tự động chạy chữ khi mở cây thông..."
                    aria-invalid={Boolean(errors.message)}
                    className={`mt-1.5 w-full rounded-lg border bg-[#070f1d] px-3 py-2 text-base leading-relaxed text-white focus:border-[#f6ee9e] focus:outline-none sm:text-sm ${
                      errors.message ? 'border-rose-400' : 'border-white/15'
                    }`}
                  />
                  {errors.message && (
                    <p role="alert" className="mt-1 text-xs text-rose-300">
                      {errors.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="custom-track"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Nhạc nền đi kèm thiệp
                  </label>
                  <select
                    id="custom-track"
                    value={draft.trackId}
                    onChange={(e) => updateField('trackId', e.target.value)}
                    className="mt-1.5 min-h-10 w-full rounded-lg border border-white/15 bg-[#070f1d] px-3 py-2 text-base text-white focus:border-[#f6ee9e] focus:outline-none sm:text-sm"
                  >
                    {HOLIDAY_TRACKS.map((track) => (
                      <option key={track.id} value={track.id}>
                        {track.vietnameseTitle} ({track.title})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {statusMessage && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-lg border border-emerald-400/30 bg-emerald-950/60 p-3.5 text-xs text-emerald-100"
                >
                  <div className="flex items-start gap-2">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p>{statusMessage}</p>
                      {shareUrl && (
                        <input
                          type="text"
                          readOnly
                          aria-label="Liên kết thiệp Giáng Sinh đã tạo"
                          value={shareUrl}
                          onFocus={(e) => e.currentTarget.select()}
                          className="mt-2 w-full rounded border border-white/15 bg-[#070f1d] px-2.5 py-1.5 font-mono text-[11px] text-slate-200"
                        />
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Saved Cards Tab */
            <div className="space-y-3" data-testid="saved-cards-list">
              {savedCards.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#070f1d] px-5 py-10 text-center">
                  <p className="font-display text-base font-semibold text-white">
                    Chưa có thiệp nào được lưu
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Chuyển sang mục “Soạn thiệp mới” để tạo và lưu thiệp cho bạn
                    bè, người thân.
                  </p>
                </div>
              ) : (
                savedCards.map((card) => (
                  <article
                    key={card.id}
                    className="rounded-xl border border-white/12 bg-[#081120] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-[#f6ee9e]">
                          {card.headline} · Pass: {card.passcode}
                        </p>
                        <h3 className="mt-1 truncate font-display text-sm font-bold text-white">
                          Gửi {card.recipient}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteSavedCard(card.id)}
                        aria-label={`Xóa thiệp gửi ${card.recipient}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 text-slate-400 transition-colors hover:border-rose-400/50 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-300">
                      “{card.message}”
                    </p>
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      Từ {card.sender}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadSavedCard(card);
                          onPreviewFromLock(card);
                        }}
                        aria-label={`Mở thử thiệp gửi ${card.recipient}`}
                        className="inline-flex min-h-8 items-center gap-1.5 rounded-md bg-[#1e314f] px-3 py-1 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-[#294168]"
                      >
                        <Play className="h-3 w-3 text-[#f6ee9e]" aria-hidden="true" />
                        <span>Mở thử</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onLoadSavedCard(card);
                          setActiveTab('editor');
                        }}
                        aria-label={`Chỉnh sửa thiệp gửi ${card.recipient}`}
                        className="inline-flex min-h-8 items-center rounded-md border border-white/12 px-3 py-1 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 hover:bg-white/10"
                      >
                        Chỉnh sửa
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer Actions when Editing */}
        {activeTab === 'editor' && (
          <div
            className="border-t border-white/10 bg-[#08101e] px-4 py-3.5 sm:px-5 sm:py-4"
            style={{ paddingBottom: 'max(0.875rem, env(safe-area-inset-bottom))' }}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#f6ee9e] px-3.5 py-2 text-xs font-bold text-[#0b2318] whitespace-nowrap shrink-0 transition-colors hover:bg-[#fef08a]"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sao chép link gửi tặng</span>
              </button>

              <button
                type="button"
                onClick={handleSave}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-white/10"
              >
                <Save className="h-3.5 w-3.5 text-[#f6ee9e]" aria-hidden="true" />
                <span>Lưu thiệp</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={isExporting}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-white/10 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5 text-[#f6ee9e]" aria-hidden="true" />
                <span>PNG</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handlePreview}
              className="mt-2.5 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#13223b] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#1a2e50]"
            >
              <Lock className="h-3.5 w-3.5 text-[#86efac]" aria-hidden="true" />
              <span>Xem thử ngay từ màn hình nhập pass</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
