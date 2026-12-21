const DAY = 24 * 60 * 60 * 1000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function encryptionKey(seed) {
  const material = await crypto.subtle.digest("SHA-256", encoder.encode("icv-instagram-token-v1:" + seed));
  return crypto.subtle.importKey("raw", material, "AES-GCM", false, ["encrypt", "decrypt"]);
}

function base64(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

function fromBase64(value) {
  return Uint8Array.from(atob(value), character => character.charCodeAt(0));
}

async function sealToken(seed, token) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await encryptionKey(seed), encoder.encode(token));
  return { iv: base64(iv), ciphertext: base64(encrypted) };
}

async function openToken(seed, record) {
  if (!record?.iv || !record?.ciphertext) return seed;
  try {
    const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(record.iv) }, await encryptionKey(seed), fromBase64(record.ciphertext));
    return decoder.decode(decrypted) || seed;
  } catch {
    // Replacing IG_ACCESS_TOKEN starts a new authorization and invalidates the old record.
    return null;
  }
}

export async function resolveInstagramToken(seed, { read, save, refresh, renew = false, now = Date.now() }) {
  if (!seed) return { token: "" };
  const record = await read();
  const storedToken = await openToken(seed, record);
  const token = storedToken || seed;
  const validRecord = storedToken && record?.ciphertext ? record : null;
  const state = { token, expiresAt: validRecord?.expires_at };
  if (!renew || (validRecord && Date.parse(validRecord.refresh_after) > now)) return state;

  try {
    const result = await refresh(token);
    const lifetime = Number(result.expires_in) * 1000;
    if (typeof result.access_token !== "string" || !result.access_token || !Number.isFinite(lifetime) || lifetime <= DAY) {
      throw new Error("Risposta di rinnovo Instagram non valida");
    }
    const expiresAt = new Date(now + lifetime).toISOString();
    await save({
      ...await sealToken(seed, result.access_token),
      refreshed_at: new Date(now).toISOString(),
      expires_at: expiresAt,
      refresh_after: new Date(now + Math.min(30 * DAY, lifetime / 2)).toISOString(),
    });
    return { token: result.access_token, expiresAt, refreshed: true };
  } catch {
    // A freshly issued token may be too young to renew. Continue importing and retry at the next scheduled run.
    return { ...state, warning: "Rinnovo automatico Instagram non riuscito. Nuovo tentativo al prossimo giro; verifica che il token sia di lunga durata." };
  }
}
