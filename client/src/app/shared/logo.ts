import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-logo',
  imports: [RouterLink],
  template: `
    <a [routerLink]="link()" class="logo" [class.inv]="invert()" aria-label="copycat.video home">
      <span class="mark"><span class="play"></span></span>
      <span>copycat<span class="dot">.video</span></span>
    </a>
  `,
  styles: `
    .logo{display:inline-flex;align-items:center;gap:8px;font-weight:800;font-size:18px;letter-spacing:-.03em;color:var(--fg)}
    .logo.inv{color:#fff}
    .mark{width:26px;height:26px;border-radius:7px;background:var(--brand);display:inline-flex;align-items:center;justify-content:center;box-shadow:inset 0 -2px 0 rgba(0,0,0,.15)}
    .play{width:0;height:0;border-left:9px solid #fff;border-top:6px solid transparent;border-bottom:6px solid transparent;margin-left:3px}
    .dot{color:var(--brand-tx)}
    @media (max-width:640px){.logo{font-size:16px;gap:6px}.mark{width:24px;height:24px;border-radius:6px}.play{border-left-width:8px;border-top-width:5px;border-bottom-width:5px}}
    @media (max-width:340px){.logo{font-size:15px}}
  `,
})
export class Logo {
  readonly link = input('/');
  readonly invert = input(false);
}
