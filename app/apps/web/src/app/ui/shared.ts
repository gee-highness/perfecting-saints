import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../core/icons';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-phero',
  standalone: true,
  imports: [IconComponent, RouterLink],
  template: `
    <section class="phero">
      <div class="wrap col" style="gap:14px">
        @if (back) { <a [routerLink]="back" class="row-s sm b" style="color:#D5D7F2;text-decoration:none"><app-icon name="back" [size]="18"></app-icon>Back</a> }
        <span class="eyebrow">{{ eyebrow }}</span>
        <h1 class="h1" style="font-size:clamp(36px,5vw,60px)">{{ title }}</h1>
        @if (lead) { <p class="lead">{{ lead }}</p> }
        <ng-content/>
      </div>
    </section>`,
})
export class PageHero {
  @Input() eyebrow = '';
  @Input() title = '';
  @Input() lead = '';
  @Input() back = '';
}

@Component({
  selector: 'app-loading',
  standalone: true,
  template: `<div class="col" style="padding:20px 0" aria-busy="true" aria-label="Loading"><div class="sk" style="width:60%"></div><div class="sk"></div><div class="sk" style="width:80%"></div><div class="sk" style="height:120px"></div></div>`,
})
export class LoadingComponent {}

@Component({
  selector: 'app-empty',
  standalone: true,
  imports: [IconComponent, RouterLink],
  template: `
    <div class="card col" style="align-items:center;text-align:center;padding:36px 24px">
      <span class="av av-l"><app-icon [name]="icon" [size]="28"></app-icon></span>
      <h2 class="h3">{{ title }}</h2>
      <p class="sm muted" style="max-width:44ch">{{ text }}</p>
      <ng-content/>
    </div>`,
})
export class EmptyComponent {
  @Input() icon = 'grid';
  @Input() title = 'Nothing here yet';
  @Input() text = '';
}

@Component({
  selector: 'app-err',
  standalone: true,
  template: `<div class="card-s" style="border:1px solid var(--bad);background:var(--badbg);color:var(--bad)" role="alert"><strong>{{ title }}</strong> {{ text }}</div>`,
})
export class ErrorComponent {
  @Input() title = 'Something went wrong.';
  @Input() text = '';
}

@Component({
  selector: 'app-section',
  standalone: true,
  imports: [NgClass],
  template: `<section class="sec" [class.sec-s]="small" [class.sec-w]="white"><div class="wrap"><ng-content/></div></section>`,
})
export class SectionComponent {
  @Input() small = false;
  @Input() white = false;
}

@Component({
  selector: 'app-avatar',
  standalone: true,
  imports: [NgClass],
  template: `<div class="av" [class.av-l]="large" aria-hidden="true">{{ initials }}</div>`,
})
export class AvatarComponent {
  @Input() name = '';
  @Input() large = false;
  get initials() { return (this.name || '?').split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase(); }
}

/** Lightweight state helper: friendly offline / permission pages. */
@Component({
  selector: 'app-state-page',
  standalone: true,
  imports: [RouterLink, IconComponent, NgClass],
  template: `
    <section class="sec"><div class="wrap" style="max-width:620px">
      <div class="card col" style="align-items:flex-start">
        <span class="pill" [class.bad]="tone === 'bad'" [class.warn]="tone === 'warn'">{{ code }}</span>
        <h1 class="h2">{{ heading }}</h1>
        <p class="lead">{{ text }}</p>
        <div class="row-s">
          <a class="btn btn-ink" routerLink="/">Go to home</a>
          <button class="btn btn-ghost" type="button" (click)="retry()">Try again</button>
        </div>
      </div>
    </div></section>`,
})
export class StatePageComponent {
  @Input() code = '';
  @Input() heading = '';
  @Input() text = '';
  @Input() tone: 'warn' | 'bad' | 'info' = 'info';
  retry() { location.reload(); }
}


/** Tiny markdown: ## headings, paragraphs, **bold**, - lists, [text](url). Escapes HTML first. */
export function miniMd(src: string): string {
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const lines = esc(src || '').split(/\r?\n/);
  const out: string[] = [];
  let inList = false;
  let para: string[] = [];
  const inline = (t: string) => t
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[(.+?)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<a href="$2" rel="noopener">$1</a>');
  const flushPara = () => { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushPara(); if (inList) { out.push('</ul>'); inList = false; } continue; }
    const h = /^(#{2,3})\s+(.*)$/.exec(line);
    if (h) { flushPara(); if (inList) { out.push('</ul>'); inList = false; } out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
    const li = /^[-*]\s+(.*)$/.exec(line);
    if (li) { flushPara(); if (!inList) { out.push('<ul>'); inList = true; } out.push('<li>' + inline(li[1]) + '</li>'); continue; }
    para.push(line);
  }
  flushPara(); if (inList) out.push('</ul>');
  return out.join('');
}

/** Format a date for display in the app's own style. */
export function fmtDate(v?: string | Date | null, withTime = false): string {
  if (!v) return '';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '';
  const date = d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
  if (!withTime) return date;
  const time = d.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });
  return `${date} · ${time}`;
}

/** Human-friendly relative time ("3h ago"). */
export function ago(v?: string | Date | null): string {
  if (!v) return '';
  const t = new Date(v).getTime();
  if (Number.isNaN(t)) return '';
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.round(s / 60) + 'm ago';
  if (s < 86400) return Math.round(s / 3600) + 'h ago';
  if (s < 604800) return Math.round(s / 86400) + 'd ago';
  return fmtDate(v);
}

/** Format cents as Rand: 12500 -> "R 125.00". */
export function rand(cents?: number | null): string {
  if (cents == null) return '';
  return 'R ' + (cents / 100).toFixed(2);
}

/** Initials from a name: "Thandi Mokoena" -> "TM". */
export function initials(name?: string | null): string {
  if (!name) return '?';
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? '') + (p[p.length - 1]?.[0] ?? '')).toUpperCase() || '?';
}

/** Public page route from a slug. */
export function slugPath(prefix: string, slug?: string | null): string { return slug ? `/${prefix}/${slug}` : `/${prefix}`; }

/** Deterministic avatar colour for a name. */
export function hueFor(s: string): string {
  let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return `hsl(${h} 55% 45%)`;
}
