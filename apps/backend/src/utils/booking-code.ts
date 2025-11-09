import crypto from 'crypto';

/**
 * Generate unique booking code
 * Format: ABC-123456 (3 letters - 6 numbers)
 */
export const generateBookingCode = (): string => {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';

  let code = '';

  // Generate 3 random letters
  for (let i = 0; i < 3; i++) {
    code += letters[crypto.randomInt(0, letters.length)];
  }

  code += '-';

  // Generate 6 random numbers
  for (let i = 0; i < 6; i++) {
    code += numbers[crypto.randomInt(0, numbers.length)];
  }

  return code;
};
