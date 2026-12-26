import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService, CodeStep } from '../core/auth.service';
import { AuthDialogService, AuthMode } from '../core/auth-dialog.service';
import { errorMessage } from '../core/api-error';
import { Icon } from './icon';

@Component({
  selector: 'app-auth-modal',
  imports: [FormsModule, Icon],
  host: { '(document:keydown.escape)': 'dialog.close()' },
  template: `
    @if (dialog.mode(); as mode) {
      <div class="overlay" (click)="dialog.close()">
        <div class="dialog box" role="dialog" aria-modal="true" aria-labelledby="authTitle" (click)="$event.stopPropagation()">
          <button type="button" class="btn btn-plain btn-icon btn-sm close" aria-label="Close" (click)="dialog.close()"><app-icon name="x" /></button>
          <div class="head">
            <span class="mark"><span class="play"></span></span>
            @if (mode === 'forgot') {
              <h2 id="authTitle">Reset your password</h2>
              <p>Enter your email and we'll send you a link to set a new password.</p>
            } @else if (mode === 'signup' && joined()) {
              <h2 id="authTitle">Check your email</h2>
              <p>One more step to finish signing up.</p>
            } @else if (mode === 'signin' && codeStep()) {
              <h2 id="authTitle">Enter your sign-in code</h2>
              <p>One more step for admin accounts.</p>
            } @else {
              <h2 id="authTitle">{{ mode === 'signup' ? 'Create your account' : 'Welcome back' }}</h2>
              <p>{{ mode === 'signup' ? 'It takes less than a minute.' : 'Sign in to keep learning.' }}</p>
            }
          </div>

          @if (mode === 'forgot') {
            @if (sent()) {
              <div class="alert alert-ok"><app-icon name="mail" />If an account uses {{ email }}, a reset link is on its way. It works for 30 minutes, so check your spam folder too.</div>
              <button type="button" class="btn btn-secondary btn-block mt" (click)="switch('signin')">Back to sign in</button>
            } @else {
              <form (ngSubmit)="sendReset()" novalidate>
                <div class="field">
                  <label for="email">Email</label>
                  <input #emailInput id="email" name="email" type="email" autocomplete="email" placeholder="you@example.com" [(ngModel)]="email" />
                </div>
                @if (error()) { <div class="alert alert-error mb" role="alert">{{ error() }}</div> }
                <button type="submit" class="btn btn-primary btn-block btn-lg" [disabled]="busy()">{{ busy() ? 'Sending…' : 'Send reset link' }}</button>
              </form>
              <p class="foot"><button type="button" class="link" (click)="switch('signin')">Back to sign in</button></p>
            }
          } @else if (mode === 'signup' && joined()) {
            <div class="alert alert-ok"><app-icon name="mail" />We've sent a confirmation link to {{ joined() }}. Open it to finish creating your account. It works for 48 hours, so check your spam folder too.</div>
            <p class="small-note">Already have an account with this email? We've sent sign-in help there instead.</p>
            <button type="button" class="btn btn-secondary btn-block mt" (click)="switch('signin')">Back to sign in</button>
          } @else if (mode === 'signup' && askUpdates()) {
            <div class="ask" role="alertdialog" aria-labelledby="askTitle" aria-describedby="askText">
              <h3 id="askTitle">Do you want to receive updates?</h3>
              <p id="askText">We'll email you when a new guide goes live, plus other updates from copycat.video. You can unsubscribe any time.</p>
              @if (error()) { <div class="alert alert-error mb" role="alert"><app-icon name="alert" [size]="16" />{{ error() }}</div> }
              <button #askYes type="button" class="btn btn-primary btn-block btn-lg" [disabled]="busy()" (click)="answerUpdates(true)">{{ busy() ? 'Please wait…' : 'Yes, email me' }}</button>
              <button type="button" class="btn btn-secondary btn-block mt" [disabled]="busy()" (click)="answerUpdates(false)">No thanks</button>
            </div>
            <p class="foot"><button type="button" class="link" [disabled]="busy()" (click)="askUpdates.set(false)">Back</button></p>
          } @else if (mode === 'signin' && codeStep(); as step) {
            <div class="alert alert-ok mb"><app-icon name="mail" />{{ step.resent ? 'We sent' : 'We recently sent' }} a 6-digit code to {{ step.email }}. It works for {{ step.minutes }} minutes, so check your spam folder too.</div>
            <form (ngSubmit)="sendCode(step)" novalidate>
              <div class="field">
                <label for="code">Sign-in code</label>
                <input #codeInput id="code" name="code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123456" [(ngModel)]="code" />
              </div>
              @if (error()) { <div class="alert alert-error mb" role="alert"><app-icon name="alert" [size]="16" />{{ error() }}</div> }
              <button type="submit" class="btn btn-primary btn-block btn-lg" [disabled]="busy()">{{ busy() ? 'Please wait…' : 'Sign in' }}</button>
            </form>
            <p class="foot">No email? <button type="button" class="link" [disabled]="busy()" (click)="submit('signin')">Send a new code</button> · <button type="button" class="link" (click)="switch('signin')">Back</button></p>
          } @else {
            <div class="seg wide" role="tablist">
              <button type="button" role="tab" [class.on]="mode === 'signin'" [attr.aria-selected]="mode === 'signin'" (click)="switch('signin')">Sign in</button>
              <button type="button" role="tab" [class.on]="mode === 'signup'" [attr.aria-selected]="mode === 'signup'" (click)="switch('signup')">Create account</button>
            </div>
            <form (ngSubmit)="submit(mode)" novalidate>
              @if (mode === 'signup') {
                <div class="field">
                  <label for="name">Full name</label>
                  <input #first id="name" name="name" autocomplete="name" placeholder="Your name" [(ngModel)]="name" />
                </div>
              }
              <div class="field">
                <label for="email">Email</label>
                <input #emailInput id="email" name="email" type="email" autocomplete="email" placeholder="you@example.com" [(ngModel)]="email" />
              </div>
              <div class="field">
                <div class="lbl-row">
                  <label class="label" for="password">Password</label>
                  @if (mode === 'signin') { <button type="button" class="link small" (click)="switch('forgot')">Forgot password?</button> }
                </div>
                <div class="pw">
                  <input id="password" name="password" [type]="show() ? 'text' : 'password'" minlength="8"
                    [autocomplete]="mode === 'signup' ? 'new-password' : 'current-password'" [(ngModel)]="password" />
                  <button type="button" class="btn btn-plain btn-sm eye" [attr.aria-label]="show() ? 'Hide password' : 'Show password'" (click)="show.set(!show())"><app-icon name="eye" [size]="16" /></button>
                </div>
                @if (mode === 'signup') { <span class="hint">At least 8 characters.</span> }
              </div>
              @if (mode === 'signup') {
                <label class="optin">
                  <input type="checkbox" name="newGuideEmails" [(ngModel)]="newGuideEmails" />
                  <span>Email me new guides and other updates from copycat.video. You can unsubscribe any time.</span>
                </label>
              }
              @if (error()) { <div class="alert alert-error mb" role="alert"><app-icon name="alert" [size]="16" />{{ error() }}</div> }
              <button type="submit" class="btn btn-primary btn-block btn-lg" [disabled]="busy()">{{ label() }}</button>
            </form>
            <p class="foot">
              @if (mode === 'signin') { New to copycat.video? <button type="button" class="link" (click)="switch('signup')">Create an account</button> }
              @else { Already have an account? <button type="button" class="link" (click)="switch('signin')">Sign in</button> }
            </p>
          }
        </div>
      </div>
    }
  `,
  styles: `
    .box{padding:32px 28px 24px}
    @media (max-width:400px){.box{padding:28px 20px 20px}}
    .close{position:absolute;top:12px;right:12px}
    .head{text-align:center;margin-bottom:22px}
    .mark{width:44px;height:44px;border-radius:12px;background:var(--brand);display:inline-flex;align-items:center;justify-content:center;margin-bottom:14px;box-shadow:var(--sh-md)}
    .play{width:0;height:0;border-left:14px solid #fff;border-top:9px solid transparent;border-bottom:9px solid transparent;margin-left:4px}
    h2{font-size:22px;font-weight:700;margin-bottom:6px}
    .head p{color:var(--text-3);font-size:14px}
    .seg.wide{display:flex;margin-bottom:20px}
    .seg.wide button{flex:1}
    .lbl-row{display:flex;justify-content:space-between;align-items:center}
    .pw{position:relative}
    .pw input{padding-right:46px}
    .eye{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:36px;padding:0}
    .mb{margin-bottom:14px}
    .mt{margin-top:14px}
    .foot{text-align:center;font-size:14px;color:var(--text-3);margin-top:18px}
    .alert{line-height:1.45}
    .code{font-size:22px;letter-spacing:.3em;text-align:center;font-weight:700}
    .optin{display:flex;gap:10px;align-items:flex-start;font-size:14px;color:var(--text-2);margin:-4px 0 16px;cursor:pointer;line-height:1.45}
    .optin input{width:18px;height:18px;margin:1px 0 0;flex:none;accent-color:var(--brand)}
    .ask{text-align:center}
    .ask h3{font-size:18px;font-weight:700;margin:0 0 8px}
    .ask p{font-size:14px;color:var(--text-2);margin:0 0 20px;line-height:1.5}
    .small-note{font-size:13px;color:var(--text-3);text-align:center;margin-top:12px}
  `,
})
export class AuthModal {
  protected dialog = inject(AuthDialogService);
  private auth = inject(AuthService);
  private router = inject(Router);

