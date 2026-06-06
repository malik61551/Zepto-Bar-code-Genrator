/**
 * Validates whether a given string is a valid EAN-13 barcode.
 * EAN-13 consists of 13 digits where the 13th digit is the checksum of the first 12.
 * 
 * @param {string} ean 
 * @returns {boolean}
 */
export function isValidEAN13(ean) {
  if (!ean) return false;
  
  // Clean whitespace
  const cleanEan = String(ean).trim().replace(/\s+/g, '');
  
  if (!/^\d{13}$/.test(cleanEan)) {
    return false;
  }

  const checkDigit = calculateEAN13CheckDigit(cleanEan.substring(0, 12));
  if (checkDigit === null) return false;

  return checkDigit === parseInt(cleanEan[12], 10);
}

/**
 * Calculates the EAN-13 checksum digit for a 12-digit number sequence.
 * 
 * @param {string} digits12 
 * @returns {number|null} Checksum digit (0-9) or null if invalid input
 */
export function calculateEAN13CheckDigit(digits12) {
  const clean = String(digits12).trim().replace(/\s+/g, '');
  if (!/^\d{12}$/.test(clean)) {
    return null;
  }

  let sumOdd = 0;  // 1st, 3rd, 5th, 7th, 9th, 11th positions (index 0, 2, 4, 6, 8, 10)
  let sumEven = 0; // 2nd, 4th, 6th, 8th, 10th, 12th positions (index 1, 3, 5, 7, 9, 11)

  for (let i = 0; i < 12; i++) {
    const val = parseInt(clean[i], 10);
    if (i % 2 === 0) {
      sumOdd += val;
    } else {
      sumEven += val;
    }
  }

  // EAN-13 algorithm: odd position sum + (even position sum * 3)
  const total = sumOdd + (sumEven * 3);
  const remainder = total % 10;
  
  return remainder === 0 ? 0 : 10 - remainder;
}

/**
 * Autocompletes a 12-digit EAN code to a valid 13-digit EAN barcode by appending the check digit.
 * If already 13 digits, returns it as is.
 * 
 * @param {string} code 
 * @returns {string|null} Valid 13-digit barcode or null if invalid format
 */
export function autocompleteEAN(code) {
  if (!code) return null;
  const clean = String(code).trim().replace(/\s+/g, '');
  
  if (/^\d{12}$/.test(clean)) {
    const checkDigit = calculateEAN13CheckDigit(clean);
    return clean + checkDigit;
  }
  
  if (/^\d{13}$/.test(clean)) {
    return clean;
  }
  
  return null;
}
