import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminService } from './admin.service';
import { AdminPlan, GatewayStatus } from './admin.models';
import { errorMessage } from '../core/api-error';
import { planLength, price } from '../core/payments.service';
import { Icon } from '../shared/icon';

interface Draft {
  id: string | null;
  name: string;
  description: string;
  rupees: number | null;
  durationDays: number | null;
  active: boolean;
}

const EMPTY: Draft = { id: null, name: '', description: '', rupees: null, durationDays: 30, active: true };

@Component({
  selector: 'app-admin-plans',
  imports: [FormsModule, Icon],
  host: { '(document:keydown.escape)': 'draft.set(null)' },
  template: `
    <div class="page-head">
      <div>
        <h1 class="page-title">Plans</h1>
        <p class="sub">Set what membership costs and how long it lasts. Members see the active plans on the Join page.</p>
      </div>
      <button type="button" class="btn btn-primary" (click)="edit()"><app-icon name="plus" [size]="16" />New plan</button>
    </div>

    @if (gateway(); as g) {
      <section class="card gw">
        <div class="gw-row">
          <span class="gw-ic" [class.ok]="g.ready"><app-icon [name]="g.ready ? 'check' : 'alert'" [size]="18" /></span>
          <div class="gw-text">
            <strong>
              @if (!g.ready) { Razorpay isn't connected yet }
              @else if (g.mode === 'test') { Razorpay is connected in test mode }
              @else if (g.mode === 'live') { Razorpay is connected and taking real payments }
              @else { Razorpay is connected }
            </strong>
            <span class="small muted">
              @if (!g.ready) { Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to the backend's environment on Render. }
              @else if (g.mode === 'test') { Payments use Razorpay's test cards and UPI, and no real money moves. }
              @else { Payments open as soon as one plan is active. }
            </span>
          </div>
        </div>
        <div class="gw-checks small">
          <span><app-icon [name]="g.ready ? 'check' : 'x'" [size]="14" />API keys</span>
          <span><app-icon [name]="g.webhook ? 'check' : 'x'" [size]="14" />Webhook secret</span>
          <span><app-icon [name]="hasActive() ? 'check' : 'x'" [size]="14" />An active plan</span>
        </div>
      </section>
    }

    @if (error() && !draft()) { <div class="alert alert-error mb" role="alert"><app-icon name="alert" [size]="16" />{{ error() }}</div> }

    @if (loading()) {
      <div class="table-card">@for (n of [1, 2]; track n) { <div class="skel row-sk"></div> }</div>
    } @else if (!plans().length) {
      <div class="empty">
        <div class="ic"><app-icon name="sparkles" [size]="22" /></div>
        <h3>No plans yet</h3>
        <p>Create a plan to open membership. You can change the price any time.</p>
        <button type="button" class="btn btn-primary" (click)="edit()"><app-icon name="plus" [size]="16" />New plan</button>
      </div>
    } @else {
      <div class="table-card">
        <div class="table-scroll">
          <table class="table stack">
            <thead><tr><th>Plan</th><th>Price</th><th>Length</th><th>Status</th><th></th></tr></thead>
            <tbody>
              @for (p of plans(); track p.id) {
                <tr>
                  <td><strong>{{ p.name }}</strong>@if (p.description) { <div class="small muted">{{ p.description }}</div> }</td>
                  <td class="nowrap">{{ price(p.amount, p.currency) }}</td>
                  <td class="nowrap">{{ planLength(p.durationDays) }}</td>
                  <td>@if (p.active) { <span class="badge badge-ok">On sale</span> } @else { <span class="badge">Hidden</span> }</td>
                  <td class="acts">
                    <button type="button" class="btn btn-plain btn-icon btn-sm" aria-label="Edit plan" title="Edit" (click)="edit(p)"><app-icon name="edit" [size]="16" /></button>
                    <button type="button" class="btn btn-plain btn-icon btn-sm" aria-label="Delete plan" title="Delete" [disabled]="busy()" (click)="remove(p)"><app-icon name="trash" [size]="16" /></button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }

    @if (draft(); as d) {
      <div class="scrim" (click)="draft.set(null)"></div>
      <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="pTitle">
        <div class="d-head">
          <h2 id="pTitle">{{ d.id ? 'Edit plan' : 'New plan' }}</h2>
          <button type="button" class="btn btn-plain btn-icon btn-sm" aria-label="Close" (click)="draft.set(null)"><app-icon name="x" /></button>
        </div>
        <form class="d-body" (ngSubmit)="save(d)">
          @if (error()) { <div class="alert alert-error" role="alert">{{ error() }}</div> }
          <div class="field">
            <label for="pName">Name</label>
            <input id="pName" name="name" [(ngModel)]="d.name" maxlength="60" placeholder="e.g. Monthly" required />
          </div>
          <div class="field">
            <label for="pPrice">Price in rupees</label>
            <input id="pPrice" name="rupees" type="number" inputmode="decimal" min="1" step="0.01" [(ngModel)]="d.rupees" placeholder="e.g. 199" required />
            <span class="hint">Razorpay takes at least ₹1.</span>
          </div>
          <div class="field">
            <label for="pDays">Access length in days</label>
            <input id="pDays" name="days" type="number" min="1" max="3650" step="1" [(ngModel)]="d.durationDays" required />
            <div class="presets">
              @for (o of presets; track o.days) {
                <button type="button" class="btn btn-secondary btn-sm" [class.on]="d.durationDays === o.days" (click)="d.durationDays = o.days">{{ o.label }}</button>
              }
            </div>
          </div>
          <div class="field">
            <label for="pDesc">Short description <span class="muted">(optional)</span></label>
            <textarea id="pDesc" name="description" [(ngModel)]="d.description" maxlength="300" placeholder="e.g. Best for trying it out"></textarea>
          </div>
          <label class="check"><input type="checkbox" name="active" [(ngModel)]="d.active" />Show this plan on the Join page</label>
          <div class="d-foot">
            <button type="button" class="btn btn-secondary" (click)="draft.set(null)">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="busy()">{{ busy() ? 'Saving…' : 'Save plan' }}</button>
          </div>
        </form>
      </aside>
    }
  `,
  styles: `
    .mb{margin-bottom:14px}
    .gw{padding:16px 18px;margin-bottom:20px;display:flex;flex-direction:column;gap:12px}
    .gw-row{display:flex;gap:12px;align-items:flex-start}
    .gw-ic{width:34px;height:34px;border-radius:50%;background:var(--warn-50,#fffaeb);color:var(--warn,#b54708);display:flex;align-items:center;justify-content:center;flex:none}
    .gw-ic.ok{background:var(--ok-50);color:var(--ok)}
    .gw-text{display:flex;flex-direction:column;gap:2px}
    .gw-checks{display:flex;gap:16px;flex-wrap:wrap;color:var(--text-2)}
    .gw-checks span{display:inline-flex;align-items:center;gap:6px}
    .row-sk{height:52px;margin:12px 16px;border-radius:8px}
    .nowrap{white-space:nowrap}
    .acts{white-space:nowrap;text-align:right;width:90px}
    .scrim{position:fixed;inset:0;background:rgba(16,24,40,.4);z-index:70}
    .drawer{position:fixed;top:0;right:0;bottom:0;width:min(440px,100%);background:var(--surface);z-index:71;box-shadow:var(--sh-lg);display:flex;flex-direction:column}
    .d-head{display:flex;align-items:center;justify-content:space-between;padding:20px;border-bottom:1px solid var(--line)}
    .d-head h2{font-size:17px;font-weight:600}
    .d-body{padding:20px;overflow-y:auto;display:flex;flex-direction:column}
    .presets{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}
    .presets .on{border-color:var(--brand-tx);color:var(--brand-tx);background:var(--brand-50)}
    .d-foot{display:flex;justify-content:flex-end;gap:8px;margin-top:24px}
  `,
})
export class AdminPlans implements OnInit {
  private admin = inject(AdminService);

