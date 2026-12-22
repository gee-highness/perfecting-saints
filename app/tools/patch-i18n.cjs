// Wire i18n: app loads the member's language, auth applies it on login, public header + member tabs use the pipe.
const fs = require('fs');
const W = 'D:/Code/perfecting-saints/app/apps/web/src/app/';
const edit = (rel, pairs) => {
  const p = W + rel; let s = fs.readFileSync(p, 'utf8');
  for (const [old, neu] of pairs) { if (!s.includes(old)) { console.error('FAILED ' + rel + ': ' + old.slice(0, 60)); process.exit(1); } s = s.replace(old, neu); }
  fs.writeFileSync(p, s); console.log('ok ' + rel);
};

edit('core/auth.service.ts', [
  [`import { ApiService } from './api.service';`, `import { ApiService } from './api.service';\nimport { I18nService } from './i18n.service';`],
  [`  private router = inject(Router);`, `  private router = inject(Router);\n  private i18n = inject(I18nService);`],
  [`      this.user.set(user);\n      this.applyTheme(user.theme);\n    } catch {`, `      this.user.set(user);\n      this.applyTheme(user.theme);\n      void this.i18n.set(user.language);\n    } catch {`],
  [`    this.user.set(res.user);\n    this.applyTheme(res.user.theme);\n    return res.user;`, `    this.user.set(res.user);\n    this.applyTheme(res.user.theme);\n    void this.i18n.set(res.user.language);\n    return res.user;`],
  [`    this.user.set(res.user);\n    return res.user;\n  }\n\n  async logout`, `    this.user.set(res.user);\n    void this.i18n.set(res.user.language);\n    return res.user;\n  }\n\n  async logout`],
]);

edit('layout/public-layout.ts', [
  [`import { ApiService } from '../core/api.service';`, `import { ApiService } from '../core/api.service';\nimport { TranslatePipe } from '../core/i18n.service';`],
  [`imports: [RouterOutlet, RouterLink, RouterLinkActive, MarkComponent],`, `imports: [RouterOutlet, RouterLink, RouterLinkActive, MarkComponent, TranslatePipe],`],
  [`@for (n of nav; track n[0]) { <a [routerLink]="n[0]" routerLinkActive="on">{{ n[1] }}</a> }`, `@for (n of nav; track n[0]) { <a [routerLink]="n[0]" routerLinkActive="on">{{ n[1] | t }}</a> }`],
  [`<a class="btn btn-ghost-w btn-sm" routerLink="/app/member-login">Member login</a>`, `<a class="btn btn-ghost-w btn-sm" routerLink="/app/member-login">{{ 'nav.login' | t }}</a>`],
  [`<a class="btn btn-flame btn-sm" routerLink="/new-here">I'm new</a>`, `<a class="btn btn-flame btn-sm" routerLink="/new-here">{{ 'nav.imNew' | t }}</a>`],
  [`<a class="btn btn-ghost-w btn-sm" [routerLink]="auth.homeFor()">My app</a>`, `<a class="btn btn-ghost-w btn-sm" [routerLink]="auth.homeFor()">{{ 'nav.myApp' | t }}</a>`],
]);
