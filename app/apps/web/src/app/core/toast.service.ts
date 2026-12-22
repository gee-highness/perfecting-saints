import { Component, Injectable, inject, signal } from '@angular/core';
import { NgClass } from '@angular/common';

export interface Toast { id: number; text: string; tone: 'info' | 'ok' | 'bad'; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private id = 0;
  show(text: string, tone: Toast['tone'] = 'info', ms = 4000) {
    const t = { id: ++this.id, text, tone };
    this.toasts.set([...this.toasts(), t]);
    setTimeout(() => this.dismiss(t.id), ms);
  }
  ok(text: string) { this.show(text, 'ok'); }
  bad(text: string) { this.show(text, 'bad', 6000); }
  info(text: string) { this.show(text, 'info'); }
  dismiss(id: number) { this.toasts.set(this.toasts().filter((t) => t.id !== id)); }
}

@Component({
  selector: 'app-toasts',
  standalone: true,
  imports: [NgClass],
  template: `
    <div class="toasts" aria-live="polite" aria-atomic="false">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class.ok]="t.tone === 'ok'" [class.bad]="t.tone === 'bad'" role="status">
          <span class="sp">{{ t.text }}</span>
          <button type="button" class="btn btn-ghost-w btn-sm" style="min-height:28px;padding:0 8px" (click)="toast.dismiss(t.id)" aria-label="Dismiss">OK</button>
        </div>
      }
    </div>`,
})
export class ToastsComponent {
  readonly toast = inject(ToastService);
}
