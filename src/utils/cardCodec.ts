import { HOLIDAY_TRACKS } from '../data/christmasContent';
import type { CardDraft } from '../types/christmas';
import { isValidPasscodeFormat, sanitizePasscode } from './passcode';

const VALID_TRACK_IDS = new Set(HOLIDAY_TRACKS.map((t) => t.id));

export interface CardValidationErrors {
  passcode?: string;
  headline?: string;
  recipient?: string;
  message?: string;
  sender?: string;
}

export function validateCardDraft(draft: CardDraft): CardValidationErrors {
  const errors: CardValidationErrors = {};

  if (!isValidPasscodeFormat(draft.passcode)) {
    errors.passcode = 'Mật khẩu mở thiệp cần gồm đúng 4 chữ số (ví dụ: 2412).';
  }

  if (!draft.headline.trim()) {
    errors.headline = 'Vui lòng nhập tiêu đề lời chào (ví dụ: Chào Công Chúa).';
  } else if (draft.headline.trim().length > 60) {
    errors.headline = 'Tiêu đề tối đa 60 ký tự.';
  }

  if (!draft.recipient.trim()) {
    errors.recipient = 'Vui lòng nhập tên người nhận.';
  } else if (draft.recipient.trim().length > 60) {
    errors.recipient = 'Tên người nhận tối đa 60 ký tự.';
  }

  if (!draft.message.trim()) {
    errors.message = 'Vui lòng viết lời chúc Giáng Sinh gửi tặng.';
  } else if (draft.message.trim().length < 10) {
    errors.message = 'Lời chúc nên dài ít nhất 10 ký tự để thêm trọn vẹn.';
  } else if (draft.message.trim().length > 360) {
    errors.message = 'Lời chúc tối đa 360 ký tự để hiển thị đẹp mắt.';
  }

  if (!draft.sender.trim()) {
    errors.sender = 'Vui lòng nhập tên người gửi.';
  } else if (draft.sender.trim().length > 60) {
    errors.sender = 'Tên người gửi tối đa 60 ký tự.';
  }

  return errors;
}

export function hasValidationErrors(errors: CardValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes a customized Christmas card (including 4-digit passcode, greeting, and track)
 * into a compact UTF-8 safe URL token.
 */
export function encodeCardToParam(draft: CardDraft): string {
  const compact = {
    p: sanitizePasscode(draft.passcode) || '1010',
    i: draft.passcodeHint.trim().slice(0, 60),
    h: draft.headline.trim(),
    r: draft.recipient.trim(),
    m: draft.message.trim(),
    s: draft.sender.trim(),
    k: VALID_TRACK_IDS.has(draft.trackId) ? draft.trackId : 'we-wish-you',
  };
  const json = JSON.stringify(compact);
  const utf8Bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(utf8Bytes);
}

/**
 * Decodes a URL-safe token back into a sanitized CardDraft, returning null on invalid input.
 */
export function decodeCardFromParam(token: string | null | undefined): CardDraft | null {
  if (!token || token.length > 4000) {
    return null;
  }
  try {
    const bytes = base64UrlToBytes(token);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }

    const message = typeof parsed.m === 'string' ? parsed.m.trim() : '';
    const sender = typeof parsed.s === 'string' ? parsed.s.trim() : '';
    const recipient = typeof parsed.r === 'string' ? parsed.r.trim() : '';
    const headline =
      typeof parsed.h === 'string' && parsed.h.trim()
        ? parsed.h.trim()
        : 'Chào Công Chúa';

    if (!message || !sender || !recipient) {
      return null;
    }

    const rawPass = typeof parsed.p === 'string' ? sanitizePasscode(parsed.p) : '';
    const passcode = isValidPasscodeFormat(rawPass) ? rawPass : '1010';
    const passcodeHint =
      typeof parsed.i === 'string' && parsed.i.trim()
        ? parsed.i.trim().slice(0, 60)
        : `Mật khẩu 4 số (${passcode})`;
    const trackId =
      typeof parsed.k === 'string' && VALID_TRACK_IDS.has(parsed.k)
        ? parsed.k
        : 'we-wish-you';

    return {
      passcode,
      passcodeHint,
      headline: headline.slice(0, 60),
      recipient: recipient.slice(0, 60),
      message: message.slice(0, 360),
      sender: sender.slice(0, 60),
      trackId,
    };
  } catch {
    return null;
  }
}

export function buildShareableCardUrl(baseOriginAndPath: string, draft: CardDraft): string {
  const token = encodeCardToParam(draft);
  const cleanBase = baseOriginAndPath.split('?')[0].split('#')[0];
  return `${cleanBase}?card=${encodeURIComponent(token)}`;
}
