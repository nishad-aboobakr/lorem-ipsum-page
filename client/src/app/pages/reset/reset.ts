import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AuthDialogService } from '../../core/auth-dialog.service';
import { errorMessage } from '../../core/api-error';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-reset-password',
  imports: [FormsModule, RouterLink, Icon],
  template: `
    <div class="wrap">
      <div class="card box">
        <span class="ic"><app-icon [name]="done() ? 'check' : 'lock'" [size]="22" /></span>
        @if (done()) {
          <h1>Password updated</h1>
          <p class="muted">You're signed in with your new password. Other devices have been signed out.</p>
          <a class="btn btn-primary btn-block btn-lg" routerLink="/guides">Browse guides</a>
        } @else if (!code) {
          <h1>This link isn't complete</h1>
          <p class="muted">Ask for a new reset link and use the newest email.</p>
          <button type="button" class="btn btn-primary btn-block btn-lg" (click)="askAgain()">Send a new link</button>
        } @else if (checking()) {
          <h1>Checking your link…</h1>
          <p class="muted">This takes a moment.</p>
        } @else if (expired()) {
          <h1>This link no longer works</h1>
          <p class="muted">Reset links work once and only for 30 minutes. Ask for a new one and use the newest email.</p>
          <button type="button" class="btn btn-primary btn-block btn-lg" (click)="askAgain()">Send a new link</button>
        } @else {
          <h1>Set a new password</h1>
          <p class="muted">Choose a password with at least 8 characters.</p>
          <form (ngSubmit)="save()" novalidate>
            <div class="field">
              <label for="pw">New password</label>
              <input id="pw" name="pw" type="password" autocomplete="new-password" minlength="8" [(ngModel)]="password" />
            </div>
            <div class="field">
              <label for="pw2">Confirm password</label>
              <input id="pw2" name="pw2" type="password" autocomplete="new-password" minlength="8" [(ngModel)]="confirm" />
            </div>
            @if (error()) { <div class="alert alert-error mb" role="alert">{{ error() }}</div> }
            <button type="submit" class="btn btn-primary btn-block btn-lg" [disabled]="busy()">{{ busy() ? 'Please wait…' : 'Save password' }}</button>
          </form>
        }
      </div>
    </div>
  `,
  styles: `
    .box{max-width:440px;margin:64px auto 96px;padding:36px 32px;box-shadow:var(--sh-md);text-align:center}
    .box form{text-align:left}
    .ic{width:48px;height:48px;border-radius:12px;background:var(--brand-50);color:var(--brand-tx);display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px}
    h1{font-size:24px;font-weight:700;margin-bottom:8px}
    .muted{margin-bottom:24px}
    .mb{margin-bottom:14px}
    .mt{margin-top:10px}
  `,
})
export class ResetPassword implements OnInit {
  /** From the ?token= in the emailed link. */
  readonly token = input<string>();
  private auth = inject(AuthService);
  private dialog = inject(AuthDialogService);

  protected code = '';
  protected password = '';
  protected confirm = '';
  protected busy = signal(false);
  protected error = signal('');
  protected expired = signal(false);
  protected done = signal(false);
  protected checking = signal(false);

  ngOnInit(): void {
    this.code = this.token() ?? '';
    // Take the token out of the address bar so it isn't kept in history or sent on as a referrer.
    if (!this.code) return;
    history.replaceState(history.state, '', '/reset-password');
    this.checking.set(true);
    this.auth.checkResetToken(this.code).then((ok) => {
      this.expired.set(!ok);
      this.checking.set(false);
    });
  }

  askAgain(): void {
    this.dialog.open('forgot');
  }

  async save(): Promise<void> {
    this.error.set('');
    if (this.password.length < 8) return this.error.set('Password must be at least 8 characters.');
    if (this.password !== this.confirm) return this.error.set("The two passwords don't match.");
    this.busy.set(true);
    try {
      await this.auth.resetPassword(this.code, this.password);
      this.password = this.confirm = '';
      this.done.set(true);
    } catch (err) {
      const code = (err as { error?: { code?: string } })?.error?.code;
      if (code === 'bad_token') {
        this.expired.set(true);
      } else {
        this.error.set(errorMessage(err));
      }
    } finally {
      this.busy.set(false);
    }
  }
}
