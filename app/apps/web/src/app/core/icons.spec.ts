import { describe, expect, it } from 'vitest';
import { IC, IconComponent, MarkComponent } from './icons';

describe('icons', () => {
  it('ships a non-empty path for every icon key', () => {
    const keys = Object.keys(IC);
    expect(keys.length).toBeGreaterThan(40);
    for (const k of keys) expect(IC[k].length).toBeGreaterThan(0);
  });

  it('has the fallback icons used by the components', () => {
    expect(IC['grid']).toBeTruthy();
    expect(IC['star']).toBeTruthy();
    expect(IC['home']).toBeTruthy();
  });

  it('IconComponent resolves a known name through the sanitizer', () => {
    const san = { sanitize: (_ctx: number, html: string) => html } as unknown as ConstructorParameters<typeof IconComponent>[0];
    const ic = new IconComponent(san);
    ic.name = 'home';
    expect(ic.path).toContain(`d="${IC['home']}"`);
  });

  it('IconComponent falls back to grid for unknown names', () => {
    const san = { sanitize: (_ctx: number, html: string) => html } as unknown as ConstructorParameters<typeof IconComponent>[0];
    const ic = new IconComponent(san);
    ic.name = 'definitely-not-an-icon';
    expect(ic.path).toContain(`d="${IC['grid']}"`);
  });

  it('MarkComponent defaults to size 30', () => {
    expect(new MarkComponent().size).toBe(30);
  });
});
