let cachedAesKey = null;

async function getSessionAesKey() {
  if (cachedAesKey) return cachedAesKey;
  cachedAesKey = await window.crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
  return cachedAesKey;
}

function bufferToBase64(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function encryptCoordinates(coords) {
  const timestamp = new Date().toISOString();
  const payloadObject = {
    lat: Number(coords.lat.toFixed(6)),
    lng: Number(coords.lng.toFixed(6)),
    ts: timestamp,
    salt: Math.random().toString(36).slice(2, 10),
  };
  const plaintext = JSON.stringify(payloadObject);
  const encoded = new TextEncoder().encode(plaintext);

  if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
    try {
      const iv = window.crypto.getRandomValues(new Uint8Array(12));
      const key = await getSessionAesKey();
      const ciphertext = await window.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        encoded
      );
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);

      return {
        encryptedPayload: bufferToBase64(ciphertext),
        iv: bufferToBase64(iv),
        sha256: bufferToBase64(digest).slice(0, 24),
        timestamp,
        algorithm: 'AES-256-GCM + SHA-256',
      };
    } catch {
      // Atsarginis Base64 užkodavimas
    }
  }

  const fallbackB64 = btoa(unescape(encodeURIComponent(plaintext)));
  return {
    encryptedPayload: fallbackB64,
    iv: 'fallback-no-subtle',
    sha256: `b64-${fallbackB64.slice(0, 18)}`,
    timestamp,
    algorithm: 'Base64-Fallback',
  };
}
