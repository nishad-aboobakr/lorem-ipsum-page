import { Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AuthDialogService } from '../../core/auth-dialog.service';
import { errorMessage } from '../../core/api-error';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-verify-email',
  imports: [RouterLink, Icon],
  template: `
    <div class="wrap">
      <div class="card box">
        <span class="ic"><app-icon [name]="done() ? 'check' : 'mail'" [size]="22" /></span>
        @if (done()) {
          <h1>Email confirmed</h1>
          <p class="muted">Thanks. Your account is all set, and you're signed in.</p>
          <a class="btn btn-primary btn-block btn-lg" routerLink="/guides">Browse guides</a>
        } @else if (checking()) {
          <h1>Confirming your email…</h1>
          <p class="muted">This takes a moment.</p>
        } @else if (error()) {
          <h1>Something went wrong</h1>
          <p class="muted">{{ error() }}</p>
          <button type="button" class="btn btn-primary btn-block btn-lg" (click)="confirm()">Try again</button>
        } @else {
          <h1>This link no longer works</h1>
          <p class="muted">Confirmation links work once and only for 48 hours. Sign in with your email and password and we'll send you a new one.</p>
          @if (auth.isSignedIn()) {
            <a class="btn btn-primary btn-block btn-lg" routerLink="/account">Go to your account</a>
          } @else {
            <button type="button" class="btn btn-primary btn-block btn-lg" (click)="signIn()">Sign in</button>
          }
        }
      </div>
    </div>
  `,
  styles: `
    .box{max-width:440px;margin:64px auto 96px;padding:36px 32px;box-shadow:var(--sh-md);text-align:center}
    .ic{width:48px;height:48px;border-radius:12px;background:var(--brand-50);color:var(--brand-tx);display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px}
    h1{font-size:24px;font-weight:700;margin-bottom:8px}
    .muted{margin-bottom:24px}
  `,
})
export class VerifyEmail implements OnInit {
  /** From the ?token= in the emailed link. */
  readonly token = input<string>();
  protected auth = inject(AuthService);
  private dialog = inject(AuthDialogService);

  private code = '';
  protected checking = signal(true);
  protected done = signal(false);
  protected error = signal('');

  ngOnInit(): void {
    this.code = this.token() ?? '';
    // Take the token out of the address bar so it isn't kept in history or sent on as a referrer.
    if (this.code) history.replaceState(history.state, '', '/verify-email');
    this.confirm();
  }

  async confirm(): Promise<void> {
    this.error.set('');
    if (!this.code) return this.checking.set(false);
    this.checking.set(true);
    try {
      await this.auth.verifyEmail(this.code);
      this.done.set(true);
    } catch (err) {
      const code = (err as { error?: { code?: string } })?.error?.code;
      if (code !== 'bad_token') this.error.set(errorMessage(err));
      // A link opened twice still means the email is confirmed.
      else if (this.auth.user()?.emailVerified === true) this.done.set(true);
    } finally {
      this.checking.set(false);
    }
  }

  signIn(): void {
    this.dialog.open('signin');
  }
}
