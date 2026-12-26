import { Component, ElementRef, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { AuthDialogService } from '../core/auth-dialog.service';
import { Icon } from './icon';
import { Logo } from './logo';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from '../core/config';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, Icon, Logo],
  host: { '(document:click)': 'outside($event)', '(document:keydown.escape)': 'closeAll()' },
  template: `
    <header class="hdr">
      <div class="container bar">
        <div class="left">
          <app-logo />
          <nav class="nav" [class.guest]="!auth.user()" aria-label="Main">
            <a routerLink="/guides" routerLinkActive="on">Guides</a>
            @if (auth.user()) { <a routerLink="/saved" routerLinkActive="on">Saved</a> } @else { <a routerLink="/" fragment="faq">Questions</a> }
          </nav>
        </div>

        <div class="right">
          @if (auth.user(); as user) {
            @if (auth.isAdmin()) {
              <a routerLink="/admin" class="btn btn-secondary btn-sm hide-sm"><app-icon name="grid" [size]="16" />Dashboard</a>
            }
            <div class="menu-wrap">
              <button type="button" class="avatar-btn" [attr.aria-expanded]="menu()" aria-haspopup="menu" (click)="menu.set(!menu())">
                <span class="avatar">{{ initials(user.name) }}</span>
                <span class="hide-sm nm">{{ firstName(user.name) }}</span>
              </button>
              @if (menu()) {
                <div class="dropdown" role="menu">
                  <div class="who"><strong>{{ user.name }}</strong><span>{{ user.email }}</span></div>
                  <a role="menuitem" routerLink="/guides" class="only-xs" (click)="closeAll()"><app-icon name="grid" [size]="16" />Guides</a>
                  <a role="menuitem" routerLink="/account" (click)="closeAll()"><app-icon name="user" [size]="16" />Account</a>
                  <a role="menuitem" routerLink="/saved" (click)="closeAll()"><app-icon name="bookmark" [size]="16" />Saved guides</a>
                  @if (auth.isAdmin()) {
                    <a role="menuitem" routerLink="/admin" (click)="closeAll()"><app-icon name="grid" [size]="16" />Admin dashboard</a>
                  }
                  <hr />
                  <button type="button" role="menuitem" (click)="signOut()"><app-icon name="logout" [size]="16" />Log out</button>
                </div>
              }
            </div>
          } @else {
            <button type="button" class="btn btn-plain btn-sm" (click)="dialog.open('signin')">Sign in</button>
            <a [href]="instagram" target="_blank" rel="noopener noreferrer" class="btn btn-dark btn-sm"><span class="long">Follow {{ handle }}</span><span class="short">Follow</span></a>
          }
        </div>
      </div>
    </header>
  `,
  styles: `
    .hdr{position:sticky;top:0;z-index:40;background:rgba(255,255,255,.86);backdrop-filter:saturate(180%) blur(12px);border-bottom:1px solid var(--line)}
    .bar{height:64px;display:flex;align-items:center;justify-content:space-between;gap:12px}
    .left,.right{display:flex;align-items:center;gap:8px}
    .left{gap:28px}
    .nav{display:flex;gap:4px}
    .nav a{padding:8px 12px;border-radius:8px;font-size:14px;font-weight:600;color:var(--text-2)}
    .nav a:hover{background:var(--hover);color:var(--fg)}
    .nav a.on{color:var(--fg);background:var(--hover)}
    .menu-wrap{position:relative}
    .avatar-btn{display:flex;align-items:center;gap:8px;border:1px solid var(--line);background:#fff;border-radius:999px;padding:3px 12px 3px 3px;height:38px}
    .avatar-btn:hover{background:var(--soft)}
    .avatar{width:30px;height:30px;border-radius:50%;background:var(--fg);color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center}
    .nm{font-size:14px;font-weight:600}
    .dropdown{position:absolute;right:0;top:calc(100% + 8px);width:240px;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:var(--sh-lg);padding:6px;animation:pop .15s ease}
    .dropdown a,.dropdown button{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;border-radius:8px;border:0;background:none;font-size:14px;font-weight:500;color:var(--fg);text-align:left}
    .dropdown a:hover,.dropdown button:hover{background:var(--hover)}
    .who{padding:8px 10px 10px;display:flex;flex-direction:column;border-bottom:1px solid var(--line);margin-bottom:6px}
    .who strong{font-size:14px}
    .who span{font-size:13px;color:var(--text-3);overflow:hidden;text-overflow:ellipsis}
    hr{border:0;border-top:1px solid var(--line);margin:6px 0}
    .short,.only-xs{display:none!important}
    .left{min-width:0}
    @media (max-width:640px){
      .bar{height:56px;gap:8px}
      .hide-sm{display:none!important}
      .left{gap:10px}
      .right{gap:4px;flex-shrink:0}
      .nav{gap:2px}
      .nav a{padding:6px 8px;font-size:13px}
      .right .btn-sm{height:32px;padding:0 10px}
      .long{display:none}
      .short{display:inline!important}
      .avatar-btn{padding:3px;height:36px}
    }
    @media (max-width:440px){.nav.guest{display:none}}
    @media (max-width:380px){.nav{display:none}.only-xs{display:flex!important}}
  `,
})
export class Header {
  protected auth = inject(AuthService);
  protected dialog = inject(AuthDialogService);
  private router = inject(Router);
  private host = inject(ElementRef<HTMLElement>);
  protected menu = signal(false);
  protected instagram = INSTAGRAM_URL;
  protected handle = INSTAGRAM_HANDLE;

  constructor() {
    this.router.events.subscribe((e) => e instanceof NavigationEnd && this.menu.set(false));
  }

  firstName(name: string): string {
    return name.split(' ')[0];
  }

  initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  }

  outside(e: Event): void {
    if (this.menu() && !this.host.nativeElement.querySelector('.menu-wrap')?.contains(e.target as Node)) this.menu.set(false);
  }

  closeAll(): void {
    this.menu.set(false);
  }

  signOut(): void {
    this.menu.set(false);
    this.auth.signOut();
    this.router.navigateByUrl('/');
  }
}