  protected plans = signal<AdminPlan[]>([]);
  protected gateway = signal<GatewayStatus | null>(null);
  protected loading = signal(true);
  protected busy = signal(false);
  protected error = signal('');
  protected draft = signal<Draft | null>(null);
  protected price = price;
  protected planLength = planLength;
  protected presets = [
    { label: '1 month', days: 30 },
    { label: '3 months', days: 90 },
    { label: '6 months', days: 180 },
    { label: '1 year', days: 365 },
  ];

  ngOnInit(): void {
    this.load();
  }

  protected hasActive(): boolean {
    return this.plans().some((p) => p.active);
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await this.admin.plans();
      this.plans.set(res.plans);
      this.gateway.set(res.gateway);
      this.error.set('');
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  protected edit(p?: AdminPlan): void {
    this.error.set('');
    this.draft.set(p
      ? { id: p.id, name: p.name, description: p.description, rupees: p.amount / 100, durationDays: p.durationDays, active: p.active }
      : { ...EMPTY });
  }

  protected async save(d: Draft): Promise<void> {
    const paise = Math.round((d.rupees ?? 0) * 100);
    const days = Number(d.durationDays);
    if (!d.name.trim()) return this.error.set('Give the plan a name.');
    if (!(paise >= 100)) return this.error.set('Set a price of at least ₹1.');
    if (!Number.isInteger(days) || days < 1 || days > 3650) return this.error.set('Set the length as whole days, from 1 to 3650.');
    const input = { name: d.name.trim(), description: d.description.trim(), amount: paise, durationDays: days, active: d.active };
    this.busy.set(true);
    this.error.set('');
    try {
      if (d.id) await this.admin.updatePlan(d.id, input);
      else await this.admin.createPlan(input);
      this.draft.set(null);
      await this.load();
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }

  protected async remove(p: AdminPlan): Promise<void> {
    if (!confirm(`Delete the ${p.name} plan?`)) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.admin.deletePlan(p.id);
      await this.load();
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }
}
