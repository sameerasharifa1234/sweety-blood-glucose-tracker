import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { validatePasswordPolicy } from '../validators';

describe('validatePasswordPolicy', () => {
  test('should accept valid 10-digit mobile number', () => {
    const result = validatePasswordPolicy('9876543210');
    assert.equal(result.isValid, true);
    assert.equal(result.error, undefined);
  });

  test('should accept valid 10-char strong password with uppercase, digit, and special char', () => {
    const result = validatePasswordPolicy('Sweety@123');
    assert.equal(result.isValid, true);
    assert.equal(result.error, undefined);
  });

  test('should reject password with length not equal to 10', () => {
    const resultShort = validatePasswordPolicy('Short1!');
    assert.equal(resultShort.isValid, false);

    const resultLong = validatePasswordPolicy('TooLongPassword123!');
    assert.equal(resultLong.isValid, false);
  });

  test('should reject 10-char password missing uppercase', () => {
    const result = validatePasswordPolicy('sweety@123');
    assert.equal(result.isValid, false);
    assert.match(result.error || '', /capital letter/i);
  });

  test('should reject 10-char password missing special character', () => {
    const result = validatePasswordPolicy('Sweety1234');
    assert.equal(result.isValid, false);
    assert.match(result.error || '', /special character/i);
  });

  test('should reject empty password', () => {
    const result = validatePasswordPolicy('');
    assert.equal(result.isValid, false);
  });
});
