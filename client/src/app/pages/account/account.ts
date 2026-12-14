import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/api-error';

@Component({
  selector: 'app-account',
  imports: [FormsModule, DatePipe],
  template: `
    <main class="wrap" style="padding:32px 16px 64px">
      @if (auth.user(); as user) {
        <h1 class="page-title">Your account</h1>
        <p class="sub">Signed in as {{ user.email }}</p>

        <section class="card">
          <dl>
            <dt>Name</dt><dd>{{ user.name }}</dd>
            <dt>Email</dt><dd>{{ user.email }}</dd>
            <dt>Access</dt>
            <dd>
              @if (user.role === 'admin') { Admin, full access }
              @else if (user.access.active) { Member until {{ user.access.endsAt | date: 'd MMM y' }} }
              @else { Free guides only }
            </dd>
          </dl>
        </section>

        <section class="card" style="margin-top:16px">
          <h2>Change password</h2>
          <form class="field" (ngSubmit)="changePassword()" novalidate>
            <label for="current">Current password</label>
            <input id="current" name="current" type="password" autocomplete="current-password" [(ngModel)]="current" />
            <label for="next">New password</label>
            <input id="next" name="next" type="password" autocomplete="new-password" minlength="8" [(ngModel)]="next" />
            <button type="submit" class="btn-red" [disabled]="busy()">{{ busy() ? 'Saving…' : 'Change password' }}</button>
            <p class="msg" [class.err]="!ok()" [class.ok]="ok()" aria-live="polite">{{ message() }}</p>
          </form>
        </section>

        <button type="button" class="btn-ghost" style="margin-top:16px" (click)="signOut()">Log out</button>
      }
    </main>
  `,
  styles: `
    dl{display:grid;grid-template-columns:90px 1fr;gap:10px 16px;margin:0}
    dt{color:var(--faint);font-size:14px}
    dd{margin:0;font-weight:600}
    h2{margin:0 0 16px;font-size:18px;letter-spacing:-.02em}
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

  signOut(): void {
    this.auth.signOut();
    this.router.navigateByUrl('/');
  }
}
