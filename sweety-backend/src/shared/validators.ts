/**
 * Password Policy Validator:
 * 1) Must be 10 characters in length.
 * 2) Can be:
 *    a) A 10-digit mobile number (e.g. 9876543210), OR
 *    b) A 10-character password with at least:
 *       - 1 uppercase letter ([A-Z])
 *       - 1 digit ([0-9])
 *       - 1 special character ([!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])
 */
export function validatePasswordPolicy(password: string): { isValid: boolean; error?: string } {
  if (!password) {
    return { isValid: false, error: 'Password is required.' };
  }

  if (password.length !== 10) {
    return {
      isValid: false,
      error: 'Password must be exactly 10 characters (can be a 10-digit mobile number or a 10-character password with uppercase, number & special character).',
    };
  }

  // Check 1: 10-digit mobile number
  if (/^[0-9]{10}$/.test(password)) {
    return { isValid: true };
  }

  // Check 2: Strong password requirements
  const hasUppercase = /[A-Z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

  if (!hasUppercase) {
    return {
      isValid: false,
      error: 'Password must contain at least one capital letter (A-Z).',
    };
  }

  if (!hasDigit) {
    return {
      isValid: false,
      error: 'Password must contain at least one number (0-9).',
    };
  }

  if (!hasSpecial) {
    return {
      isValid: false,
      error: 'Password must contain at least one special character (e.g. @, #, $, !, %).',
    };
  }

  return { isValid: true };
}
