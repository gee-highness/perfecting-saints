import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ago, fmtDate, hueFor, initials, miniMd, rand, slugPath } from './shared';

describe('miniMd', () => {
  it('escapes raw HTML', () => {
    const html = miniMd('<script>alert(1)</script>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('renders ## and ### headings', () => {
    expect(miniMd('## Welcome')).toBe('<h2>Welcome</h2>');
    expect(miniMd('### Sub')).toBe('<h3>Sub</h3>');
  });

  it('renders a dash list as ul/li', () => {
    expect(miniMd('- one\n- two')).toBe('<ul><li>one</li><li>two</li></ul>');
  });

  it('renders **bold** and [links](https://â€¦)', () => {
    expect(miniMd('**hi** there')).toContain('<strong>hi</strong>');
    const link = miniMd('[site](https://example.com/a)');
    expect(link).toContain('<a href="https://example.com/a" rel="noopener">site</a>');
  });

  it('allows relative links but rejects javascript: urls', () => {
    expect(miniMd('[home](/about)')).toContain('<a href="/about" rel="noopener">home</a>');
    const bad = miniMd('[x](javascript:alert(1))');
    expect(bad).not.toContain('<a ');
  });

  it('joins consecutive plain lines into one paragraph', () => {
    expect(miniMd('line one\nline two')).toBe('<p>line one line two</p>');
  });

  it('closes an open list before a heading', () => {
    const html = miniMd('- a\n## Head');
    expect(html).toBe('<ul><li>a</li></ul><h2>Head</h2>');
  });

  it('returns an empty string for empty input', () => {
    expect(miniMd('')).toBe('');
  });
});

describe('fmtDate', () => {
  it('returns an empty string for null / invalid input', () => {
    expect(fmtDate(null)).toBe('');
    expect(fmtDate('not-a-date')).toBe('');
  });

  it('formats a date without time', () => {
    const s = fmtDate('2026-12-22T10:30:00Z');
    expect(s).toMatch(/2026/);
    expect(s).not.toMatch(/\d{2}:\d{2}/);
  });

  it('includes a time part when withTime is true', () => {
    expect(fmtDate('2026-12-22T10:30:00Z', true)).toMatch(/\d{2}:\d{2}/);
  });
});

describe('ago', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-22T12:00:00Z')); });
  afterEach(() => { vi.useRealTimers(); });

  it('returns "just now" under a minute', () => {
    expect(ago(new Date('2026-12-22T11:59:30Z'))).toBe('just now');
  });
  it('returns minutes, hours and days', () => {
    expect(ago(new Date('2026-12-22T11:55:00Z'))).toBe('5m ago');
    expect(ago(new Date('2026-12-22T10:00:00Z'))).toBe('2h ago');
    expect(ago(new Date('2026-12-19T12:00:00Z'))).toBe('3d ago');
  });
  it('falls back to a date after a week', () => {
    expect(ago(new Date('2026-12-01T12:00:00Z'))).toMatch(/2026/);
  });
  it('handles empty / invalid input', () => {
    expect(ago(null)).toBe('');
    expect(ago('nope')).toBe('');
  });
});

describe('rand', () => {
  it('formats cents as Rand', () => {
    expect(rand(12500)).toBe('R 125.00');
    expect(rand(0)).toBe('R 0.00');
    expect(rand(5)).toBe('R 0.05');
  });
  it('returns empty for null/undefined', () => {
    expect(rand(null)).toBe('');
    expect(rand(undefined)).toBe('');
  });
});

describe('initials', () => {
  it('uses first and last word initials', () => {
    expect(initials('Thandi Mokoena')).toBe('TM');
    expect(initials('Thandi Nomsa Mokoena')).toBe('TM');
  });
  it('returns ? for empty input', () => {
    expect(initials('')).toBe('?');
    expect(initials(null)).toBe('?');
  });
});

describe('slugPath', () => {
  it('builds a path with or without a slug', () => {
    expect(slugPath('events', 'youth-night')).toBe('/events/youth-night');
    expect(slugPath('events', null)).toBe('/events');
  });
});

describe('hueFor', () => {
  it('is deterministic and returns an hsl colour', () => {
    const a = hueFor('Thandi');
    expect(a).toBe(hueFor('Thandi'));
    expect(a).toMatch(/^hsl\(\d+ 55% 45%\)$/);
  });
});