  protected name = '';
  protected email = '';
  protected password = '';
  protected newGuideEmails = false;
  /** Shown once when someone signs up without ticking the updates box. */
  protected askUpdates = signal(false);
  protected busy = signal(false);
  protected error = signal('');
  protected sent = signal(false);
  /** The email a sign-up link was just sent to. */
  protected joined = signal('');
  /** Set when an admin still has to enter the emailed code. */
  protected codeStep = signal<CodeStep | null>(null);
  protected code = '';
  protected show = signal(false);
  protected label = computed(() =>
    this.busy() ? 'Please wait…' : this.dialog.mode() === 'signup' ? 'Create account' : 'Sign in',
  );

  private emailInput = viewChild<ElementRef<HTMLInputElement>>('emailInput');
  private first = viewChild<ElementRef<HTMLInputElement>>('first');
  private codeInput = viewChild<ElementRef<HTMLInputElement>>('codeInput');
  private askYes = viewChild<ElementRef<HTMLButtonElement>>('askYes');

  constructor() {
    effect(() => {
      const el = this.askYes() ?? this.codeInput() ?? this.first() ?? this.emailInput();
      if (this.dialog.mode() && el) queueMicrotask(() => el.nativeElement.focus());
    });
    // Start fresh each time the dialog is closed.
    effect(() => {
      if (!this.dialog.mode()) {
        this.joined.set(''); this.sent.set(false); this.error.set(''); this.codeStep.set(null); this.askUpdates.set(false);
        this.code = this.password = '';
      }
    });
  }

