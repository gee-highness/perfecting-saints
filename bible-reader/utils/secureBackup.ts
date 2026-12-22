import { getUserData, saveUserData } from './userData';

// End-to-end encrypted backup: AES-256-GCM, key derived from a passphrase with PBKDF2 (250k rounds).
// Nothing leaves the device; the file is safe to store in any cloud drive.
const PREF_KEYS = ['bible-reader-plan', 'bible-reader-settings', 'font_name', 'font_size', 'theme_id', 'bible-reader-version', 'bible-reader-voice'];
const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf instanceof Uint8Array ? buf : new Uint8Array(buf))));
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

const deriveKey = async (pass: string, salt: Uint8Array) => {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
};

export const createEncryptedBackup = async (passphrase: string): Promise<Blob> => {
  const prefs: Record<string, string> = {};
  PREF_KEYS.forEach(k => { const v = localStorage.getItem(k); if (v !== null) prefs[k] = v; });
  const payload = new TextEncoder().encode(JSON.stringify({ data: getUserData(), prefs, at: Date.now() }));
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await deriveKey(passphrase, salt), payload);
  return new Blob([JSON.stringify({ app: 'bible-reader', v: 1, salt: b64(salt), iv: b64(iv), data: b64(enc) })], { type: 'application/json' });
};

/** Decrypts and restores a backup. Throws if the passphrase is wrong or the file is not a backup. */
export const restoreEncryptedBackup = async (fileText: string, passphrase: string): Promise<void> => {
  const f = JSON.parse(fileText);
  if (f.app !== 'bible-reader' || !f.data) throw new Error('Not an encrypted Bible Reader backup');
  let plain: ArrayBuffer;
  try { plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(f.iv) }, await deriveKey(passphrase, unb64(f.salt)), unb64(f.data)); }
  catch { throw new Error('Wrong passphrase or damaged file'); }
  const { data, prefs } = JSON.parse(new TextDecoder().decode(plain));
  saveUserData(data);
  Object.entries<string>(prefs || {}).forEach(([k, v]) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } });
};
