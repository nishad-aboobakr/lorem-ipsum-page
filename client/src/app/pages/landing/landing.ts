import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { LibraryService } from '../../core/library.service';
import { LibraryCategory, LibraryGuide } from '../../core/models';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, mediaUrl } from '../../core/config';
import { GuideCard } from '../../shared/guide-card';
import { Icon, IconName } from '../../shared/icon';
import { SITE_NAME, SITE_URL, SeoService } from '../../core/seo.service';

const TITLE = 'copycat.video · One free AI tool a day, step by step';
const ABOUT =
  'Free, step-by-step guides to practical AI tools, Claude skills and automations for Malayalam creators and developers. A new tool every day.';

/** The main page: what copycat is, today's guide, the newest guides and the way to follow along. */
@Component({
  selector: 'app-landing',
  imports: [RouterLink, GuideCard, Icon],
  template: `
    <section class="hero">
      <div class="container hero-in">
        <div class="copy">
          <div class="pills">
            <span class="pill pill-brand">Every guide is free</span>
            <span class="pill">A new tool every day</span>
          </div>
          <h1>One free AI tool a day, set up <span class="red">step by step.</span></h1>
          <p class="ml" lang="ml">ഓരോ ദിവസവും ഒരു free AI tool, Malayalam-ൽ.</p>
          <p class="lead">Practical guides for Malayalam creators and developers. Each one says what the tool does, what is free and where the limits are, then walks you through the setup.</p>
          <div class="ctas">
            <a routerLink="/guides" class="btn btn-primary btn-lg">Browse free guides <app-icon name="arrow-right" [size]="18" /></a>
            <a [href]="instagram" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-lg">Watch the reels</a>
          </div>
          <p class="note">No account and no payment needed to read a guide.</p>
        </div>

        @if (today(); as t) {
          <a class="today" [routerLink]="['/guides', t.slug]" [attr.aria-label]="'Today\\'s guide: ' + t.title">
            <span class="today-lbl">Newest guide</span>
            @if (t.posterUrl) {
              <img class="today-img" [src]="media(t.posterUrl)" alt="" />
            } @else {
              <span class="today-cover">
                <span class="tag-red">FREE</span>
                <span class="today-title">{{ t.title }}</span>
              </span>
            }
            <span class="today-name">{{ t.title }}</span>
            <span class="today-meta">
              @if (t.freeNote) { {{ t.freeNote }} · }{{ t.stepCount }} steps
            </span>
            <span class="today-go">Open the guide <app-icon name="arrow-right" [size]="16" /></span>
          </a>
        } @else {
          <div class="today today-empty" aria-hidden="true">
            <span class="today-lbl">Newest guide</span>
            <span class="today-cover"><span class="tag-red">FREE</span><span class="today-title">One free AI tool, every day</span></span>
          </div>
        }
      </div>
    </section>

    <section class="container sec">
      <div class="sec-head">
        <span class="eyebrow">How it works</span>
        <h2>From the reel to a working setup</h2>
      </div>
      <div class="cols3">
        @for (s of how; track s.t; let i = $index) {
          <div class="card how">
            <span class="num" [class.num-red]="i === 2">{{ i + 1 }}</span>
            <h3>{{ s.t }}</h3>
            <p>{{ s.d }}</p>
          </div>
        }
      </div>
    </section>

    <section class="container sec">
      <div class="sec-head row-head">
        <div>
          <span class="eyebrow">Library</span>
          <h2>{{ latest().length ? 'Newest free guides' : 'Guides on the way' }}</h2>
        </div>
        <a routerLink="/guides" class="btn btn-secondary">See all guides <app-icon name="arrow-right" [size]="16" /></a>
      </div>
      @if (latest().length) {
        <div class="grid-reels">
          @for (g of latest(); track g.id) { <app-guide-card [guide]="g" /> }
        </div>
      } @else {
        <p class="muted">The first guides are on their way. Follow {{ handle }} to see them as they come out.</p>
      }
    </section>

    @if (topics().length) {
      <section class="container sec-sm">
        <h2 class="h-sm">Browse by topic</h2>
        <div class="topics">
          @for (c of topics(); track c.slug) {
            <a class="topic" routerLink="/guides" [queryParams]="{ topic: c.slug }">{{ c.name }} <small>{{ c.guideCount }}</small></a>
          }
        </div>
      </section>
    }

    <section class="band">
      <div class="container sec">
        <div class="sec-head">
          <span class="eyebrow">Inside every guide</span>
          <h2>Everything to get it running today</h2>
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
      </div>
      <div class="faq">
        @for (q of faq; track q.q) {
          <details><summary>{{ q.q }}<app-icon name="plus" [size]="18" /></summary><p>{{ q.a }}</p></details>
        }
      </div>
    </section>

    <section class="container">
      <div class="final">
        <h2>One free AI tool, <span class="red">every day</span></h2>
        <p>Follow on Instagram so you don't miss tomorrow's.</p>
        <a [href]="instagram" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-lg">Follow {{ handle }}</a>
      </div>
    </section>
  `,
  styles: `
    .hero{background:var(--canvas);border-bottom:1px solid var(--line)}
    .hero-in{display:grid;gap:40px;padding-top:56px;padding-bottom:64px;align-items:center}
    @media (min-width:900px){.hero-in{grid-template-columns:1.2fr .8fr;gap:56px;padding-top:56px;padding-bottom:64px}}
    .pills{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:22px}
    .pill{display:inline-flex;align-items:center;padding:5px 12px;border-radius:999px;background:#fff;border:1px solid var(--line-2);font-size:13px;font-weight:600;color:var(--text-2)}
    .pill-brand{background:var(--brand);border-color:var(--brand);color:#fff;font-weight:700}
    h1{font-size:clamp(36px,6vw,60px);line-height:1.04;letter-spacing:-.045em;font-weight:800;margin-bottom:16px;max-width:640px}
    .red{color:var(--brand)}
    .ml{font-family:"Noto Sans Malayalam",Inter,sans-serif;font-size:clamp(17px,2.2vw,20px);font-weight:700;margin-bottom:10px}
    .lead{max-width:540px;margin-bottom:28px}
    .ctas{display:flex;gap:12px;flex-wrap:wrap}
    .note{margin-top:20px;font-size:14px;color:var(--text-3)}
    .today{display:flex;flex-direction:column;gap:10px;max-width:360px;width:100%;margin:0 auto;padding:18px;border-radius:22px;background:#fff;border:1px solid var(--line);transition:border-color .15s}
    .today:hover{border-color:var(--line-2)}
    .today-lbl{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--brand)}
    .today-img{width:100%;aspect-ratio:1/1;object-fit:cover;object-position:50% 20%;border-radius:14px;background:var(--fg);border:1px solid var(--line)}
    .today-cover{aspect-ratio:1/1;border-radius:16px;background:var(--fg);color:#fff;padding:22px;display:flex;flex-direction:column;justify-content:space-between}
    .tag-red{align-self:flex-start;background:var(--brand);color:#fff;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700}
    .today-title{font-size:30px;font-weight:800;line-height:1.05;letter-spacing:-.03em}
    .today-name{font-size:17px;font-weight:700;line-height:1.25}
    .today-meta{font-size:14px;color:var(--text-2);margin-top:-6px}
    .today-go{display:inline-flex;align-items:center;gap:6px;font-size:15px;font-weight:700}
    .sec{padding-top:80px}
    .sec-sm{padding-top:64px}
    .sec-head{margin-bottom:32px;max-width:640px}
    .row-head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;max-width:none}
    .eyebrow{display:block;margin-bottom:8px}
    h2{font-size:clamp(26px,3.6vw,36px);font-weight:700;letter-spacing:-.035em}
    .h-sm{font-size:22px;margin-bottom:16px}
    .cols3,.cols4{display:grid;gap:20px}
    @media (min-width:760px){.cols3{grid-template-columns:repeat(3,1fr)}.cols4{grid-template-columns:repeat(2,1fr)}}
    @media (min-width:1000px){.cols4{grid-template-columns:repeat(4,1fr)}}
    .how{padding:24px}
    .num{width:40px;height:40px;border-radius:10px;background:var(--fg);color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;margin-bottom:16px}
    .num-red{background:var(--brand)}
    .ic{width:40px;height:40px;border-radius:10px;background:#fff;border:1px solid var(--line);color:var(--brand);display:flex;align-items:center;justify-content:center;margin-bottom:16px}
    h3{font-size:17px;font-weight:600;margin-bottom:6px}
    .how p,.feat p{color:var(--text-2);font-size:15px}
    .topics{display:flex;flex-wrap:wrap;gap:10px}
    .topic{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--line-2);background:#fff;font-size:15px;font-weight:600}
    .topic:hover{background:var(--soft)}
    .topic small{color:var(--text-3);font-weight:500;font-size:14px}
    .band{background:var(--canvas);border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin-top:80px;padding-bottom:80px}
    .band .sec{padding-top:72px}
    .faq-wrap{display:grid;gap:32px}
    @media (min-width:900px){.faq-wrap{grid-template-columns:.8fr 1.2fr;gap:64px}}
    .faq{border-top:1px solid var(--line)}
    details{border-bottom:1px solid var(--line);padding:18px 0}
    summary{display:flex;justify-content:space-between;gap:16px;align-items:center;font-weight:600;font-size:16px;cursor:pointer;list-style:none}
    summary::-webkit-details-marker{display:none}
    summary app-icon{color:var(--text-3);transition:transform .2s}
    details[open] summary app-icon{transform:rotate(45deg)}
    details p{margin-top:10px;color:var(--text-2)}
    .final{margin:96px 0;padding:56px 24px;border-radius:24px;text-align:center;background:var(--fg);color:#fff}
    @media (max-width:640px){.sec{padding-top:56px}.band{margin-top:56px;padding-bottom:56px}.band .sec{padding-top:52px}.final{margin:64px 0;padding:40px 20px;border-radius:20px}}
    .final h2{margin-bottom:10px}
    .final p{margin:0 0 26px;color:#d0d5dd}
  `,
})
export class Landing implements OnInit {
  protected auth = inject(AuthService);
  private library = inject(LibraryService);

