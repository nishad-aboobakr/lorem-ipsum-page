import { Component, NgZone, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon';
import { SeoService } from '../../core/seo.service';
import { VerifyNotice } from '../../shared/verify-notice';
import { AuthService } from '../../core/auth.service';
import { AuthDialogService } from '../../core/auth-dialog.service';
import { errorMessage } from '../../core/api-error';
import { CheckoutResult, PaymentsService, Plan, PlansInfo, planLength, price } from '../../core/payments.service';

type RazorpayCtor = new (options: Record<string, unknown>) => {
  open(): void;
  on(event: string, cb: (resp: { error?: { description?: string } }) => void): void;
};

@Component({
  selector: 'app-join',
  imports: [DatePipe, RouterLink, Icon, VerifyNotice],
  template: `
    <div class="container page">
      <header class="head">
        <span class="eyebrow"><app-icon name="sparkles" [size]="16" />Membership</span>
        <h1 class="page-title">Unlock every reel guide</h1>
        <p class="lead muted">Get the exact prompts, tools and steps behind every video, plus new guides as they're added.</p>
      </header>

      @if (done(); as user) {
        <section class="card done">
          <span class="ok-ic"><app-icon name="check" [size]="24" /></span>
          <h2>You're in</h2>
          <p class="muted">Every guide is open to you until {{ user.access.endsAt | date: 'd MMMM y' }}.</p>
          <a routerLink="/guides" class="btn btn-primary btn-lg">Browse guides<app-icon name="arrow-right" [size]="18" /></a>
        </section>
      } @else {
        @if (error()) { <div class="alert alert-error mb" role="alert"><app-icon name="alert" [size]="16" />{{ error() }}</div> }

        @if (!auth.isAdmin()) { <app-verify-notice /> }
        @if (auth.isAdmin()) {
          <div class="alert alert-info mb">You're an admin, so every guide is already open to you.</div>
        } @else if (auth.user()?.access?.active) {
          <div class="alert alert-ok mb">You're a member until {{ auth.user()!.access.endsAt | date: 'd MMMM y' }}. Paying again adds time on top.</div>
        }

        @if (loading()) {
          <div class="plans">@for (n of [1, 2]; track n) { <div class="skel" style="height:320px"></div> }</div>
        } @else if (!info()?.open) {
          <div class="empty">
            <div class="ic"><app-icon name="clock" [size]="22" /></div>
            <h3>Membership opens soon</h3>
            <p>Create a free account now to open the free guides. You'll be able to join right here.</p>
            @if (!auth.isSignedIn()) {
              <button type="button" class="btn btn-primary" (click)="dialog.open('signup', '/join')">Create free account</button>
            } @else {
              <a routerLink="/guides" class="btn btn-secondary">Browse free guides</a>
            }
          </div>
        } @else {
          <div class="plans">
            @for (p of info()!.plans; track p.id; let first = $first) {
              <section class="card plan" [class.main]="first && info()!.plans.length > 1">
                <h2>{{ p.name }}</h2>
                <p class="amount"><strong>{{ price(p.amount, p.currency) }}</strong><span>for {{ planLength(p.durationDays) }}</span></p>
                @if (p.description) { <p class="desc muted">{{ p.description }}</p> }
                <ul>
                  <li><app-icon name="check" [size]="16" />Every guide in the library</li>
                  <li><app-icon name="check" [size]="16" />All prompts with one-tap copy</li>
                  <li><app-icon name="check" [size]="16" />Step-by-step instructions</li>
                  <li><app-icon name="check" [size]="16" />New guides as they're added</li>
                </ul>
                <button type="button" class="btn btn-primary btn-lg btn-block" [disabled]="busy() !== null || auth.isAdmin()" (click)="buy(p)">
                  {{ busy() === p.id ? 'Opening payment…' : 'Pay ' + price(p.amount, p.currency) }}
                </button>
                <span class="small muted note">One-time payment. It doesn't renew by itself.</span>
              </section>
            }
          </div>
          <p class="small muted secure"><app-icon name="shield" [size]="16" />Payments are handled by Razorpay. UPI, cards, net banking and wallets work.</p>
          <p class="small muted agree">By paying, you agree to our <a routerLink="/terms">terms</a> and <a routerLink="/refunds">refund policy</a>. All payments are final.</p>
        }
      }
    </div>
  `,
  styles: `
    .head{text-align:center;max-width:620px;margin:0 auto 32px}
    .head .eyebrow{justify-content:center;margin-bottom:10px}
    .lead{margin-top:10px;font-size:17px}
    .mb{margin-bottom:16px}
    .plans{display:grid;gap:20px;max-width:760px;margin:0 auto}
    @media (min-width:720px){.plans{grid-template-columns:repeat(auto-fit,minmax(300px,1fr))}}
    .plan{display:flex;flex-direction:column;padding:28px}
    .plan.main{border-color:var(--brand-tx);box-shadow:0 0 0 1px var(--brand),var(--sh-md)}
    .plan h2{font-size:18px;font-weight:600}
    .amount{display:flex;align-items:baseline;gap:8px;margin:12px 0 6px;flex-wrap:wrap}
    .amount strong{font-size:40px;font-weight:800;letter-spacing:-.03em}
    .amount span{color:var(--text-3)}
    .desc{margin:0 0 8px}
    ul{list-style:none;padding:0;margin:16px 0 24px;display:grid;gap:10px;font-size:14px}
    li{display:flex;align-items:center;gap:10px}
    li app-icon{color:var(--ok)}
    .note{text-align:center;margin-top:10px}
    .agree{text-align:center;margin-top:8px}
    .agree a{color:var(--fg);text-decoration:underline}
    .secure{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:24px;text-align:center}
    .done{max-width:480px;margin:0 auto;text-align:center;padding:40px 24px}
    .ok-ic{width:56px;height:56px;border-radius:50%;background:var(--ok-50);color:var(--ok);display:inline-flex;align-items:center;justify-content:center;margin-bottom:14px}
    .done h2{font-size:24px;font-weight:700;margin-bottom:6px}
    .done p{margin-bottom:22px}
  `,
})
export class Join implements OnInit {
  protected auth = inject(AuthService);
  protected dialog = inject(AuthDialogService);
  private payments = inject(PaymentsService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private zone = inject(NgZone);

  protected info = signal<PlansInfo | null>(null);
  protected loading = signal(true);
  protected busy = signal<string | null>(null);
  protected error = signal('');
  protected paidUser = signal(false);
  protected done = computed(() => (this.paidUser() ? this.auth.user() : null));
  protected price = price;
  protected planLength = planLength;

  constructor() {
    inject(SeoService).set({
      title: 'Join · copycat.video',
      description: 'Become a copycat.video member to open every guide: the exact prompts, tools and edit steps behind each AI reel, plus new guides as they are added.',
      path: '/join',
    });
  }

  async ngOnInit(): Promise<void> {
    // Coming back from the redirect flow used in Instagram's and Facebook's browsers.
    const result = this.route.snapshot.queryParamMap.get('payment');
    if (result) {
      this.router.navigate([], { queryParams: {}, replaceUrl: true });
      if (result === 'success') {
        await this.auth.refresh();
        this.paidUser.set(true);
      } else {
        this.error.set("The payment didn't go through, and no money was taken for it. You can try again below.");
      }
    }
    try {
      this.info.set(await this.payments.plans());
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  async buy(plan: Plan): Promise<void> {
    this.error.set('');
    if (!this.auth.isSignedIn()) {
      this.dialog.open('signup', '/join');
      return;
    }
    this.busy.set(plan.id);
    try {
      await this.payments.loadCheckout();
      const order = await this.payments.createOrder(plan.id);
      const Razorpay = (window as unknown as { Razorpay: RazorpayCtor }).Razorpay;
      const options: Record<string, unknown> = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: 'copycat.video',
        description: `${order.planName} membership`,
        prefill: order.prefill,
        theme: { color: '#e11d2e' },
        modal: { ondismiss: () => this.zone.run(() => this.busy.set(null)) },
      };
      if (this.payments.inAppBrowser()) {
        options['callback_url'] = this.payments.redirectUrl();
        options['redirect'] = true;
      } else {
        options['handler'] = (resp: CheckoutResult) => this.zone.run(() => this.confirm(resp));
      }
      const rzp = new Razorpay(options);
      rzp.on('payment.failed', (resp) =>
        this.zone.run(() => this.error.set(resp.error?.description || "The payment didn't go through. You can try again.")),
      );
      rzp.open();
    } catch (err) {
      this.busy.set(null);
      this.error.set(err instanceof Error && err.message === 'checkout_load_failed'
        ? "The payment window couldn't load. Check your connection and try again."
        : errorMessage(err));
    }
  }

  private async confirm(resp: CheckoutResult): Promise<void> {
    this.busy.set('confirming');
    try {
      this.auth.setUser(await this.payments.verify(resp));
      this.paidUser.set(true);
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.busy.set(null);
    }
  }
}
