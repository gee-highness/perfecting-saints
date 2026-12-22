import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { routes } from './app.routes';
import { NotFoundPage } from './pages/public3';
import { PublicBiblePage } from './ui/public-bible';
import { PublicLayout } from './layout/public-layout';

function deepest(snapshot: any): any {
  let s = snapshot;
  while (s.firstChild) s = s.firstChild;
  return s;
}

describe('app routes', () => {
  it('/bible resolves to the public Bible page, not the 404 page', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/bible');
    const leaf = deepest(router.routerState.snapshot.root);
    expect(leaf.component).toBe(PublicBiblePage);
    expect(leaf.component).not.toBe(NotFoundPage);
    expect(leaf.parent.component).toBe(PublicLayout);
  });

  it('member routes are still reachable (redirect to login when signed out)', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/app/bible-reader');
    const leaf = deepest(router.routerState.snapshot.root);
    expect(leaf.component).not.toBe(NotFoundPage);
  });
});
