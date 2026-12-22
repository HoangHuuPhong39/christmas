import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Heart,
  HeartHandshake,
  Home,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { RELATIONSHIP_OPTIONS } from '../data/relationshipWishes';
import type { RelationshipId } from '../types/christmas';
import { FestiveSnowPineFrame } from './FestiveSnowPineFrame';

interface WelcomeIntroModalProps {
  onConfirm: (name: string, relationship: RelationshipId) => void;
}

function RelationshipIcon({ id }: { id: RelationshipId }) {
  switch (id) {
    case 'bo':
    case 'me':
      return <Home className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'nguoiyeu':
      return <Heart className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'crush':
      return <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'banbe':
      return <Users className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'anh':
    case 'chi':
      return <HeartHandshake className="h-4 w-4 shrink-0" aria-hidden="true" />;
    default:
      return <User className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
}

export function WelcomeIntroModal({ onConfirm }: WelcomeIntroModalProps) {
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState<RelationshipId | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsDropdownOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isDropdownOpen]);

  const selectedOption =
    RELATIONSHIP_OPTIONS.find((opt) => opt.id === relationship) ?? null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      setErrorMsg('Cho Phong biết tên của bạn trước nhé!');
      return;
    }
    if (!relationship) {
      setErrorMsg('Chọn xem bạn là ai nữa nha!');
      return;
    }
    setErrorMsg(null);
    onConfirm(cleaned, relationship);
  };

  const isReady = name.trim().length > 0 && relationship !== null;

  return (
    <div className="relative z-20 flex min-h-[100dvh] items-center justify-center px-5 py-16 sm:py-20">
      <FestiveSnowPineFrame variant="navy" className="max-w-[400px]">
        <form
          onSubmit={handleSubmit}
          data-testid="welcome-intro-modal"
          aria-label="Nhập tên và chọn bạn là ai để mở đêm Giáng Sinh"
        >
          <h1 className="text-center font-editorial text-3xl font-bold tracking-tight text-[#f6e28b] sm:text-[36px]">
            Chào mùa Giáng Sinh
          </h1>
          <p className="mt-1 text-center text-xs text-slate-300">
            Điền chút thông tin nhỏ để mở quà nhé
          </p>

          {/* Name Input */}
          <div className="mt-6">
            <label
              htmlFor="viewer-name-input"
              className="block font-display text-xs font-semibold text-slate-200"
            >
              Tên của bạn
            </label>
            <input
              id="viewer-name-input"
              data-testid="intro-name-input"
              type="text"
              autoFocus
              maxLength={32}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Ví dụ: Mẹ yêu, Lan Anh, Minh..."
              className="mt-1.5 min-h-11 w-full rounded-2xl border-2 border-white/15 bg-[#060f1e]/90 px-4 py-2.5 text-sm text-white placeholder:text-slate-400 shadow-inner transition-colors focus:border-[#f6e28b] focus:outline-none"
            />
          </div>

          {/* Dropdown Selector ("Bạn là ai") */}
          <div className="mt-4" ref={dropdownRef}>
            <span className="block font-display text-xs font-semibold text-slate-200">
              Bạn là ai
            </span>
            <div className="relative mt-1.5">
              <button
                type="button"
                data-testid="relationship-dropdown-trigger"
                aria-haspopup="listbox"
                aria-expanded={isDropdownOpen}
                onClick={() => setIsDropdownOpen((open) => !open)}
                className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-2xl border-2 bg-[#060f1e]/90 px-4 py-2.5 text-left text-sm shadow-inner transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6e28b] ${
                  isDropdownOpen
                    ? 'border-[#f6e28b] text-white'
                    : selectedOption
                      ? 'border-[#f6e28b]/50 text-white'
                      : 'border-white/15 text-slate-400 hover:border-white/30'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {selectedOption ? (
                    <>
                      <span className="text-[#f6e28b]">
                        <RelationshipIcon id={selectedOption.id} />
                      </span>
                      <span className="font-semibold text-white">
                        {selectedOption.label}
                      </span>
                    </>
                  ) : (
                    <span>Chọn mối quan hệ...</span>
                  )}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#f6e28b] transition-transform duration-200 ${
                    isDropdownOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isDropdownOpen && (
                <div
                  role="listbox"
                  aria-label="Danh sách mối quan hệ"
                  data-testid="relationship-dropdown-list"
                  className="animate-panel-rise absolute inset-x-0 top-[calc(100%+6px)] z-40 max-h-56 overflow-y-auto rounded-2xl border-2 border-[#f6e28b]/50 bg-[#081326] p-1.5 shadow-[0_24px_56px_rgba(0,0,0,0.88)]"
                >
                  {RELATIONSHIP_OPTIONS.map((opt) => {
                    const isSelected = relationship === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        data-testid={`rel-${opt.id}`}
                        onClick={() => {
                          setRelationship(opt.id);
                          setIsDropdownOpen(false);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                          isSelected
                            ? 'bg-[#f6e28b] text-[#091827]'
                            : 'text-slate-100 hover:bg-white/10'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <RelationshipIcon id={opt.id} />
                          <span>{opt.label}</span>
                        </span>
                        {isSelected && (
                          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Error feedback */}
          <p
            role={errorMsg ? 'alert' : undefined}
            className="mt-3 min-h-[18px] text-center text-xs font-medium text-rose-300"
          >
            {errorMsg ?? ''}
          </p>

          {/* Confirm Button */}
          <button
            type="submit"
            data-testid="intro-ok-button"
            className={`mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl font-display text-sm font-bold tracking-wide transition-all active:scale-[0.98] ${
              isReady
                ? 'bg-[#f6e28b] text-[#091827] shadow-[0_6px_0_#a18229,0_12px_28px_rgba(246,226,139,0.4)] hover:bg-[#fef08a] active:translate-y-0.5'
                : 'border-2 border-[#f6e28b]/30 bg-[#f6e28b]/16 text-[#fef08a] hover:bg-[#f6e28b]/24'
            }`}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>OK · Vào đêm Giáng Sinh</span>
          </button>
        </form>
      </FestiveSnowPineFrame>
    </div>
  );
}
