import test from 'node:test';
import assert from 'node:assert/strict';
import type { CardDraft } from '../types/christmas';
import {
  buildShareableCardUrl,
  decodeCardFromParam,
  encodeCardToParam,
  hasValidationErrors,
  validateCardDraft,
} from './cardCodec';

const sampleCard: CardDraft = {
  passcode: '2512',
  passcodeHint: 'Ngày Giáng Sinh',
  headline: 'Chào Công Chúa',
  recipient: 'Thảo Vy',
  message: 'Noel này chẳng ước gì cao sang, chỉ mong cậu luôn bình an và hạnh phúc.',
  sender: 'Hải Đăng',
  trackId: 'jingle-bells',
};

test('round-trips Vietnamese diacritics and passcode cleanly through URL encoding', () => {
  const encoded = encodeCardToParam(sampleCard);
  assert.ok(/^[A-Za-z0-9_-]+$/.test(encoded), 'Encoded string should be URL-safe base64');
  const decoded = decodeCardFromParam(encoded);
  assert.deepEqual(decoded, sampleCard);
});

test('returns null on corrupted or empty tokens', () => {
  assert.equal(decodeCardFromParam(''), null);
  assert.equal(decodeCardFromParam('%%%not-valid-base64%%%'), null);
  assert.equal(decodeCardFromParam(null), null);
});

test('validates passcode format and required Vietnamese fields', () => {
  const validErrors = validateCardDraft(sampleCard);
  assert.equal(hasValidationErrors(validErrors), false);

  const emptyErrors = validateCardDraft({
    ...sampleCard,
    passcode: '12',
    headline: '   ',
    recipient: '',
    message: 'Ngắn',
    sender: '',
  });
  assert.equal(hasValidationErrors(emptyErrors), true);
  assert.ok(emptyErrors.passcode);
  assert.ok(emptyErrors.headline);
  assert.ok(emptyErrors.recipient);
  assert.ok(emptyErrors.message);
  assert.ok(emptyErrors.sender);
});

test('builds clean shareable URL preserving card payload', () => {
  const url = buildShareableCardUrl('https://noel.example.com/?old=1#section', sampleCard);
  assert.ok(url.startsWith('https://noel.example.com/?card='));
  const token = new URL(url).searchParams.get('card');
  assert.deepEqual(decodeCardFromParam(token), sampleCard);
});
