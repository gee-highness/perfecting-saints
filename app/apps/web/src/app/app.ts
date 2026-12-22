import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastsComponent } from './core/toast.service';
import { ApiService } from './core/api.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastsComponent],
  template: `
    <a class="sr-only" href="#main" style="position:absolute;left:8px;top:-40px;z-index:2000;background:var(--flame);color:#14163A;padding:10px 14px;border-radius:10px;font-weight:700" onfocus="this.style.top='8px'" onblur="this.style.top='-40px'">Skip to content</a>
    <router-outlet/>
    <app-toasts></app-toasts>`,
})
export class App {
  readonly api = inject(ApiService);
}
