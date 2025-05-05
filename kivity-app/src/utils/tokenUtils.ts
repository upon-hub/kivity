/**
 * Generates a secure random token for co-parent invitations
 * Uses crypto.getRandomValues() for cryptographically secure random values
 */
export const generateInviteToken = async (): Promise<string> => {
  // Create an array to store random values
  const array = new Uint8Array(32); // 256 bits of randomness
  
  // Fill array with cryptographically secure random values
  crypto.getRandomValues(array);
  
  // Convert to base64 string and make URL safe
  return btoa(String.fromCharCode.apply(null, Array.from(array)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}; 