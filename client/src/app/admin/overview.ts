import { Component, OnInit, inject, signal } from '@angular/core';
import { AdminService, AdminStats } from './admin.service';
import { errorMessage } from '../core/api-error';

@Component({
  selector: 'app-admin-overview',
  template: `
    <h1 class="page-title">Overview</h1>
    <p class="sub">Members, sign-ups and guides at a glance.</p>
    @if (stats(); as s) {
      <div class="tiles">
        <div class="card"><span>Accounts</span><strong>{{ s.users }}</strong></div>
        <div class="card"><span>Members with access</span><strong>{{ s.activeMembers }}</strong></div>
        <div class="card"><span>New this week</span><strong>{{ s.newThisWeek }}</strong></div>
        <div class="card"><span>Admins</span><strong>{{ s.admins }}</strong></div>
        <div class="card"><span>Guides</span><strong>{{ s.guides }}</strong></div>
        <div class="card"><span>Published</span><strong>{{ s.published }}</strong></div>
      </div>
    } @else if (error()) {
      <p class="msg err">{{ error() }}</p>
    } @else {
      <p class="sub">Loading…</p>
    }
  `,
  styles: `
    .tiles{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
    @media (min-width:700px){.tiles{grid-template-columns:repeat(4,1fr)}}
    .card span{display:block;color:var(--faint);font-size:13px}
    .card strong{display:block;font-size:30px;letter-spacing:-.03em;margin-top:4px}
  `,
})
export class AdminOverview implements OnInit {
  private admin = inject(AdminService);
  protected stats = signal<AdminStats | null>(null);
  protected error = signal('');

  async ngOnInit(): Promise<void> {
    try {
      this.stats.set(await this.admin.stats());
    } catch (err) {
      this.error.set(errorMessage(err));
    }
  }
}
