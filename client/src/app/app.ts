import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { Header } from './shared/header';
import { Footer } from './shared/footer';
import { AuthModal } from './shared/auth-modal';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer, AuthModal],
  template: `
    @if (!inAdmin()) { <app-header /> }
    <main><router-outlet /></main>
    @if (!inAdmin()) { <app-footer /> }
    <app-auth-modal />
  `,
})
export class App {
  private router = inject(Router);
  /** The admin area has its own layout, so the member header and footer step aside there. */
  protected inAdmin = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => (e as NavigationEnd).urlAfterRedirects.startsWith('/admin')),
    ),
    { initialValue: typeof location !== 'undefined' && location.pathname.startsWith('/admin') },
  );
}
