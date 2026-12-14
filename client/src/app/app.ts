import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './shared/header';
import { Footer } from './shared/footer';
import { AuthModal } from './shared/auth-modal';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer, AuthModal],
  template: `
    <app-header />
    <router-outlet />
    <app-footer />
    <app-auth-modal />
  `,
})
export class App {}