  protected instagram = INSTAGRAM_URL;
  protected handle = INSTAGRAM_HANDLE;
  protected latest = signal<LibraryGuide[]>([]);
  protected topics = signal<LibraryCategory[]>([]);
  protected today = computed(() => this.latest()[0] ?? null);
  protected media = mediaUrl;

  protected how: { t: string; d: string }[] = [
    { t: 'Watch the reel', d: `Each day on ${INSTAGRAM_HANDLE}, a short Malayalam reel shows one free tool and why it is worth your time.` },
    { t: 'Comment on it', d: 'Comment on the reel and the guide link arrives in your Instagram DMs.' },
    { t: 'Follow the steps', d: 'The guide has what you need, the setup in order and any prompts or commands to copy.' },
  ];
  protected feats: { i: IconName; t: string; d: string }[] = [
    { i: 'check', t: "What's free, plainly", d: 'Free plan, free credit or free until a date, with the limits and whether a card is asked for.' },
    { i: 'settings', t: 'What you need', d: 'Accounts, a computer or phone, and anything to install first.' },
    { i: 'file', t: 'Clear steps in order', d: 'Each step says what to open and what to press, in the order you do it.' },
    { i: 'copy', t: 'Prompts and commands', d: 'Ready to paste, with a Copy button on each one.' },
  ];
  protected faq = [
    { q: 'Are the guides really free?', a: 'Yes. Every guide on copycat is free to read, with no account and no payment.' },
    { q: 'Are the tools themselves free?', a: 'We only cover tools you can use for free. Each guide says what the free part is, how long it lasts and whether a card is asked for.' },
    { q: 'How do I get the guide from a reel?', a: 'Comment on the reel and the link comes to your Instagram DMs. Every guide is also here in the library.' },
    { q: 'Do I need an account?', a: 'No. An account only lets you save guides to come back to later.' },
  ];

  constructor() {
    inject(SeoService).set({
      title: TITLE,
      description: ABOUT,
      path: '/',
      jsonLd: [
        { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: SITE_URL + '/', description: ABOUT, inLanguage: 'en' },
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
    this.library.categories().then((c) => this.topics.set(c), () => undefined);
    try {
      const res = await this.library.guides({ page: 1 });
      this.latest.set(res.guides.slice(0, 4));
    } catch {
      /* the empty state stays up */
    }
  }
}
