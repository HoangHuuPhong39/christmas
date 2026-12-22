import { useEffect, useState } from 'react';
import { LockKeyhole, Sparkles, X } from 'lucide-react';
import {
  PASSCODE_LENGTH,
  removeLastPasscodeDigit,
  verifyPasscode,
} from '../utils/passcode';

interface PasscodeModalProps {
  expectedPasscode: string;
  onUnlock: () => void;
}

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function PasscodeModal({
  expectedPasscode,
  onUnlock,
}: PasscodeModalProps) {
  const [entered, setEntered] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);

  const handleDigit = (digit: string) => {
    if (shaking || entered.length >= PASSCODE_LENGTH) return;
    setErrorMsg(null);
    setEntered((prev) => `${prev}${digit}`.slice(0, PASSCODE_LENGTH));
  };

  const handleBackspace = () => {
    if (shaking) return;
    setErrorMsg(null);
    setEntered((prev) => removeLastPasscodeDigit(prev));
  };

  const handleConfirm = () => {
    if (shaking) return;
    const status = verifyPasscode(entered, expectedPasscode);
    if (status === 'unlocked') {
      setErrorMsg(null);
      window.setTimeout(() => {
        onUnlock();
      }, 140);
      return;
    }

    setShaking(true);
    setErrorMsg(
      status === 'incomplete'
        ? 'Nhập đủ 4 chữ số nhé!'
        : 'Sai mật khẩu rồi, thử lại nhé!',
    );
    window.setTimeout(() => {
      setShaking(false);
      if (status === 'error') {
        setEntered('');
      }
    }, 480);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        return;
      }
      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleConfirm();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const isReadyToConfirm = entered.length === PASSCODE_LENGTH;

  return (
    <div className="relative z-20 flex min-h-[100dvh] items-center justify-center px-4 py-16 sm:py-20">
      <section
        data-testid="passcode-modal"
        aria-label="Màn hình nhập mật khẩu mở quà Giáng Sinh"
        className={`festive-glass relative w-full max-w-[330px] overflow-hidden rounded-[28px] border border-[#f6e28b]/25 px-6 pt-7 pb-6 sm:px-7 sm:pt-8 sm:pb-7 ${
          shaking ? 'animate-keypad-shake border-rose-400/60' : ''
        }`}
      >
        {/* Subtle Top Gold Accent Line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#f6e28b]/75 to-transparent"
        />

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#f6e28b]/30 bg-[#f6e28b]/12 text-[#f6e28b] shadow-inner">
          <LockKeyhole className="h-5 w-5" aria-hidden="true" />
        </div>

        <h1 className="mt-3.5 text-center font-editorial text-3xl font-bold tracking-tight text-[#f6e28b]">
          Nhập mật mã Noel
        </h1>
        <p className="mt-1 text-center text-xs text-slate-300">
          Mở khóa cây thông ánh sáng và thiệp chúc mừng
        </p>

        {/* 4 Illuminated PIN Dots */}
        <div
          role="status"
          aria-label={`Đã nhập ${entered.length} trên ${PASSCODE_LENGTH} chữ số`}
          className="mt-5 flex items-center justify-center gap-4"
        >
          {Array.from({ length: PASSCODE_LENGTH }).map((_, index) => {
            const filled = index < entered.length;
            return (
              <span
                key={index}
                className={`flex h-4 w-4 items-center justify-center rounded-full border transition-all duration-150 ${
                  filled
                    ? 'scale-110 border-[#f6e28b] bg-[#f6e28b]/25 shadow-[0_0_12px_rgba(246,226,139,0.65)]'
                    : 'border-white/35 bg-white/5'
                }`}
              >
                {filled && (
                  <span className="h-2 w-2 rounded-full bg-[#fef08a]" />
                )}
              </span>
            );
          })}
        </div>

        {/* Error feedback */}
        <p
          role={errorMsg ? 'alert' : undefined}
          className="mt-2.5 min-h-[18px] text-center text-xs font-medium text-rose-300"
        >
          {errorMsg ?? ''}
        </p>

        {/* 3x4 Tactile Keypad */}
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {KEYPAD_DIGITS.map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              aria-label={`Số ${digit}`}
              className="flex h-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.07] font-display text-lg font-semibold text-white transition-all duration-150 hover:border-[#f6e28b]/40 hover:bg-white/[0.14] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6e28b]"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Xóa một chữ số"
            className="flex h-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-rose-300 transition-all duration-150 hover:border-rose-300/40 hover:bg-rose-500/15 hover:text-rose-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6e28b]"
          >
            <X className="h-5 w-5 stroke-[2.4]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => handleDigit('0')}
            aria-label="Số 0"
            className="flex h-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.07] font-display text-lg font-semibold text-white transition-all duration-150 hover:border-[#f6e28b]/40 hover:bg-white/[0.14] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6e28b]"
          >
            0
          </button>

          <button
            type="button"
            data-testid="passcode-ok-button"
            onClick={handleConfirm}
            aria-label="Xác nhận mật khẩu"
            className={`flex h-12 items-center justify-center gap-1 rounded-2xl font-display text-sm font-bold tracking-wide transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6e28b] ${
              isReadyToConfirm
                ? 'bg-[#f6e28b] text-[#091827] shadow-[0_8px_22px_rgba(246,226,139,0.4)] hover:bg-[#fef08a]'
                : 'border border-emerald-400/25 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
            }`}
          >
            {isReadyToConfirm && (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>OK</span>
          </button>
        </div>
      </section>
    </div>
  );
}
