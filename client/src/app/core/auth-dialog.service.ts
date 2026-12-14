import { Injectable, signal } from '@angular/core';

export type AuthMode = 'signin' | 'signup' | 'forgot';

@Injectable({ providedIn: 'root' })
export class AuthDialogService {
  readonly mode = signal<AuthMode | null>(null);
  /** Where to go after a successful sign in, if anywhere. */
  returnUrl: string | null = null;

  open(mode: AuthMode, returnUrl: string | null = null): void {
    this.returnUrl = returnUrl;
    this.mode.set(mode);
  }

  close(): void {
    this.mode.set(null);
  }
}
