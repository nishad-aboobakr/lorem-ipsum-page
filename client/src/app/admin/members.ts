import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, MemberQuery } from './admin.service';
import { Member, MemberChanges } from './admin.models';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/api-error';

type Tab = { label: string; query: Pick<MemberQuery, 'role' | 'status' | 'access'> };

const DAY = 24 * 60 * 60 * 1000;

@Component({
  selector: 'app-admin-members',
  imports: [FormsModule, DatePipe],
  template: `
    <h1 class="page-title">Members</h1>
    <p class="sub">{{ total() }} {{ total() === 1 ? 'account' : 'accounts' }}</p>

    <div class="filters">
      <div class="tabs" role="tablist">
        @for (t of tabs; track t.label; let i = $index) {
          <button type="button" [class.on]="tab() === i" (click)="setTab(i)">{{ t.label }}</button>
        }
      </div>
      <input type="search" placeholder="Search name or email" [ngModel]="q()" (ngModelChange)="search($event)" aria-label="Search members" />
    </div>

    @if (error()) { <p class="msg err">{{ error() }}</p> }

    @if (loading() && !members().length) {
      <p class="sub">Loading…</p>
    } @else if (!members().length) {
      <div class="card empty"><p>No accounts match.</p></div>
    } @else {
      <ul class="rows">
        @for (m of members(); track m.id) {
          <li [class.open]="openId() === m.id">
            <button type="button" class="row" (click)="toggle(m)">
              <span class="who"><strong>{{ m.name }}</strong><small>{{ m.email }}</small></span>
              <span class="side">
                @if (m.role === 'admin') { <span class="badge live">Admin</span> }
                @if (m.status === 'blocked') { <span class="badge bad">Blocked</span> }
                @if (m.role !== 'admin' && m.access.active) { <span class="badge">Access to {{ m.access.endsAt | date: 'd MMM y' }}</span> }
                <small>Joined {{ m.createdAt | date: 'd MMM y' }}</small>
              </span>
            </button>

            @if (openId() === m.id) {
              <div class="panel">
                <p class="facts">
                  Last sign in: {{ m.lastLoginAt ? (m.lastLoginAt | date: 'd MMM y, h:mm a') : 'never' }} ·
                  Saved guides: {{ m.savedCount }}
                  @if (m.access.plan) { · Plan: {{ m.access.plan }} }
                </p>

                @if (m.role !== 'admin') {
                  <div class="group">
                    <h3>Access</h3>
                    <p class="sub">{{ m.access.active ? 'Has access until ' + (m.access.endsAt | date: 'd MMM y') + '.' : 'No access right now.' }}</p>
                    <div class="actions">
                      <button type="button" class="btn-ghost" [disabled]="busy()" (click)="grant(m, 30)">{{ m.access.active ? 'Add' : 'Give' }} 30 days</button>
                      <button type="button" class="btn-ghost" [disabled]="busy()" (click)="grant(m, 365)">{{ m.access.active ? 'Add' : 'Give' }} 1 year</button>
                      <label class="until">Until <input type="date" [(ngModel)]="untilDate" [min]="today" /></label>
                      <button type="button" class="btn-ghost" [disabled]="busy() || !untilDate" (click)="grantUntil(m)">Set</button>
                      @if (m.access.active) {
                        <button type="button" class="btn-ghost danger" [disabled]="busy()" (click)="revoke(m)">Remove access</button>
                      }
                    </div>
                  </div>
                }

                <div class="group">
                  <h3>Account</h3>
                  <div class="actions">
                    @if (m.id !== me()) {
                      @if (m.role === 'admin') {
                        <button type="button" class="btn-ghost" [disabled]="busy() || m.listedAdmin" (click)="setRole(m, 'member')">Remove admin</button>
                      } @else {
                        <button type="button" class="btn-ghost" [disabled]="busy()" (click)="setRole(m, 'admin')">Make admin</button>
                      }
                      @if (m.status === 'active') {
                        <button type="button" class="btn-ghost danger" [disabled]="busy()" (click)="setStatus(m, 'blocked')">Block</button>
                      } @else {
                        <button type="button" class="btn-ghost" [disabled]="busy()" (click)="setStatus(m, 'active')">Unblock</button>
                      }
                    } @else {
                      <p class="sub">This is your account.</p>
                    }
                  </div>
                  @if (m.listedAdmin && m.id !== me()) {
                    <p class="note">This email is set as an admin on the server, so the admin role can only be removed there.</p>
                  }
                </div>
              </div>
            }
          </li>
        }
      </ul>
      @if (members().length < total()) {
        <div class="more"><button type="button" class="btn-ghost" [disabled]="loading()" (click)="load(page() + 1)">{{ loading() ? 'Loading…' : 'Show more' }}</button></div>
      }
    }
  `,
  styles: `
    .filters{display:flex;flex-wrap:wrap;gap:10px;margin:8px 0 18px}
    .tabs{display:flex;background:#f4f4f5;border-radius:10px;padding:4px;flex-wrap:wrap}
    .tabs button{border:0;background:none;border-radius:8px;padding:6px 12px;font-weight:600;color:var(--faint)}
    .tabs button.on{background:#fff;color:var(--fg);box-shadow:0 1px 3px rgba(0,0,0,.1)}
    input[type=search]{flex:1;min-width:180px;border:1px solid var(--line);border-radius:10px;padding:8px 10px;font:inherit}
    .rows{list-style:none;margin:0;padding:0;border:1px solid var(--line);border-radius:14px;overflow:hidden}
    .rows li+li{border-top:1px solid var(--line)}
    .row{width:100%;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;border:0;background:none;text-align:left;font:inherit;cursor:pointer}
    .row:hover,.open .row{background:var(--soft)}
    .who{display:flex;flex-direction:column;min-width:0}
    .who small{color:var(--faint);overflow:hidden;text-overflow:ellipsis}
    .side{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end}
    .side small{color:var(--faint);font-size:12px}
    .badge{border:1px solid var(--line);border-radius:999px;padding:2px 9px;font-size:12px;font-weight:600;color:var(--muted);white-space:nowrap}
    .badge.live{border-color:#16a34a;color:#16a34a}
    .badge.bad{border-color:var(--red);color:var(--red)}
    .panel{padding:4px 16px 16px;background:var(--soft)}
    .facts{margin:0 0 12px;font-size:13px;color:var(--faint)}
    .group{margin-top:12px}
    h3{margin:0 0 4px;font-size:14px}
    .actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:6px}
    .until{display:flex;align-items:center;gap:6px;font-size:14px;color:var(--muted)}
    .until input{border:1px solid var(--line);border-radius:8px;padding:6px 8px;font:inherit}
    .danger{color:var(--red)}
    .note{font-size:13px;color:var(--faint);margin:8px 0 0}
    .more{text-align:center;margin-top:16px}
  `,
})
export class AdminMembers implements OnInit {
  private admin = inject(AdminService);
  private auth = inject(AuthService);

