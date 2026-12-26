import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, MemberQuery } from './admin.service';
import { Member, MemberChanges } from './admin.models';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/api-error';
import { Icon } from '../shared/icon';

type Tab = { label: string; query: Pick<MemberQuery, 'role' | 'status' | 'access' | 'emails'> };

const DAY = 24 * 60 * 60 * 1000;

@Component({
  selector: 'app-admin-members',
  imports: [FormsModule, DatePipe, Icon],
  host: { '(document:keydown.escape)': 'openId.set(null)' },
  template: `
    <div class="page-head">
      <div>
        <h1 class="page-title">Members</h1>
        <p class="sub">Find anyone who signed up, give them access, or change their role.</p>
      </div>
    </div>

    <div class="toolbar">
      <div class="seg" role="tablist">
        @for (t of tabs; track t.label; let i = $index) {
          <button type="button" role="tab" [class.on]="tab() === i" (click)="setTab(i)">{{ t.label }}</button>
        }
      </div>
      <div class="search">
        <app-icon name="search" [size]="16" />
        <input class="input" type="search" placeholder="Search name or email" [ngModel]="q()" (ngModelChange)="search($event)" aria-label="Search members" />
      </div>
    </div>

    @if (error() && !openId()) { <div class="alert alert-error mb" role="alert"><app-icon name="alert" [size]="16" />{{ error() }}</div> }

    @if (loading() && !members().length) {
      <div class="table-card">@for (n of [1, 2, 3, 4]; track n) { <div class="skel row-sk"></div> }</div>
    } @else if (!members().length) {
      <div class="empty">
        <div class="ic"><app-icon name="users" [size]="22" /></div>
        <h3>No accounts match</h3>
        <p>Try another search or tab.</p>
      </div>
    } @else {
      <div class="table-card">
        <div class="table-scroll">
          <table class="table stack">
            <thead><tr><th>Name</th><th>Access</th><th>Emails</th><th>Role</th><th>Joined</th><th></th></tr></thead>
            <tbody>
              @for (m of members(); track m.id) {
                <tr class="click" [class.sel]="openId() === m.id" (click)="toggle(m)">
                  <td>
                    <div class="person">
                      <span class="avatar">{{ m.name.charAt(0).toUpperCase() }}</span>
                      <span class="who"><button type="button" class="nm" (click)="$event.stopPropagation(); toggle(m)">{{ m.name }}</button><small>{{ m.email }}</small></span>
                    </div>
                  </td>
                  <td>
                    @if (m.status === 'blocked') { <span class="badge badge-bad">Blocked</span> }
                    @else if (m.role === 'admin') { <span class="badge badge-info">Full access</span> }
                    @else if (m.access.active) { <span class="badge badge-ok">Until {{ m.access.endsAt | date: 'd MMM y' }}</span> }
                    @else { <span class="badge">Free guides</span> }
                  </td>
                  <td data-label="Emails">
                    @if (m.emails?.newGuides) { <span class="badge badge-ok">Opted in</span> }
                    @else { <span class="badge">Not opted in</span> }
                  </td>
                  <td class="small">{{ m.role === 'admin' ? 'Admin' : 'Member' }}</td>
                  <td class="small muted nowrap" data-label="Joined">{{ m.createdAt | date: 'd MMM y' }}</td>
                  <td class="go"><app-icon name="chevron-right" [size]="16" /></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="table-foot">
          <span>Showing {{ members().length }} of {{ total() }}</span>
          @if (members().length < total()) {
            <button type="button" class="btn btn-secondary btn-sm" [disabled]="loading()" (click)="load(page() + 1)">{{ loading() ? 'Loading…' : 'Load more' }}</button>
          }
        </div>
      </div>
    }

    @if (selected(); as m) {
      <div class="scrim" (click)="openId.set(null)"></div>
      <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="mName">
        <div class="d-head">
          <span class="avatar lg">{{ m.name.charAt(0).toUpperCase() }}</span>
          <div class="who">
            <h2 id="mName">{{ m.name }}</h2>
            <small>{{ m.email }}</small>
          </div>
          <button type="button" class="btn btn-plain btn-icon btn-sm" aria-label="Close" (click)="openId.set(null)"><app-icon name="x" /></button>
        </div>

        <div class="d-body">
          @if (error()) { <div class="alert alert-error" role="alert">{{ error() }}</div> }

          <dl class="facts">
            <dt>Joined</dt><dd>{{ m.createdAt | date: 'd MMM y' }}</dd>
            <dt>Last sign in</dt><dd>{{ m.lastLoginAt ? (m.lastLoginAt | date: 'd MMM y, h:mm a') : 'Never' }}</dd>
            <dt>Saved guides</dt><dd>{{ m.savedCount }}</dd>
            <dt>Update emails</dt>
            <dd>
              @if (m.emails?.newGuides) { Opted in } @else if (m.emails?.source === 'unsubscribe') { Unsubscribed } @else if (m.emails?.source) { Turned off } @else { Not opted in }
              @if (m.emails?.changedAt) { <span class="muted"> · {{ m.emails?.source === 'signup' ? 'at sign-up' : m.emails?.source === 'account' ? 'on account page' : 'from an email' }}, {{ m.emails?.changedAt | date: 'd MMM y, h:mm a' }}</span> }
            </dd>
            @if (m.access.plan) { <dt>Plan</dt><dd>{{ m.access.plan }}</dd> }
          </dl>

          @if (m.role !== 'admin') {
            <section class="grp">
              <h3>Access</h3>
              <p class="small muted">{{ m.access.active ? 'Can open every guide until ' + (m.access.endsAt | date: 'd MMM y') + '.' : 'Can only open free guides right now.' }}</p>
              <div class="btn-row">
                <button type="button" class="btn btn-secondary btn-sm" [disabled]="busy()" (click)="grant(m, 30)"><app-icon name="plus" [size]="14" />{{ m.access.active ? 'Add' : 'Give' }} 30 days</button>
                <button type="button" class="btn btn-secondary btn-sm" [disabled]="busy()" (click)="grant(m, 365)"><app-icon name="plus" [size]="14" />{{ m.access.active ? 'Add' : 'Give' }} 1 year</button>
              </div>
              <div class="until">
                <label class="label" for="until">Or give access until a date</label>
                <div class="btn-row">
                  <input id="until" class="input" type="date" [(ngModel)]="untilDate" [min]="today" />
                  <button type="button" class="btn btn-primary btn-sm" [disabled]="busy() || !untilDate" (click)="grantUntil(m)">Set</button>
                </div>
              </div>
              @if (m.access.active) {
                <button type="button" class="btn btn-danger btn-sm" [disabled]="busy()" (click)="revoke(m)">Remove access</button>
              }
            </section>
          }

          <section class="grp">
            <h3>Account</h3>
            @if (m.id !== me()) {
              <div class="btn-row">
                @if (m.role === 'admin') {
                  <button type="button" class="btn btn-secondary btn-sm" [disabled]="busy() || m.listedAdmin" (click)="setRole(m, 'member')">Remove admin</button>
                } @else {
                  <button type="button" class="btn btn-secondary btn-sm" [disabled]="busy()" (click)="setRole(m, 'admin')"><app-icon name="shield" [size]="14" />Make admin</button>
                }
                @if (m.status === 'active') {
                  <button type="button" class="btn btn-danger btn-sm" [disabled]="busy()" (click)="setStatus(m, 'blocked')">Block</button>
                } @else {
                  <button type="button" class="btn btn-secondary btn-sm" [disabled]="busy()" (click)="setStatus(m, 'active')">Unblock</button>
                }
              </div>
              @if (m.listedAdmin) { <p class="small muted note">This email is set as an admin on the server, so the admin role can only be removed there.</p> }
            } @else {
              <p class="small muted">This is your own account.</p>
            }
          </section>
        </div>
      </aside>
    }
  `,
  styles: `
    .mb{margin-bottom:14px}
    .row-sk{height:52px;margin:12px 16px;border-radius:8px}
    .click{cursor:pointer}
    .sel td{background:var(--brand-50)!important}
    tr.sel{background:var(--brand-50)}
    .person{display:flex;align-items:center;gap:12px}
    .avatar{width:34px;height:34px;border-radius:50%;background:var(--hover);color:var(--text-2);font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;flex:none}
    .avatar.lg{width:44px;height:44px;font-size:16px;background:var(--fg);color:#fff}
    .who{display:flex;flex-direction:column;min-width:0}
    .who small{color:var(--text-3);font-size:13px;overflow:hidden;text-overflow:ellipsis}
    .nm{border:0;background:none;padding:0;font-weight:600;text-align:left;font-size:14px}
    .nowrap{white-space:nowrap}
    .go{color:#98a2b3;width:32px}
    .scrim{position:fixed;inset:0;background:rgba(16,24,40,.4);z-index:70;animation:fade .15s}
    .drawer{position:fixed;top:0;right:0;bottom:0;width:min(440px,100%);background:#fff;z-index:71;box-shadow:var(--sh-lg);display:flex;flex-direction:column;animation:slide .2s ease}
    @keyframes slide{from{transform:translateX(24px);opacity:0}}
    .d-head{display:flex;align-items:center;gap:12px;padding:20px;border-bottom:1px solid var(--line)}
    .d-head .who{flex:1}
    .d-head h2{font-size:17px;font-weight:600}
    .d-body{padding:20px;overflow-y:auto;display:flex;flex-direction:column;gap:20px}
    .facts{display:grid;grid-template-columns:120px 1fr;gap:8px 12px;margin:0;font-size:14px;padding:14px 16px;background:var(--soft);border-radius:12px}
    .facts dt{color:var(--text-3)}
    .facts dd{margin:0;font-weight:500}
    .grp{display:flex;flex-direction:column;gap:10px;align-items:flex-start}
    .grp+.grp{border-top:1px solid var(--line);padding-top:20px}
    h3{font-size:15px;font-weight:600}
    .btn-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    .until{display:flex;flex-direction:column;gap:6px;width:100%}
    .until .input{width:auto;min-height:34px;padding:5px 10px}
    .note{margin-top:4px}
  `,
})
export class AdminMembers implements OnInit {
  private admin = inject(AdminService);
  private auth = inject(AuthService);

  protected tabs: Tab[] = [
    { label: 'All', query: {} },
    { label: 'With access', query: { access: 'active' } },
    { label: 'No access', query: { access: 'none', role: 'member' } },
    { label: 'Opted in to emails', query: { emails: 'on' } },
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
  protected selected = computed(() => this.members().find((m) => m.id === this.openId()) ?? null);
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
    this.error.set('');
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

