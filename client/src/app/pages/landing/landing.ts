import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AuthDialogService } from '../../core/auth-dialog.service';
import { LibraryService } from '../../core/library.service';
import { LibraryGuide } from '../../core/models';
import { GuideCard } from '../../shared/guide-card';
import { PLACEHOLDER_GUIDES } from '../home/guides.data';
import { Icon, IconName } from '../../shared/icon';
import { SITE_NAME, SITE_URL, SeoService } from '../../core/seo.service';

/** The main page: what copycat.in is, a peek at the newest guides, and the way in. */
@Component({
  selector: 'app-landing',
  imports: [RouterLink, GuideCard, Icon],
  template: `
    <section class="hero">
      <div class="container hero-in">
        <div class="copy">
          <div class="pills">
            <span class="pill pill-brand"><app-icon name="film" [size]="14" />For video editors and creators</span>
            <span class="pill"><app-icon name="sparkles" [size]="14" />AI-edited reels, explained step by step</span>
          </div>
          <h1>See exactly how AI reels are made.</h1>
          <p class="lead">Every guide shows the finished reel, the exact prompts we used and each step to make it yourself. No guessing and nothing left out.</p>
          <div class="ctas">
            <a routerLink="/guides" class="btn btn-primary btn-lg">Browse guides <app-icon name="arrow-right" [size]="18" /></a>
            @if (!auth.user()) {
              <button type="button" class="btn btn-secondary btn-lg" (click)="dialog.open('signup')">Create free account</button>
            }
          </div>
          <ul class="ticks">
            <li><app-icon name="check" [size]="16" />Free guides for everyone</li>
            <li><app-icon name="check" [size]="16" />Prompts you can copy in one tap</li>
          </ul>
        </div>

        <div class="mock" aria-hidden="true">
          <div class="cover light">
            <span class="tag">Guide</span>
            <svg class="how" viewBox="0 0 160 240" role="img" aria-label="How is it made?">
              <defs>
                <radialGradient id="how-leak" cx="50%" cy="50%" r="50%">
                  <stop offset="0" stop-color="#e11d2e" stop-opacity=".16" />
                  <stop offset="1" stop-color="#e11d2e" stop-opacity="0" />
                </radialGradient>
              </defs>
              <ellipse cx="80" cy="122" rx="100" ry="52" transform="rotate(-24 80 122)" fill="url(#how-leak)" />
              <g fill="none" stroke="#e11d2e" stroke-width="2" stroke-linecap="round">
                <path d="M6 20V6h14" /><path d="M140 6h14v14" /><path d="M154 220v14h-14" /><path d="M20 234H6v-14" />
              </g>
              <circle cx="20" cy="24" r="3" fill="#e11d2e" />
              <text x="27" y="27" font-size="8" font-weight="700" letter-spacing="1" fill="#e11d2e">REC</text>
              <text x="140" y="27" text-anchor="end" font-size="8" font-weight="600" fill="#8f98a8" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">00:12:04</text>
              <text x="80" y="132" text-anchor="middle" font-size="48" font-weight="800" letter-spacing="-2"><tspan fill="#f2f4f7">HOW</tspan><tspan fill="#e11d2e">?</tspan></text>
              <text x="80" y="152" text-anchor="middle" font-size="7" font-weight="600" letter-spacing="2.5" fill="#8f98a8">SCENE 01 · TAKE 03</text>
              <line x1="20" y1="210" x2="140" y2="210" stroke="#363c4a" stroke-width="3" stroke-linecap="round" />
              <line x1="20" y1="210" x2="96" y2="210" stroke="#e11d2e" stroke-width="3" stroke-linecap="round" />
              <circle cx="96" cy="210" r="5" fill="#14171f" stroke="#e11d2e" stroke-width="2" />
            </svg>
          </div>
          <div class="side">
            <div class="mcard">
              <span class="mlbl">Prompt</span>
              <span class="line w90"></span><span class="line w70"></span><span class="line w80"></span>
              <span class="copy-b"><app-icon name="copy" [size]="12" />Copy</span>
            </div>
            <div class="mcard">
              <span class="mlbl">Steps</span>
              @for (n of [1, 2, 3]; track n) {
                <span class="mstep"><span class="dot">{{ n }}</span><span class="line"></span></span>
              }
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="container sec">
      <div class="sec-head">
        <span class="eyebrow">How it works</span>
        <h2>From idea to finished reel in three steps</h2>
      </div>
      <div class="cols3">
        @for (s of how; track s.t; let i = $index) {
          <div class="card how">
            <span class="ic"><app-icon [name]="s.i" [size]="20" /></span>
            <h3>{{ i + 1 }}. {{ s.t }}</h3>
            <p>{{ s.d }}</p>
          </div>
        }
      </div>
    </section>

    <section class="container sec">
      <div class="sec-head row-head">
        <div>
          <span class="eyebrow">Library</span>
          <h2>{{ latest().length ? 'Newest guides' : 'Guides on the way' }}</h2>
        </div>
        <a routerLink="/guides" class="btn btn-secondary">View all guides <app-icon name="arrow-right" [size]="16" /></a>
      </div>
      <div class="grid-reels">
        @if (latest().length) {
          @for (g of latest(); track g.id) { <app-guide-card [guide]="g" /> }
        } @else {
          @for (s of samples; track s.tag) {
            <div class="sample" [style.background]="grad(s)">
              <span class="tag">Coming soon</span>
              <span class="ttl">{{ s.title[0] }}<br />{{ s.title[1] }}</span>
            </div>
          }
        }
      </div>
    </section>

    <section class="band">
      <div class="container sec">
        <div class="sec-head">
          <span class="eyebrow">Inside every guide</span>
          <h2>Everything you need to copy the look</h2>
        </div>
        <div class="cols4">
          @for (f of feats; track f.t) {
            <div class="feat">
              <span class="ic"><app-icon [name]="f.i" [size]="20" /></span>
              <h3>{{ f.t }}</h3>
              <p>{{ f.d }}</p>
            </div>
          }
        </div>
      </div>
    </section>

    <section class="container sec faq-wrap" id="faq">
      <div>
        <span class="eyebrow">Questions</span>
        <h2>Common questions</h2>
        <p class="muted">Can't find what you need? Sign in and reach us from your account page.</p>
      </div>
      <div class="faq">
        @for (q of faq; track q.q) {
          <details><summary>{{ q.q }}<app-icon name="plus" [size]="18" /></summary><p>{{ q.a }}</p></details>
        }
      </div>
    </section>

    <section class="container">
      <div class="final">
        <h2>Make your next reel the easy way</h2>
        <p>Start with a guide, copy the prompts and follow along.</p>
        <a routerLink="/guides" class="btn btn-primary btn-lg">Browse guides</a>
      </div>
    </section>
  `,
  styles: `
    .hero{background:radial-gradient(1200px 400px at 80% -10%,rgba(225,29,46,.22) 0,transparent 60%),linear-gradient(180deg,var(--bg),var(--canvas));border-bottom:1px solid var(--line)}
    .hero-in{display:grid;gap:48px;padding-top:56px;padding-bottom:64px;align-items:center}
    @media (min-width:900px){.hero-in{grid-template-columns:1.05fr .95fr;padding-top:88px;padding-bottom:96px}}
    .pill{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:var(--surface);border:1px solid var(--line);font-size:13px;font-weight:600;color:var(--text-2);box-shadow:var(--sh-xs);margin-bottom:20px}
    .pill app-icon{color:var(--brand-tx)}
    .pills{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:20px}
    .pills .pill{margin-bottom:0}
    .pill-brand{background:var(--brand-50);border-color:var(--brand-100);color:var(--brand-tx)}
    h1{font-size:clamp(38px,6vw,60px);line-height:1.04;letter-spacing:-.045em;font-weight:800;margin-bottom:18px;max-width:600px}
    .lead{max-width:520px;margin-bottom:28px}
    .ctas{display:flex;gap:12px;flex-wrap:wrap}
    .ticks{list-style:none;padding:0;margin:24px 0 0;display:flex;gap:20px;flex-wrap:wrap;font-size:14px;color:var(--text-2)}
    .ticks li{display:flex;align-items:center;gap:6px}
    .ticks app-icon{color:var(--ok)}
    .mock{display:grid;grid-template-columns:.9fr 1fr;gap:14px;max-width:480px;width:100%;margin:0 auto;padding:16px;border-radius:24px;background:var(--surface);border:1px solid var(--line);box-shadow:var(--sh-lg)}
    .cover,.sample{aspect-ratio:9/16;border-radius:14px;padding:14px;color:#fff;display:flex;flex-direction:column;justify-content:space-between}
    .tag{align-self:flex-start;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:3px 10px;font-size:11px;font-weight:600}
    .cover.light{background:var(--surface);border:1px solid var(--line);color:var(--fg)}
    .cover.light .tag{background:var(--brand);border-color:var(--brand-tx);color:#fff}
    .how{width:100%;height:auto;display:block;margin:auto 0;overflow:visible}
    .ttl{font-size:clamp(15px,2.2vw,20px);font-weight:800;line-height:1.05;letter-spacing:-.03em;text-transform:uppercase}
    .side{display:flex;flex-direction:column;gap:12px}
    .mcard{border:1px solid var(--line);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;background:var(--soft)}
    .mlbl{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--text-3)}
    .line{display:block;height:7px;border-radius:4px;background:var(--line-2);flex:1 0 auto}
    .w90{width:90%}.w70{width:70%}.w80{width:80%}
    .copy-b{align-self:flex-start;display:inline-flex;gap:4px;align-items:center;font-size:11px;font-weight:600;padding:4px 8px;border-radius:6px;background:var(--surface);border:1px solid var(--line)}
    .mstep{display:flex;gap:8px;align-items:center}
    .dot{width:20px;height:20px;border-radius:50%;background:var(--brand);color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;flex:none}
    .sec{padding-top:80px}
    .sec-head{margin-bottom:32px;max-width:640px}
    .row-head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;max-width:none}
    .eyebrow{display:block;margin-bottom:8px}
    h2{font-size:clamp(26px,3.6vw,36px);font-weight:700;letter-spacing:-.035em}
    .cols3,.cols4{display:grid;gap:20px}
    @media (min-width:760px){.cols3{grid-template-columns:repeat(3,1fr)}.cols4{grid-template-columns:repeat(2,1fr)}}
    @media (min-width:1000px){.cols4{grid-template-columns:repeat(4,1fr)}}
    .ic{width:40px;height:40px;border-radius:10px;background:var(--brand-50);color:var(--brand-tx);display:flex;align-items:center;justify-content:center;margin-bottom:16px}
    h3{font-size:17px;font-weight:600;margin-bottom:6px}
    .how p,.feat p{color:var(--text-2);font-size:15px}
    .how{padding:24px}
    .sample{opacity:.9}
    .band{background:var(--soft);border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin-top:80px;padding-bottom:80px}
    .band .sec{padding-top:72px}
    .faq-wrap{display:grid;gap:32px}
    @media (min-width:900px){.faq-wrap{grid-template-columns:.8fr 1.2fr;gap:64px}}
    .faq-wrap .muted{margin-top:10px}
    .faq{border-top:1px solid var(--line)}
    details{border-bottom:1px solid var(--line);padding:18px 0}
    summary{display:flex;justify-content:space-between;gap:16px;align-items:center;font-weight:600;font-size:16px;cursor:pointer;list-style:none}
    summary::-webkit-details-marker{display:none}
    summary app-icon{color:var(--text-3);transition:transform .2s}
    details[open] summary app-icon{transform:rotate(45deg)}
    details p{margin-top:10px;color:var(--text-2)}
    .final{margin:96px 0;padding:56px 24px;border-radius:24px;text-align:center;background:radial-gradient(600px 240px at 50% 0,rgba(225,29,46,.35),transparent 70%),#161a23;color:#fff;border:1px solid var(--line)}
    @media (max-width:640px){.sec{padding-top:56px}.band{margin-top:56px;padding-bottom:56px}.band .sec{padding-top:52px}.final{margin:64px 0;padding:40px 20px;border-radius:20px}}
    .final h2{margin-bottom:10px}
    .final p{margin:0 0 26px;color:#d0d5dd}
  `,
})
export class Landing implements OnInit {
  protected auth = inject(AuthService);
  protected dialog = inject(AuthDialogService);
  private library = inject(LibraryService);

