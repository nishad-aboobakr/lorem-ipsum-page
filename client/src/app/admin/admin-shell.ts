import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="wrap-wide layout">
      <nav class="side" aria-label="Admin">
        <p class="label">Admin</p>
        <a routerLink="/admin" [routerLinkActiveOptions]="{ exact: true }" routerLinkActive="on">Overview</a>
        <a routerLink="/admin/guides" routerLinkActive="on">Guides</a>
        <a routerLink="/admin/categories" routerLinkActive="on">Categories</a>
        <a routerLink="/admin/members" routerLinkActive="on">Members</a>
        <span class="soon">Payments <em>phase 6</em></span>
      </nav>
      <section class="main"><router-outlet /></section>
    </div>
  `,
  styles: `
    .layout{display:grid;grid-template-columns:1fr;gap:24px;padding-top:24px;padding-bottom:64px}
    @media (min-width:800px){.layout{grid-template-columns:200px 1fr}}
    .side{display:flex;flex-direction:column;gap:4px}
    .label{margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--faint)}
    .side a,.soon{padding:8px 12px;border-radius:10px;font-weight:600;font-size:14px}
    .side a.on{background:#f4f4f5}
    .soon{color:var(--faint);display:flex;justify-content:space-between}
    .soon em{font-style:normal;font-weight:500;font-size:12px}
  `,
})
export class AdminShell {}
