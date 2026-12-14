import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { AuthDialogService, AuthMode } from '../core/auth-dialog.service';
import { errorMessage } from '../core/api-error';

@Component({
  selector: 'app-auth-modal',
  imports: [FormsModule],
  host: { '(document:keydown.escape)': 'dialog.close()' },
  template: `
    @if (dialog.mode(); as mode) {
      <div class="modal" (click)="dialog.close()">
        <div class="box" role="dialog" aria-modal="true" aria-labelledby="authTitle" (click)="$event.stopPropagation()">
          <button type="button" class="close" aria-label="Close" (click)="dialog.close()">×</button>
          @if (mode === 'forgot') {
            <h2 id="authTitle">Reset your password</h2>
            <p class="sub">We'll email you a link to set a new one.</p>
            @if (sent()) {
              <p class="msg ok">If an account uses {{ email }}, a reset link is on its way. It works for 30 minutes, so check your spam folder too.</p>
              <button type="button" class="btn-ghost submit" (click)="switch('signin')">Back to sign in</button>
            } @else {
              <form class="field" (ngSubmit)="sendReset()" novalidate>
                <label for="email">Email</label>
                <input #emailInput id="email" name="email" type="email" autocomplete="email" [(ngModel)]="email" />
                <button type="submit" class="btn-red submit" [disabled]="busy()">{{ busy() ? 'Please wait…' : 'Send reset link' }}</button>
                <p class="msg err" aria-live="polite">{{ error() }}</p>
              </form>
              <button type="button" class="link" (click)="switch('signin')">Back to sign in</button>
            }
          } @else {
          <h2 id="authTitle">{{ mode === 'signup' ? 'Create your account' : 'Welcome back' }}</h2>
          <p class="sub">{{ mode === 'signup' ? 'Join copycat.in in a few seconds.' : 'Sign in to your copycat.in account.' }}</p>
          <div class="tabs">
            <button type="button" [class.on]="mode === 'signin'" (click)="switch('signin')">Sign in</button>
            <button type="button" [class.on]="mode === 'signup'" (click)="switch('signup')">Sign up</button>
          </div>
          <form class="field" (ngSubmit)="submit(mode)" novalidate>
            @if (mode === 'signup') {
              <label for="name">Name</label>
              <input #first id="name" name="name" autocomplete="name" [(ngModel)]="name" />
            }
            <label for="email">Email</label>
            <input #emailInput id="email" name="email" type="email" autocomplete="email" [(ngModel)]="email" />
            <label for="password">Password</label>
            <input id="password" name="password" type="password" minlength="8"
              [autocomplete]="mode === 'signup' ? 'new-password' : 'current-password'" [(ngModel)]="password" />
            <button type="submit" class="btn-red submit" [disabled]="busy()">{{ label() }}</button>
            <p class="msg err" aria-live="polite">{{ error() }}</p>
          </form>
          @if (mode === 'signin') {
            <button type="button" class="link" (click)="switch('forgot')">Forgot password?</button>
          }
          }
        </div>
      </div>
    }
  `,
  styles: `
    .modal{position:fixed;inset:0;background:rgba(17,17,17,.45);display:flex;align-items:center;justify-content:center;padding:16px;z-index:50}
    .box{background:#fff;width:100%;max-width:400px;border-radius:18px;padding:28px 24px;box-shadow:0 24px 60px rgba(0,0,0,.2);position:relative}
    h2{margin:0 0 6px;font-size:26px;letter-spacing:-.04em;font-weight:900}
    .tabs{display:flex;background:#f4f4f5;border-radius:10px;padding:4px;margin-bottom:20px}
    .tabs button{flex:1;border:0;background:none;border-radius:8px;padding:8px;font-weight:600;color:var(--faint)}
    .tabs button.on{background:#fff;color:var(--fg);box-shadow:0 1px 3px rgba(0,0,0,.1)}
    .submit{width:100%;padding:12px;margin-top:4px}
    .link{border:0;background:none;padding:0;margin-top:4px;color:var(--faint);font-weight:600;font-size:14px;text-decoration:underline}
    .close{position:absolute;top:12px;right:14px;border:0;background:none;font-size:22px;color:var(--faint)}
  `,
})
export class AuthModal {
  protected dialog = inject(AuthDialogService);
  private auth = inject(AuthService);
  private router = inject(Router);

  protected name = '';
  protected email = '';
  protected password = '';
  protected busy = signal(false);
  protected error = signal('');
  protected sent = signal(false);
  protected label = computed(() =>
    this.busy() ? 'Please wait…' : this.dialog.mode() === 'signup' ? 'Sign up' : 'Sign in',
  );

  private emailInput = viewChild<ElementRef<HTMLInputElement>>('emailInput');
  private first = viewChild<ElementRef<HTMLInputElement>>('first');

  constructor() {
    effect(() => {
      const el = this.first() ?? this.emailInput();
      if (this.dialog.mode() && el) queueMicrotask(() => el.nativeElement.focus());
    });
  }

  switch(mode: AuthMode): void {
    this.error.set('');
    this.sent.set(false);
    this.dialog.mode.set(mode);
  }

  async sendReset(): Promise<void> {
    this.error.set('');
    this.busy.set(true);
    try {
      await this.auth.forgotPassword(this.email.trim());
      this.sent.set(true);
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }

  async submit(mode: AuthMode): Promise<void> {
    this.error.set('');
    this.busy.set(true);
    try {
      if (mode === 'signup') await this.auth.signUp(this.name.trim(), this.email.trim(), this.password);
      else await this.auth.signIn(this.email.trim(), this.password);
      const next = this.dialog.returnUrl;
      this.name = this.email = this.password = '';
      this.dialog.close();
      if (next) this.router.navigateByUrl(next);
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }
}
