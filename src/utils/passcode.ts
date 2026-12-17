export const PASSCODE_LENGTH = 4;

export interface PasscodeStepResult {
  nextInput: string;
  status: 'incomplete' | 'unlocked' | 'error';
}

export function sanitizePasscode(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, PASSCODE_LENGTH);
}

export function isValidPasscodeFormat(code: string): boolean {
  return /^\d{4}$/.test(code);
}

export function appendPasscodeDigit(
  current: string,
  digit: string,
  expectedPasscode: string,
): PasscodeStepResult {
  if (!/^\d$/.test(digit) || current.length >= PASSCODE_LENGTH) {
    return { nextInput: current, status: 'incomplete' };
  }
  const nextInput = `${current}${digit}`;
  if (nextInput.length < PASSCODE_LENGTH) {
    return { nextInput, status: 'incomplete' };
  }
  if (nextInput === expectedPasscode) {
    return { nextInput, status: 'unlocked' };
  }
  return { nextInput, status: 'error' };
}

export function verifyPasscode(
  input: string,
  expectedPasscode: string,
): 'incomplete' | 'unlocked' | 'error' {
  if (input.length < PASSCODE_LENGTH) {
    return 'incomplete';
  }
  return input === expectedPasscode ? 'unlocked' : 'error';
}

export function removeLastPasscodeDigit(current: string): string {
  return current.slice(0, -1);
}