  protected tabs: Tab[] = [
    { label: 'All', query: {} },
    { label: 'With access', query: { access: 'active' } },
    { label: 'No access', query: { access: 'none', role: 'member' } },
    { label: 'Admins', query: { role: 'admin' } },
    { label: 'Blocked', query: { status: 'blocked' } },
  ];

  protected members = signal<Member[]>([]);
  protected total = signal(0);
  protected page = signal(1);
  protected tab = signal(0);
  protected q = signal('');
  protected loading = signal(true);
  protected busy = signal(false);
  protected error = signal('');
  protected openId = signal<string | null>(null);
  protected me = () => this.auth.user()?.id;
  protected today = new Date().toISOString().slice(0, 10);
  protected untilDate = '';
  private timer: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    void this.load();
  }

  setTab(i: number): void {
    this.tab.set(i);
    void this.load();
  }

  search(value: string): void {
    this.q.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.load(), 250);
  }

  toggle(m: Member): void {
    this.untilDate = '';
    this.openId.set(this.openId() === m.id ? null : m.id);
  }

  async load(page = 1): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const res = await this.admin.members({ ...this.tabs[this.tab()].query, q: this.q().trim(), page });
      this.members.set(page === 1 ? res.members : [...this.members(), ...res.members]);
      this.total.set(res.total);
      this.page.set(page);
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  grant(m: Member, days: number): void {
    // Extends from the current end date when access is still running.
    const from = m.access.active && m.access.endsAt ? new Date(m.access.endsAt).getTime() : Date.now();
    void this.apply(m, { access: { plan: m.access.active && m.access.plan ? m.access.plan : 'manual', endsAt: new Date(from + days * DAY).toISOString() } });
  }

  grantUntil(m: Member): void {
    // End of the chosen day, in the admin's own time zone.
    const end = new Date(`${this.untilDate}T23:59:59`);
    void this.apply(m, { access: { plan: m.access.plan || 'manual', endsAt: end.toISOString() } });
  }

  revoke(m: Member): void {
    if (confirm(`Remove access for ${m.name}? Members-only guides lock for them straight away.`)) void this.apply(m, { access: null });
  }

  setRole(m: Member, role: 'member' | 'admin'): void {
    const text = role === 'admin'
      ? `Make ${m.name} an admin? They'll be able to edit and publish guides and manage members.`
      : `Remove admin from ${m.name}?`;
    if (confirm(text)) void this.apply(m, { role });
  }

  setStatus(m: Member, status: 'active' | 'blocked'): void {
    if (status === 'active' || confirm(`Block ${m.name}? They'll be signed out and can't sign in until you unblock them.`)) {
      void this.apply(m, { status });
    }
  }

  private async apply(m: Member, changes: MemberChanges): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      const updated = await this.admin.updateMember(m.id, changes);
      this.members.set(this.members().map((x) => (x.id === updated.id ? updated : x)));
      this.untilDate = '';
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }
}
