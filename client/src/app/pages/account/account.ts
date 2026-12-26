import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon';
import { VerifyNotice } from '../../shared/verify-notice';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/api-error';

@Component({
  selector: 'app-account',
  imports: [FormsModule, DatePipe, RouterLink, Icon, VerifyNotice],
  template: `
    <div class="container-sm page">
      @if (auth.user(); as user) {
        <div class="page-head">
          <div class="who">
            <span class="avatar">{{ initials(user.name) }}</span>
            <div>
              <h1 class="page-title">{{ user.name }}</h1>
              <p class="sub">{{ user.email }}</p>
            </div>
          </div>
          <button type="button" class="btn btn-secondary" (click)="signOut()"><app-icon name="logout" [size]="16" />Log out</button>
        </div>

        <app-verify-notice />

        <section class="card">
          <div class="card-head"><h2>Your access</h2>
            @if (user.role === 'admin') { <span class="badge badge-info">Admin</span> }
            @else { <span class="badge badge-ok">Free</span> }
          </div>
          <p class="muted">
            @if (user.role === 'admin') { You're an admin, so you can manage the guides and the site. }
            @else { Every guide on copycat is free to read. Save the ones you want to come back to. }
          </p>
          @if (user.role === 'admin') { <a routerLink="/admin" class="btn btn-secondary btn-sm mt"><app-icon name="grid" [size]="16" />Open admin dashboard</a> }
          @else { <a routerLink="/saved" class="btn btn-secondary btn-sm mt"><app-icon name="bookmark" [size]="16" />Saved guides</a> }
        </section>

        <section class="card">
          <div class="card-head"><h2>Profile</h2></div>
          <dl>
            <dt>Name</dt><dd>{{ user.name }}</dd>
            <dt>Email</dt><dd>{{ user.email }}</dd>
            @if (user.createdAt) { <dt>Joined</dt><dd>{{ user.createdAt | date: 'd MMMM y' }}</dd> }
          </dl>
        </section>

        <section class="card">
          <div class="card-head"><h2>Emails</h2></div>
          <label class="optin">
            <input type="checkbox" [checked]="!!user.newGuideEmails" [disabled]="prefBusy() || !user.emailVerified" (change)="setNewGuideEmails($any($event.target).checked)" />
            <span>
              <strong>New guides</strong>
              <span class="muted block">An email when a new guide goes live, and other updates from copycat.video. Every email has an unsubscribe link.</span>
              @if (!user.emailVerified) { <span class="muted block">Confirm your email first to turn this on.</span> }
            </span>
          </label>
          @if (prefMessage()) { <div class="alert mt" [class.alert-ok]="prefOk()" [class.alert-error]="!prefOk()" role="status">{{ prefMessage() }}</div> }
        </section>

        <section class="card">
          <div class="card-head"><h2>Change password</h2></div>
          <form (ngSubmit)="changePassword()" novalidate class="pwform">
            <div class="field">
              <label for="current">Current password</label>
              <input id="current" name="current" type="password" autocomplete="current-password" [(ngModel)]="current" />
            </div>
            <div class="field">
              <label for="next">New password</label>
              <input id="next" name="next" type="password" autocomplete="new-password" minlength="8" [(ngModel)]="next" />
              <span class="hint">At least 8 characters.</span>
            </div>
            @if (message()) { <div class="alert mb" [class.alert-ok]="ok()" [class.alert-error]="!ok()" role="status">{{ message() }}</div> }
            <button type="submit" class="btn btn-primary" [disabled]="busy() || !current || !next">{{ busy() ? 'Saving…' : 'Update password' }}</button>
          </form>
        </section>
      }
    </div>
  `,
  styles: `
    .who{display:flex;align-items:center;gap:16px}
    .avatar{width:56px;height:56px;border-radius:50%;background:var(--fg);color:#fff;font-weight:700;font-size:18px;display:flex;align-items:center;justify-content:center;flex:none}
    .card+.card{margin-top:16px}
    .mt{margin-top:14px}
    .mb{margin-bottom:14px}
    dl{display:grid;grid-template-columns:110px 1fr;gap:12px 16px;margin:0;font-size:14px}
    dt{color:var(--text-3)}
    dd{margin:0;font-weight:500;word-break:break-word}
    .pwform{max-width:420px}
    .optin{display:flex;gap:12px;align-items:flex-start;font-size:14px;cursor:pointer;line-height:1.5}
    .optin input{width:18px;height:18px;margin:2px 0 0;flex:none;accent-color:var(--brand)}
    .block{display:block}
  `,
})
export class Account {
  protected auth = inject(AuthService);
  private router = inject(Router);
  protected current = '';
  protected next = '';
  protected busy = signal(false);
  protected ok = signal(false);
  protected message = signal('');
  protected prefBusy = signal(false);
  protected prefOk = signal(false);
  protected prefMessage = signal('');

  async setNewGuideEmails(on: boolean): Promise<void> {
    this.prefMessage.set('');
    this.prefBusy.set(true);
    try {
      await this.auth.setNewGuideEmails(on);
      this.prefOk.set(true);
      this.prefMessage.set(on ? "You'll get an email when a new guide goes live." : 'New-guide emails are off.');
    } catch (err) {
      this.prefOk.set(false);
      this.prefMessage.set(errorMessage(err));
    } finally {
      this.prefBusy.set(false);
    }
  }

  async changePassword(): Promise<void> {
    this.message.set('');
    this.busy.set(true);
    try {
      await this.auth.changePassword(this.current, this.next);
      this.current = this.next = '';
      this.ok.set(true);
      this.message.set('Password changed.');
    } catch (err) {
      this.ok.set(false);
      this.message.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }

  initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  }

  signOut(): void {
    this.auth.signOut();
    this.router.navigateByUrl('/');
  }
}
