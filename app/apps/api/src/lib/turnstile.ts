import { config } from '../config.js';

/**
 * Optional Cloudflare Turnstile check for public forms.
 * If no secret is configured, the check passes so local dev works.
 */
export async function verifyTurnstile(token: unknown, ip: string): Promise<boolean> {
  if (!config.turnstileSecret) return true;
  if (!token || typeof token !== 'string') return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret: config.turnstileSecret, response: token, remoteip: ip }),
    });
    const data = (await res.json()) as { success?: boolean };
    return !!data.success;
  } catch {
    return false;
  }
}

/** Honeypot: hidden field that bots fill in. Any value means a bot. */
export function honeypotTripped(body: Record<string, unknown>): boolean {
  const v = body?.['website'] ?? body?.['hp'];
  return typeof v === 'string' && v.trim().length > 0;
}
