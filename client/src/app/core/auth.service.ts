import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE, TOKEN_KEY } from './config';
import { Session, User } from './models';

/** The second sign-in step for admins: a code was emailed to them. */
export interface CodeStep { needsCode: true; challenge: string; email: string; resent: boolean; minutes: number }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private readonly _user = signal<User | null>(null);
  private loaded: Promise<User | null> | null = null;

  readonly user = this._user.asReadonly();
  readonly isSignedIn = computed(() => this._user() !== null);
  readonly isAdmin = computed(() => this._user()?.role === 'admin');

  token(): string | null {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  }

  /** Loads the signed-in user once; later calls reuse the result. */
  load(): Promise<User | null> {
    if (!this.loaded) this.loaded = this.fetchMe();
    return this.loaded;
  }

  private async fetchMe(): Promise<User | null> {
    if (!this.token()) return null;
    try {
      const { user } = await firstValueFrom(this.http.get<{ user: User }>(`${API_BASE}/api/auth/me`));
      this._user.set(user);
      return user;
    } catch {
      this.clear();
      return null;
    }
  }

  /** Signs in, or returns the code step when the account (an admin) needs the emailed code too. */
  async signIn(email: string, password: string): Promise<User | CodeStep> {
    const res = await firstValueFrom(this.http.post<Session | CodeStep>(`${API_BASE}/api/auth/signin`, { email, password }));
    return 'needsCode' in res ? res : this.store(res);
  }

  /** Finishes an admin sign-in with the code from the email. */
  async confirmCode(challenge: string, code: string): Promise<User> {
    return this.store(await firstValueFrom(this.http.post<Session>(`${API_BASE}/api/auth/signin/code`, { challenge, code })));
  }

  /** Starts a sign-up. Nothing is signed in until the emailed link is used. */
  async signUp(name: string, email: string, password: string, newGuideEmails = false): Promise<void> {
    await firstValueFrom(this.http.post(`${API_BASE}/api/auth/signup`, { name, email, password, newGuideEmails }));
  }

  /** Turns the email about each new guide on or off. */
  async setNewGuideEmails(on: boolean): Promise<User> {
    const { user } = await firstValueFrom(this.http.put<{ user: User }>(`${API_BASE}/api/me/email-prefs`, { newGuides: on }));
    this.setUser(user);
    return user;
  }

  /** Changing the password signs out other devices, so the fresh session is kept here. */
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    this.store(await firstValueFrom(this.http.post<Session>(`${API_BASE}/api/auth/password`, { currentPassword, newPassword })));
  }

  async forgotPassword(email: string): Promise<void> {
    await firstValueFrom(this.http.post(`${API_BASE}/api/auth/forgot`, { email }));
  }

  /** True while an emailed reset link can still be used. */
  async checkResetToken(token: string): Promise<boolean> {
    try {
      await firstValueFrom(this.http.post(`${API_BASE}/api/auth/reset/check`, { token }));
      return true;
    } catch {
      return false;
    }
  }

  async resetPassword(token: string, password: string): Promise<User> {
    return this.store(await firstValueFrom(this.http.post<Session>(`${API_BASE}/api/auth/reset`, { token, password })));
  }

  /** Confirms the email with the emailed link and signs in. */
  async verifyEmail(token: string): Promise<User> {
    return this.store(await firstValueFrom(this.http.post<Session>(`${API_BASE}/api/auth/verify`, { token })));
  }

  /** Sends a fresh confirmation link to the signed-in member. True when the email was already confirmed. */
  async resendVerification(): Promise<boolean> {
    const res = await firstValueFrom(this.http.post<{ alreadyVerified?: boolean }>(`${API_BASE}/api/auth/verify/resend`, {}));
    if (res.alreadyVerified) await this.refresh();
    return !!res.alreadyVerified;
  }

  /** Reloads the signed-in user, for example after a payment. */
  async refresh(): Promise<User | null> {
    this.loaded = this.fetchMe();
    return this.loaded;
  }

  /** Uses a user object the API just returned. */
  setUser(user: User): void {
    this._user.set(user);
    this.loaded = Promise.resolve(user);
  }

  /** Ends the sign-in on the server too, so a copied token stops working, then clears this browser. */
  signOut(): void {
    if (this.token()) this.http.post(`${API_BASE}/api/auth/signout`, {}).subscribe({ error: () => {} });
    this.clear();
  }

  private store(session: Session): User {
    localStorage.setItem(TOKEN_KEY, session.token);
    this._user.set(session.user);
    this.loaded = Promise.resolve(session.user);
    return session.user;
  }

  private clear(): void {
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
    this._user.set(null);
    this.loaded = Promise.resolve(null);
  }
}