  switch(mode: AuthMode): void {
    this.error.set('');
    this.sent.set(false);
    this.joined.set('');
    this.codeStep.set(null);
    this.askUpdates.set(false);
    this.code = '';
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

  async sendCode(step: CodeStep): Promise<void> {
    this.error.set('');
    this.busy.set(true);
    try {
      await this.auth.confirmCode(step.challenge, this.code.trim());
      this.done();
    } catch (err) {
      // An expired or used-up code sends them back to the password step, with the reason shown there.
      if (err instanceof HttpErrorResponse && err.error?.code === 'code_expired') this.codeStep.set(null);
      this.error.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }

  private done(): void {
    const next = this.dialog.returnUrl;
    this.name = this.email = this.password = this.code = '';
    this.codeStep.set(null);
    this.dialog.close();
    if (next) this.router.navigateByUrl(next);
  }

  /** The answer to "Do you want to receive updates?", then the sign-up goes ahead either way. */
  async answerUpdates(yes: boolean): Promise<void> {
    this.newGuideEmails = yes;
    await this.submit('signup', true);
  }

  /** True when the sign-up form looks complete, so the updates question isn't shown before a form error. */
  private signupLooksValid(): boolean {
    return !!this.name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim()) && this.password.length >= 8;
  }

  async submit(mode: AuthMode, asked = false): Promise<void> {
    if (mode === 'signup' && !asked && !this.newGuideEmails && this.signupLooksValid()) {
      this.error.set('');
      this.askUpdates.set(true);
      return;
    }
    this.error.set('');
    this.busy.set(true);
    try {
      if (mode === 'signup') {
        await this.auth.signUp(this.name.trim(), this.email.trim(), this.password, this.newGuideEmails);
        this.joined.set(this.email.trim());
        this.name = this.password = '';
        this.newGuideEmails = false;
        this.askUpdates.set(false);
        return;
      }
      const res = await this.auth.signIn(this.email.trim(), this.password);
      if ('needsCode' in res) {
        this.code = '';
        this.codeStep.set(res);
        return;
      }
      this.done();
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }
}
