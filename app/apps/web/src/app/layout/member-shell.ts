import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd, Router } from '@angular/router';
import { IconComponent, MarkComponent } from '../core/icons';
import { AuthService } from '../core/auth.service';
import { ApiService } from '../core/api.service';
import { NgClass } from '@angular/common';

const TABS = [
  ['/app/member-home', 'home', 'Home'],
  ['/app/my-events', 'cal', 'Events'],
  ['/app/plan', 'book', 'Word'],
  ['/app/community', 'users', 'Community'],
  ['/app/profile', 'user', 'Me'],
];

@Component({
  selector: 'app-member-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, MarkComponent, NgClass],
  template: `
    <div class="m-shell">
      <div class="phone">
        @if (!api.online()) { <div class="offline-bar" role="status">You are offline. Changes will sync when you are back online.</div> }
        <div class="ph-body" [class.plain]="isBible()">
          <router-outlet/>
        </div>
        <nav class="tabs" aria-label="App">
          @for (t of tabs; track t[0]) {
            <a class="tab" [routerLink]="t[0]" routerLinkActive="on"><app-icon [name]="t[1]" [size]="24"></app-icon><span>{{ t[2] }}</span></a>
          }
        </nav>
      </div>
    </div>`,
  styles: [':host{display:block}'],
})
export class MemberShell {
  readonly auth = inject(AuthService);
  readonly api = inject(ApiService);
  private router = inject(Router);
  readonly tabs = TABS;
  private url = signal(this.router.url);
  readonly isBible = computed(() => { const u = this.url().split('?')[0]; return u === '/app/bible-reader' || u === '/app/bible'; });
  constructor() {
    this.router.events.subscribe((e) => { if (e instanceof NavigationEnd) this.url.set(e.urlAfterRedirects); });
  }
}