  protected stack = PLACEHOLDER_GUIDES.slice(0, 3);
  protected samples = PLACEHOLDER_GUIDES.slice(0, 4);
  protected latest = signal<LibraryGuide[]>([]);

  protected how: { i: IconName; t: string; d: string }[] = [
    { i: 'search', t: 'Pick a reel', d: 'Browse the library and open the look you want to copy.' },
    { i: 'copy', t: 'Copy the prompts', d: 'Every prompt we used is there word for word, with a Copy button.' },
    { i: 'check', t: 'Follow the steps', d: 'Each step names the tool and the settings, in the order we did them.' },
  ];
  protected feats: { i: IconName; t: string; d: string }[] = [
    { i: 'image', t: 'The finished reel', d: 'A thumbnail of the final video, and a before picture when there is one.' },
    { i: 'sparkles', t: 'The exact prompts', d: 'Nothing reworded or left out, ready to paste into the same tool.' },
    { i: 'film', t: 'Step-by-step edits', d: 'Cuts, timings and settings, so you get the same result.' },
    { i: 'settings', t: 'The tools we used', d: 'Each guide lists the AI tools and editors behind it.' },
  ];
  protected faq = [
    { q: 'Do I need an account to look around?', a: 'No. You can browse the library and open free guides without signing up.' },
    { q: 'What do members get?', a: 'Every guide in the library, with all its prompts and steps, plus new guides as we add them.' },
    { q: 'How much does membership cost?', a: "You'll find the current plans and prices on the Join page. It's a one-time payment that doesn't renew by itself." },
    { q: 'Can I save guides for later?', a: "Yes. Once you're signed in, tap Save on any guide and find it under Saved." },
  ];

  grad(s: { colors: string[] }): string {
    return `linear-gradient(160deg,${s.colors[0]},${s.colors[1]})`;
  }

  constructor() {
    inject(SeoService).set({
      title: 'copycat.video · See exactly how AI reels are made',
      description: 'Step-by-step guides for AI-edited Instagram reels: the exact prompts, AI tools, settings and edit steps behind each video.',
      path: '/',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: SITE_NAME,
          url: SITE_URL + '/',
          description: 'Step-by-step guides for AI-edited Instagram reels: the exact prompts, AI tools, settings and edit steps behind each video.',
          inLanguage: 'en',
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: this.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        },
      ],
    });
  }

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
