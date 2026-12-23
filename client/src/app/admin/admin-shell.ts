import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Icon, IconName } from '../shared/icon';
import { Logo } from '../shared/logo';

/** The admin app: a sidebar on wide screens, a top bar with a slide-out menu on phones. */
@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo],
  host: { '(document:keydown.escape)': 'open.set(false)' },
  template: `
    <div class="app">
      <header class="topbar">
        <button type="button" class="btn btn-plain btn-icon" aria-label="Open menu" (click)="open.set(true)"><app-icon name="menu" [size]="20" /></button>
        <app-logo link="/admin" />
        <span class="tagline">Admin</span>
      </header>

      @if (open()) { <div class="scrim" (click)="open.set(false)"></div> }

      <aside class="side" [class.open]="open()" aria-label="Admin menu">
        <div class="brand">
          <app-logo link="/admin" />
          <span class="badge badge-brand plain">Admin</span>
          <button type="button" class="btn btn-plain btn-icon btn-sm close" aria-label="Close menu" (click)="open.set(false)"><app-icon name="x" /></button>
        </div>

        <nav>
          @for (n of nav; track n.link) {
            <a [routerLink]="n.link" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: n.exact }">
              <app-icon [name]="n.icon" />{{ n.label }}
            </a>
          }
        </nav>

        <div class="quick">
          <a routerLink="/admin/guides/new" class="btn btn-primary btn-block"><app-icon name="plus" [size]="16" />New guide</a>
        </div>

        <div class="foot">
          <a routerLink="/" class="out"><app-icon name="external" [size]="16" />View the site</a>
          @if (auth.user(); as u) {
            <div class="me">
              <span class="avatar">{{ u.name.charAt(0).toUpperCase() }}</span>
              <span class="who"><strong>{{ u.name }}</strong><small>{{ u.email }}</small></span>
              <button type="button" class="btn btn-plain btn-icon btn-sm" aria-label="Log out" title="Log out" (click)="signOut()"><app-icon name="logout" [size]="16" /></button>
            </div>
          }
        </div>
      </aside>

      <section class="main"><div class="inner"><router-outlet /></div></section>
    </div>
  `,
  styles: `
    .app{min-height:100vh;background:var(--canvas)}
    .topbar{display:none}
    .side{position:fixed;inset:0 auto 0 0;width:264px;background:var(--surface);border-right:1px solid var(--line);display:flex;flex-direction:column;padding:20px 16px;z-index:50}
    .brand{display:flex;align-items:center;gap:10px;padding:0 8px 20px}
    .close{display:none;margin-left:auto}
    nav{display:flex;flex-direction:column;gap:2px}
    nav a,.soon{display:flex;align-items:center;gap:12px;height:40px;padding:0 12px;border-radius:8px;font-size:14px;font-weight:600;color:var(--text-2)}
    nav a app-icon,.soon app-icon{color:var(--text-3)}
    nav a:hover{background:var(--hover);color:var(--fg)}
    nav a.on{background:var(--brand-50);color:var(--brand-tx)}
    nav a.on app-icon{color:var(--brand-tx)}
    .soon{color:var(--text-3);cursor:default}
    .soon app-icon{color:var(--line-2)}
    .soon em{margin-left:auto;font-style:normal;font-size:11px;font-weight:600;background:var(--hover);color:var(--text-3);padding:2px 8px;border-radius:999px}
    .quick{margin-top:20px;padding:0 4px}
    .foot{margin-top:auto;display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--line);padding-top:14px}
    .out{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:8px;font-size:14px;font-weight:600;color:var(--text-2)}
    .out:hover{background:var(--hover)}
    .me{display:flex;align-items:center;gap:10px;padding:6px 4px 0 8px}
    .avatar{width:34px;height:34px;border-radius:50%;background:var(--fg);color:var(--bg);font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;flex:none}
    .who{display:flex;flex-direction:column;min-width:0;flex:1}
    .who strong{font-size:13px}
    .who small{font-size:12px;color:var(--text-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .main{margin-left:264px}
    .inner{max-width:1120px;margin:0 auto;padding:32px 32px 80px}
    @media (max-width:960px){
      .topbar{display:flex;align-items:center;gap:8px;height:60px;padding:0 12px;background:var(--surface);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:30}
      .tagline{font-size:13px;font-weight:600;color:var(--text-3);border-left:1px solid var(--line);padding-left:10px}
      .side{transform:translateX(-100%);transition:transform .2s ease;box-shadow:var(--sh-lg)}
      .side.open{transform:none}
      .close{display:inline-flex}
      .scrim{position:fixed;inset:0;background:rgba(16,24,40,.45);z-index:45}
      .main{margin-left:0}
      .inner{padding:24px 16px 64px}
    }
  `,
})
export class AdminShell {
  protected auth = inject(AuthService);
  private router = inject(Router);
  protected open = signal(false);

  protected nav: { link: string; label: string; icon: IconName; exact: boolean }[] = [
    { link: '/admin', label: 'Overview', icon: 'home', exact: true },
    { link: '/admin/guides', label: 'Guides', icon: 'film', exact: false },
    { link: '/admin/categories', label: 'Categories', icon: 'folder', exact: false },
    { link: '/admin/members', label: 'Members', icon: 'users', exact: false },
    { link: '/admin/plans', label: 'Plans', icon: 'sparkles', exact: false },
    { link: '/admin/payments', label: 'Payments', icon: 'card', exact: false },
  ];

  constructor() {
    this.router.events.subscribe((e) => e instanceof NavigationEnd && this.open.set(false));
  }

  signOut(): void {
    this.auth.signOut();
    this.router.navigateByUrl('/');
  }
}
