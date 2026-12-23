import { Component, inject, signal } from '@angular/core';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/api-error';
import { Icon } from './icon';

/** Asks a member who hasn't confirmed their email yet to open the link, with a way to send a new one. */
@Component({
  selector: 'app-verify-notice',
  imports: [Icon],
  template: `
    @if (auth.user()?.emailVerified === false) {
      <div class="alert alert-warn notice" role="status">
        <app-icon name="mail" [size]="18" />
        <div class="body">
          @if (sent()) {
            <strong>New link sent.</strong> Check {{ auth.user()?.email }} and open the newest email.
          } @else {
            <strong>Confirm your email.</strong> We sent a link to {{ auth.user()?.email }}. You need to confirm it before you can buy a membership.
          }
          @if (error()) { <span class="err">{{ error() }}</span> }
        </div>
        @if (!sent()) {
          <button type="button" class="btn btn-secondary btn-sm" [disabled]="busy()" (click)="resend()">{{ busy() ? 'Sending…' : 'Send a new link' }}</button>
        }
      </div>
    }
  `,
  styles: `
    :host{display:block}
    .notice{align-items:center;flex-wrap:wrap;margin-bottom:16px}
    .body{flex:1 1 220px;min-width:0;line-height:1.5}
    .err{display:block;color:var(--bad);margin-top:4px}
  `,
})
export class VerifyNotice {
  protected auth = inject(AuthService);
  protected busy = signal(false);
  protected sent = signal(false);
  protected error = signal('');

  async resend(): Promise<void> {
    this.error.set('');
    this.busy.set(true);
    try {
      const already = await this.auth.resendVerification();
      if (!already) this.sent.set(true);
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }
}
