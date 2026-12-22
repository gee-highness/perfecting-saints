import { Injectable, Pipe, PipeTransform, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export const LANGS = [
  ['en', 'English'], ['zu', 'isiZulu'], ['ss', 'siSwati'], ['xh', 'isiXhosa'], ['st', 'Sesotho'], ['af', 'Afrikaans'],
] as const;
export type Lang = (typeof LANGS)[number][0];

type Dict = Record<string, unknown>;

/** Tiny i18n: JSON files in /i18n/{lang}.json, English as the fallback. Keys are dotted, e.g. 'member.home'. */
@Injectable({ providedIn: 'root' })
export class I18nService {
  private http = inject(HttpClient);
  readonly lang = signal<Lang>('en');
  private dict = signal<Dict>({});
  private fallback: Dict = {};

  constructor() {
    void this.set('en');
  }

  async set(lang: string | null | undefined) {
    const l = (LANGS.some(([c]) => c === lang) ? lang : 'en') as Lang;
    this.lang.set(l);
    if (typeof document !== 'undefined') document.documentElement.lang = l;
    try {
      if (!Object.keys(this.fallback).length) this.fallback = await this.http.get<Dict>('/i18n/en.json').toPromise() as Dict;
      this.dict.set(l === 'en' ? this.fallback : await this.http.get<Dict>(`/i18n/${l}.json`).toPromise() as Dict);
    } catch { /* keep whatever we have */ }
  }

  /** Translate a dotted key; returns the key itself when no string is found. */
  t(key: string): string {
    const pick = (d: Dict) => key.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Dict)[k] : undefined), d);
    const v = pick(this.dict()) ?? pick(this.fallback);
    return typeof v === 'string' ? v : key;
  }
}

@Pipe({ name: 't', standalone: true, pure: false })
export class TranslatePipe implements PipeTransform {
  private i18n = inject(I18nService);
  transform(key: string): string { this.i18n.lang(); return this.i18n.t(key); }
}
