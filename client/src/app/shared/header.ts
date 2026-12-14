import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { AuthDialogService } from '../core/auth-dialog.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="hdr">
      <div class="wrap-wide bar">
        <a routerLink="/" class="logo">
          <span class="mark"><span class="play"></span></span>
          copycat<span class="dot">.in</span>
        </a>
        <nav class="nav">
          <a routerLink="/guides" routerLinkActive="on" class="lnk">Guides</a>
          @if (auth.user(); as user) {
            @if (auth.isAdmin()) {
              <a routerLink="/admin" class="btn-ghost">Admin</a>
            }
            <a routerLink="/saved" class="btn-ghost">Saved</a>
            <a routerLink="/account" class="hi">Hi, {{ firstName(user.name) }}</a>
            <button type="button" class="btn-ghost" (click)="signOut()">Log out</button>
          } @else {
            <button type="button" class="btn-ghost" (click)="dialog.open('signin')">Sign in</button>
            <button type="button" class="btn-red" (click)="dialog.open('signup')">Sign up</button>
          }
        </nav>
      </div>
    </header>
  `,
  styles: `
    .hdr{border-bottom:1px solid var(--line);background:#fff}
    .bar{height:58px;display:flex;align-items:center;justify-content:space-between}
    .logo{display:flex;align-items:center;gap:6px;font-weight:800;font-size:17px;letter-spacing:-.03em}
    .mark{width:22px;height:22px;border-radius:5px;background:var(--red);display:inline-flex;align-items:center;justify-content:center}
    .play{width:0;height:0;border-left:8px solid #fff;border-top:5px solid transparent;border-bottom:5px solid transparent;margin-left:2px}
    .dot{color:var(--red)}
    .nav{display:flex;align-items:center;gap:10px;font-size:14px}
    .hi{font-weight:600}
    .lnk{font-weight:600;color:var(--muted)}
    .lnk.on{color:var(--red)}
    @media (max-width:420px){.lnk{display:none}}
  `,
})
export class Header {
  protected auth = inject(AuthService);
  protected dialog = inject(AuthDialogService);
  private router = inject(Router);

  firstName(name: string): string {
    return name.split(' ')[0];
  }

  signOut(): void {
    this.auth.signOut();
    this.router.navigateByUrl('/');
  }
}
