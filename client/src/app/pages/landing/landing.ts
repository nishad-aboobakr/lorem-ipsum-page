import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AuthDialogService } from '../../core/auth-dialog.service';
import { LibraryService } from '../../core/library.service';
import { LibraryGuide } from '../../core/models';
import { GuideCard } from '../../shared/guide-card';
import { PLACEHOLDER_GUIDES } from '../home/guides.data';

/** The main page: what copycat.in is, a peek at the newest guides, and the way in. */
@Component({
  selector: 'app-landing',
  imports: [RouterLink, GuideCard],
  template: `
    <section class="hero">
      <div class="wrap-wide hero-in">
        <div class="copy">
          <p class="eyebrow">AI-edited reels, explained</p>
          <h1>See exactly how<br />AI reels are <span class="red">made.</span></h1>
          <p class="lead">Every guide shows the finished reel, the exact prompts we used and each step to make it yourself. No guessing, no hidden tricks.</p>
          <div class="ctas">
            <a routerLink="/guides" class="btn-red big">Browse guides</a>
            @if (!auth.user()) {
              <button type="button" class="btn-ghost big" (click)="dialog.open('signup')">Create free account</button>
            }
          </div>
          <p class="note">Some guides are free for everyone. Members unlock all of them.</p>
        </div>
        <div class="stack" aria-hidden="true">
          @for (s of stack; track s.tag; let i = $index) {
            <div class="phone p{{ i }}" [style.background]="'linear-gradient(160deg,' + s.colors[0] + ',' + s.colors[1] + ')'">
              <span class="big-t">{{ s.title[0] }}<br />{{ s.title[1] }}</span>
            </div>
          }
        </div>
      </div>
    </section>

    <section class="wrap-wide block">
      <h2>How it works</h2>
      <ol class="steps">
        <li><span class="n">1</span><strong>Pick a reel</strong><p>Browse the library and open the look you want to copy.</p></li>
        <li><span class="n">2</span><strong>Copy the prompts</strong><p>Every prompt we used is there word for word, with a Copy button.</p></li>
        <li><span class="n">3</span><strong>Follow the steps</strong><p>Each step names the tool and the settings, in the order we did them.</p></li>
      </ol>
    </section>

    <section class="wrap-wide block">
      <div class="row-head">
        <h2>{{ latest().length ? 'Newest guides' : 'Guides on the way' }}</h2>
        <a routerLink="/guides" class="more">See all →</a>
      </div>
      <div class="grid">
        @if (latest().length) {
          @for (g of latest(); track g.id) { <app-guide-card [guide]="g" /> }
        } @else {
          @for (s of samples; track s.tag) {
            <div class="sample" [style.background]="'linear-gradient(160deg,' + s.colors[0] + ',' + s.colors[1] + ')'">
              <span class="tag">Coming soon</span>
              <span class="big-t">{{ s.title[0] }}<br />{{ s.title[1] }}</span>
            </div>
          }
        }
      </div>
    </section>

    <section class="wrap-wide block">
      <h2>What's inside every guide</h2>
      <div class="feats">
        <div><strong>The finished reel</strong><p>A thumbnail of the final video, and a before picture when there is one.</p></div>
        <div><strong>The exact prompts</strong><p>Nothing reworded or left out, ready to paste into the same tool.</p></div>
        <div><strong>Step-by-step edits</strong><p>Cuts, timings and settings, so you get the same result.</p></div>
        <div><strong>The tools we used</strong><p>Each guide lists the AI tools and editors behind it.</p></div>
      </div>
    </section>

    <section class="wrap-wide block">
      <h2>Questions</h2>
      <div class="faq">
        <details><summary>Do I need an account to look around?</summary><p>No. You can browse the library and open free guides without signing up.</p></details>
        <details><summary>What do members get?</summary><p>Every guide in the library, with all its prompts and steps, plus new guides as we add them.</p></details>
        <details><summary>How much does membership cost?</summary><p>We'll share the price when membership opens. Create a free account now and you can join from the same place.</p></details>
        <details><summary>Can I save guides for later?</summary><p>Yes. Once you're signed in, tap Save on any guide and find it under Saved.</p></details>
      </div>
    </section>

    <section class="wrap-wide">
      <div class="final">
        <h2>Make your next reel the easy way</h2>
        <p>Start with a guide, copy the prompts and follow along.</p>
        <a routerLink="/guides" class="btn-red big">Browse guides</a>
      </div>
    </section>
  `,
  styles: `
    .hero{background:linear-gradient(180deg,#fff,#fff5f5);border-bottom:1px solid var(--line)}
    .hero-in{display:grid;gap:32px;padding-top:48px;padding-bottom:56px;align-items:center}
    @media (min-width:860px){.hero-in{grid-template-columns:1.1fr .9fr;padding-top:72px;padding-bottom:80px}}
    .eyebrow{margin:0 0 12px;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--red)}
    h1{margin:0 0 16px;font-size:clamp(40px,7vw,64px);line-height:1;letter-spacing:-.05em;font-weight:900}
    .red{color:var(--red)}
    .lead{margin:0 0 24px;font-size:18px;color:var(--muted);max-width:520px}
    .ctas{display:flex;gap:10px;flex-wrap:wrap}
    .big{padding:13px 22px;font-size:16px;border-radius:12px}
    .note{margin:14px 0 0;font-size:14px;color:var(--faint)}
    .stack{position:relative;height:340px;max-width:380px;width:100%;margin:0 auto}
    .phone{position:absolute;width:46%;aspect-ratio:9/16;border-radius:18px;padding:14px;display:flex;align-items:flex-end;color:#fff;box-shadow:0 18px 40px rgba(0,0,0,.25);border:3px solid #111}
    .p0{left:0;top:30px;transform:rotate(-8deg)}
    .p1{left:27%;top:0;z-index:2}
    .p2{right:0;top:30px;transform:rotate(8deg)}
    .big-t{font-size:clamp(16px,2.6vw,22px);font-weight:900;line-height:1.02;letter-spacing:-.04em;text-transform:uppercase}
    .block{padding-top:56px}
    h2{margin:0 0 20px;font-size:clamp(26px,4.4vw,34px);letter-spacing:-.04em;line-height:1.1;font-weight:900}
    .steps{list-style:none;margin:0;padding:0;display:grid;gap:14px}
    @media (min-width:700px){.steps{grid-template-columns:repeat(3,1fr)}}
    .steps li,.feats div{border:1px solid var(--line);border-radius:16px;padding:20px;background:#fff}
    .n{display:inline-flex;width:30px;height:30px;border-radius:50%;background:var(--red);color:#fff;font-weight:800;align-items:center;justify-content:center;margin-bottom:10px}
    .steps strong,.feats strong{display:block;font-size:17px}
    .steps p,.feats p{margin:6px 0 0;color:var(--muted);font-size:15px}
    .row-head{display:flex;justify-content:space-between;align-items:baseline}
    .more{color:var(--red);font-weight:700}
    .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
    @media (min-width:700px){.grid{grid-template-columns:repeat(4,1fr);gap:16px}}
    .sample{aspect-ratio:9/16;border-radius:16px;padding:16px;color:#fff;display:flex;flex-direction:column;justify-content:space-between;opacity:.85}
    .tag{align-self:flex-start;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:3px 10px;font-size:11px;font-weight:600}
    .feats{display:grid;gap:14px}
    @media (min-width:700px){.feats{grid-template-columns:repeat(2,1fr)}}
    .faq{display:grid;gap:10px;max-width:760px}
    details{border:1px solid var(--line);border-radius:14px;padding:14px 18px;background:#fff}
    summary{font-weight:700;cursor:pointer}
    details p{margin:8px 0 0;color:var(--muted)}
    .final{margin:64px 0 72px;padding:44px 24px;border-radius:24px;text-align:center;background:#111;color:#fff}
    .final h2{margin-bottom:10px}
    .final p{margin:0 0 22px;color:#d4d4d8}
  `,
})
export class Landing implements OnInit {
  protected auth = inject(AuthService);
  protected dialog = inject(AuthDialogService);
  private library = inject(LibraryService);

  protected stack = PLACEHOLDER_GUIDES.slice(0, 3);
  protected samples = PLACEHOLDER_GUIDES.slice(0, 4);
  protected latest = signal<LibraryGuide[]>([]);

  async ngOnInit(): Promise<void> {
    await this.auth.load();
    try {
      const res = await this.library.guides({ page: 1 });
      this.latest.set(res.guides.slice(0, 4));
    } catch {
      /* the sample covers stay up */
    }
  }
}
