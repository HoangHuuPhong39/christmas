import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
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
      // Ignore keyboard shortcuts if user is typing inside customize drawer inputs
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
        className={`w-full max-w-[300px] rounded-[22px] border border-white/15 bg-[#162033]/86 px-5 pt-6 pb-5 shadow-[0_24px_70px_rgba(0,0,0,0.55)] backdrop-blur-md sm:px-6 sm:pt-7 sm:pb-6 ${
          shaking ? 'animate-keypad-shake border-rose-400/50' : ''
        }`}
      >
        <h1 className="bg-gradient-to-r from-[#fde047] via-[#fef08a] to-[#86efac] bg-clip-text text-center font-display text-2xl font-bold tracking-tight text-transparent sm:text-[26px]">
          Nhập pass nha
        </h1>

        {/* 4 Circular PIN Dots */}
        <div
          role="status"
          aria-label={`Đã nhập ${entered.length} trên ${PASSCODE_LENGTH} chữ số`}
          className="mt-5 flex items-center justify-center gap-3.5"
        >
          {Array.from({ length: PASSCODE_LENGTH }).map((_, index) => {
            const filled = index < entered.length;
            return (
              <span
                key={index}
                className={`flex h-3.5 w-3.5 items-center justify-center rounded-full border transition-all duration-150 ${
                  filled
                    ? 'border-[#86efac] bg-[#86efac]/25 shadow-[0_0_10px_rgba(134,239,172,0.7)]'
                    : 'border-white/50 bg-transparent'
                }`}
              >
                {filled && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#dcfce7]" />
                )}
              </span>
            );
          })}
        </div>

        {/* Error feedback only (no password hint shown) */}
        <p
          role={errorMsg ? 'alert' : undefined}
          className="mt-2.5 min-h-[18px] text-center text-xs font-medium text-rose-300"
        >
          {errorMsg ?? ''}
        </p>

        {/* 3x4 Tactile Keypad with X (Backspace), 0, and OK (Confirm) */}
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {KEYPAD_DIGITS.map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              aria-label={`Số ${digit}`}
              className="flex h-12 items-center justify-center rounded-xl bg-[#2a3449]/90 font-display text-lg font-semibold text-white/95 transition-all duration-150 hover:bg-[#3a4763] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde047]"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Xóa một chữ số"
            className="flex h-12 items-center justify-center rounded-xl bg-[#2a3449]/90 text-[#f87171] transition-all duration-150 hover:bg-[#3a4763] hover:text-[#fca5a5] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde047]"
          >
            <X className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => handleDigit('0')}
            aria-label="Số 0"
            className="flex h-12 items-center justify-center rounded-xl bg-[#2a3449]/90 font-display text-lg font-semibold text-white/95 transition-all duration-150 hover:bg-[#3a4763] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde047]"
          >
            0
          </button>

          <button
            type="button"
            data-testid="passcode-ok-button"
            onClick={handleConfirm}
            aria-label="Xác nhận mật khẩu"
            className={`flex h-12 items-center justify-center rounded-xl font-display text-sm font-bold tracking-wide transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde047] ${
              isReadyToConfirm
                ? 'bg-gradient-to-br from-[#fde047] to-[#86efac] text-[#091827] shadow-[0_0_16px_rgba(134,239,172,0.45)] hover:brightness-105'
                : 'bg-[#2a3449]/90 text-[#86efac] hover:bg-[#3a4763]'
            }`}
          >
            OK
          </button>
        </div>
      </section>
    </div>
  );
}
