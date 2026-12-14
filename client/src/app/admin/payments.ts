import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from './admin.service';
import { AdminPayment, PaymentStatus, PaymentTotals } from './admin.models';
import { errorMessage } from '../core/api-error';
import { price } from '../core/payments.service';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-admin-payments',
  imports: [FormsModule, DatePipe, Icon],
  template: `
    <div class="page-head">
      <div>
        <h1 class="page-title">Payments</h1>
        <p class="sub">Every checkout attempt, whether it was paid, failed or left unfinished.</p>
      </div>
    </div>

    @if (totals().length) {
      <div class="stats">
        @for (t of totals(); track t.currency) {
          <div class="card stat"><span class="small muted">Received</span><strong>{{ price(t.amount, t.currency) }}</strong><span class="small muted">{{ t.count }} paid {{ t.count === 1 ? 'payment' : 'payments' }}</span></div>
        }
      </div>
    }

    <div class="toolbar">
      <div class="seg" role="tablist">
        @for (t of tabs; track t.label; let i = $index) {
          <button type="button" role="tab" [class.on]="tab() === i" (click)="setTab(i)">{{ t.label }}</button>
        }
      </div>
      <div class="search">
        <app-icon name="search" [size]="16" />
        <input class="input" type="search" placeholder="Name, email or payment ID" [ngModel]="q()" (ngModelChange)="search($event)" aria-label="Search payments" />
      </div>
    </div>

    @if (error()) { <div class="alert alert-error mb" role="alert"><app-icon name="alert" [size]="16" />{{ error() }}</div> }

    @if (loading() && !payments().length) {
      <div class="table-card">@for (n of [1, 2, 3]; track n) { <div class="skel row-sk"></div> }</div>
    } @else if (!payments().length) {
      <div class="empty">
        <div class="ic"><app-icon name="card" [size]="22" /></div>
        <h3>No payments here yet</h3>
        <p>Payments show up as soon as a member starts a checkout.</p>
      </div>
    } @else {
      <div class="table-card">
        <div class="table-scroll">
          <table class="table stack">
            <thead><tr><th>Member</th><th>Plan</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              @for (p of payments(); track p.id) {
                <tr>
                  <td>
                    @if (p.user) { <strong>{{ p.user.name }}</strong><div class="small muted">{{ p.user.email }}</div> }
                    @else { <span class="muted">Deleted account</span> }
                  </td>
                  <td>{{ p.planName }}</td>
                  <td class="nowrap">{{ price(p.amount, p.currency) }}@if (p.method) { <div class="small muted">{{ method(p.method) }}</div> }</td>
                  <td>
                    @switch (p.status) {
                      @case ('paid') { <span class="badge badge-ok">Paid</span> }
                      @case ('failed') { <span class="badge badge-bad" [title]="p.error || ''">Failed</span> }
                      @default { <span class="badge">Not finished</span> }
                    }
                    @if (p.status === 'paid' && p.accessEndsAt) { <div class="small muted">Access to {{ p.accessEndsAt | date: 'd MMM y' }}</div> }
                    @if (p.status === 'failed' && p.error) { <div class="small muted err">{{ p.error }}</div> }
                  </td>
                  <td class="small nowrap">
                    {{ (p.paidAt || p.createdAt) | date: 'd MMM y, h:mm a' }}
                    <div class="muted mono">{{ p.paymentId || p.orderId }}</div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="table-foot">
          <span>Showing {{ payments().length }} of {{ total() }}</span>
          @if (payments().length < total()) {
            <button type="button" class="btn btn-secondary btn-sm" [disabled]="loading()" (click)="load(page() + 1)">{{ loading() ? 'Loading…' : 'Load more' }}</button>
          }
        </div>
      </div>
    }
  `,
  styles: `
    .mb{margin-bottom:14px}
    .stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin-bottom:20px}
    @media (max-width:640px){.stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}
    .stat{padding:16px 18px;display:flex;flex-direction:column;gap:2px}
    .stat strong{font-size:26px;font-weight:700;letter-spacing:-.02em}
    .row-sk{height:52px;margin:12px 16px;border-radius:8px}
    .nowrap{white-space:nowrap}
    .mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px}
    .err{max-width:240px}
  `,
})
export class AdminPayments implements OnInit {
  private admin = inject(AdminService);

  protected tabs: { label: string; status: PaymentStatus | '' }[] = [
    { label: 'All', status: '' },
    { label: 'Paid', status: 'paid' },
    { label: 'Failed', status: 'failed' },
    { label: 'Not finished', status: 'created' },
  ];

  protected payments = signal<AdminPayment[]>([]);
  protected totals = signal<PaymentTotals[]>([]);
  protected total = signal(0);
  protected page = signal(1);
  protected tab = signal(0);
  protected q = signal('');
  protected loading = signal(true);
  protected error = signal('');
  protected price = price;
  private timer: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.load(1);
  }

  protected method(m: string): string {
    const names: Record<string, string> = { upi: 'UPI', card: 'Card', netbanking: 'Net banking', wallet: 'Wallet', emi: 'EMI', paylater: 'Pay later' };
    return names[m] ?? m;
  }

  protected setTab(i: number): void {
    this.tab.set(i);
    this.load(1);
  }

  protected search(value: string): void {
    this.q.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.load(1), 300);
  }

  protected async load(page: number): Promise<void> {
    this.loading.set(true);
    try {
      const res = await this.admin.payments({ status: this.tabs[this.tab()].status, q: this.q().trim(), page });
      this.payments.set(page === 1 ? res.payments : [...this.payments(), ...res.payments]);
      this.total.set(res.total);
      this.totals.set(res.paid);
      this.page.set(page);
      this.error.set('');
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }
}
