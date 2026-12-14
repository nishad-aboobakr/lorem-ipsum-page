import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AuthDialogService } from '../../core/auth-dialog.service';
import { errorMessage } from '../../core/api-error';

@Component({
  selector: 'app-reset-password',
  imports: [FormsModule, RouterLink],
  template: `
    <main class="wrap page">
      <h1 class="page-title">Set a new password</h1>
      @if (done()) {
        <p class="msg ok">Your password is changed and you're signed in. Other devices have been signed out.</p>
        <a class="btn-red go" routerLink="/guides">Browse guides</a>
      } @else if (!code) {
        <p class="sub">This reset link isn't complete. Ask for a new one from the sign-in box.</p>
        <button type="button" class="btn-ghost" (click)="askAgain()">Ask for a new link</button>
      } @else {
        <p class="sub">Pick a password with at least 8 characters.</p>
        <form class="field" (ngSubmit)="save()" novalidate>
          <label for="pw">New password</label>
          <input id="pw" name="pw" type="password" autocomplete="new-password" minlength="8" [(ngModel)]="password" />
          <label for="pw2">Type it again</label>
          <input id="pw2" name="pw2" type="password" autocomplete="new-password" minlength="8" [(ngModel)]="confirm" />
          <button type="submit" class="btn-red" [disabled]="busy()">{{ busy() ? 'Please wait…' : 'Save password' }}</button>
          <p class="msg err" aria-live="polite">{{ error() }}</p>
        </form>
        @if (expired()) {
          <button type="button" class="btn-ghost" (click)="askAgain()">Ask for a new link</button>
        }
      }
    </main>
  `,
  styles: `
    .page{padding-top:40px;padding-bottom:72px;max-width:420px}
    .go{display:inline-block;margin-top:12px;text-decoration:none}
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

  ngOnInit(): void {
    this.code = this.token() ?? '';
    // Take the token out of the address bar so it isn't kept in history or sent on as a referrer.
    if (this.code) history.replaceState(history.state, '', '/reset-password');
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
      this.error.set(errorMessage(err));
      this.expired.set(true);
    } finally {
      this.busy.set(false);
    }
  }
}
