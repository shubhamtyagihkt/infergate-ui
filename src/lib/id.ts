/** newId returns 24 hex digits. Unlike randomUUID, this works on insecure origins. */
export function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
}
