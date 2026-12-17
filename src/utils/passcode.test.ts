import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendPasscodeDigit,
  isValidPasscodeFormat,
  removeLastPasscodeDigit,
  sanitizePasscode,
  verifyPasscode,
} from './passcode';

test('sanitizes and validates 4-digit numeric passcodes', () => {
  assert.equal(sanitizePasscode('24a12b99'), '2412');
  assert.equal(isValidPasscodeFormat('2412'), true);
  assert.equal(isValidPasscodeFormat('241'), false);
  assert.equal(isValidPasscodeFormat('abcd'), false);
});

test('unlocks on matching 4th digit and flags error on mismatch', () => {
  let state = appendPasscodeDigit('', '2', '2412');
  assert.deepEqual(state, { nextInput: '2', status: 'incomplete' });

  state = appendPasscodeDigit(state.nextInput, '4', '2412');
  state = appendPasscodeDigit(state.nextInput, '1', '2412');
  assert.equal(state.status, 'incomplete');

  const unlocked = appendPasscodeDigit(state.nextInput, '2', '2412');
  assert.deepEqual(unlocked, { nextInput: '2412', status: 'unlocked' });

  const mismatch = appendPasscodeDigit('241', '9', '2412');
  assert.deepEqual(mismatch, { nextInput: '2419', status: 'error' });
});

test('verifies passcode explicitly when pressing OK button', () => {
  assert.equal(verifyPasscode('10', '1010'), 'incomplete');
  assert.equal(verifyPasscode('1010', '1010'), 'unlocked');
  assert.equal(verifyPasscode('9999', '1010'), 'error');
});

test('removes last digit cleanly', () => {
  assert.equal(removeLastPasscodeDigit('241'), '24');
  assert.equal(removeLastPasscodeDigit(''), '');
});
