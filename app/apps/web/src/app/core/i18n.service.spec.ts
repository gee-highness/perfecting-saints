import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, expect, it } from 'vitest';
import { I18nService, LANGS } from './i18n.service';

/** Let the HTTP promise chain inside I18nService.set() settle after a flush. */
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('LANGS', () => {
  it('starts with English and has the six expected codes', () => {
    expect(LANGS[0][0]).toBe('en');
    expect(LANGS.map((l) => l[0])).toEqual(['en', 'zu', 'ss', 'xh', 'st', 'af']);
  });
});

describe('I18nService', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const svc = TestBed.inject(I18nService);
    const http = TestBed.inject(HttpTestingController);
    return { svc, http };
  }

  it('defaults to English', () => {
    const { svc, http } = setup();
    expect(svc.lang()).toBe('en');
    http.expectOne('/i18n/en.json').flush({ greeting: 'Hello', nested: { hi: 'Hi there' } });
  });

  it('t() resolves dotted keys and falls back to the key itself', async () => {
    const { svc, http } = setup();
    http.expectOne('/i18n/en.json').flush({ greeting: 'Hello', nested: { hi: 'Hi there' } });
    await tick();
    expect(svc.t('greeting')).toBe('Hello');
    expect(svc.t('nested.hi')).toBe('Hi there');
    expect(svc.t('missing.key')).toBe('missing.key');
  });

  it('ignores unknown language codes and stays on English', async () => {
    const { svc, http } = setup();
    http.expectOne('/i18n/en.json').flush({ a: '1' });
    await tick();
    await svc.set('xx');
    expect(svc.lang()).toBe('en');
  });

  it('falls back to the English dictionary when a key is missing in the active language', async () => {
    const { svc, http } = setup();
    http.expectOne('/i18n/en.json').flush({ only_en: 'English only', both: 'EN' });
    await tick();
    const p = svc.set('zu');
    http.expectOne('/i18n/zu.json').flush({ both: 'ZU' });
    await p;
    expect(svc.lang()).toBe('zu');
    expect(svc.t('both')).toBe('ZU');
    expect(svc.t('only_en')).toBe('English only');
  });
});
