import { Component, computed, input, signal } from '@angular/core';
import { GuideSectionsData } from '../core/models';
import { mediaUrl } from '../core/config';
import { Icon } from './icon';

type SectionId = 'needs' | 'breakdown' | 'prompts' | 'steps' | 'takeaways' | 'downloads';

const LABELS: Record<SectionId, string> = {
  needs: 'Before you start',
  breakdown: 'The breakdown',
  prompts: 'Prompts',
  steps: 'Steps',
  takeaways: 'Why it works',
  downloads: 'Downloads',
};

/** The body of a guide page: numbered sections, each shown only when the guide has it. */
@Component({
  selector: 'app-guide-sections',
  imports: [Icon],
  template: `
    @let g = data();
    @if (nav() && sections().length > 1) {
      <nav class="toc" aria-label="On this page">
        @for (s of sections(); track s) {
          <a [href]="'#' + s" (click)="jump($event, s)">{{ label(s) }}</a>
        }
      </nav>
    }

    @for (s of sections(); track s; let i = $index) {
      <section class="sec" [id]="s">
        <header class="sec-head">
          <span class="sec-n">{{ (i + 1).toString().padStart(2, '0') }}</span>
          <h2>{{ label(s) }}</h2>
        </header>

        @switch (s) {
          @case ('needs') {
            <ol class="needs">
              @for (n of g.needs; track $index; let k = $index) {
                <li class="tile"><span class="dot">{{ k + 1 }}</span><div><strong>{{ n.title }}</strong>@if (n.body) { <p>{{ n.body }}</p> }</div></li>
              }
            </ol>
          }

          @case ('breakdown') {
            @if (g.stills?.length) {
              <div class="stills">
                @for (st of g.stills; track $index; let k = $index) {
                  <figure>
                    <div class="frame"><img [src]="media(st.imageUrl)" [alt]="st.title || 'Frame ' + (k + 1)" loading="lazy" /><span class="tag">{{ k + 1 }}</span></div>
                    @if (st.title || st.caption) {
                      <figcaption>@if (st.title) { <strong>{{ st.title }}</strong> }@if (st.caption) { <span>{{ st.caption }}</span> }</figcaption>
                    }
                  </figure>
                }
              </div>
            }
            @if (g.beats?.length) {
              <h3 class="sub-h"><app-icon name="clock" [size]="16" />Second by second</h3>
              <ol class="beats">
                @for (b of g.beats; track $index) {
                  <li>
                    <span class="time">{{ b.start }}@if (b.end) { <i>–</i>{{ b.end }} }</span>
                    <div><strong>{{ b.title }}</strong>@if (b.body) { <p>{{ b.body }}</p> }</div>
                  </li>
                }
              </ol>
            }
          }

          @case ('prompts') {
            @for (p of g.prompts; track $index; let k = $index) {
              <div class="prompt">
                <div class="p-head">
                  <span class="p-label">{{ p.label || 'Prompt ' + letter(k) }}</span>
                  @if (p.tool) { <span class="p-tool">{{ p.tool }}</span> }
                  <button type="button" class="copy" [class.done]="copied() === k" (click)="copy(k, p.text)">
                    <app-icon [name]="copied() === k ? 'check' : 'copy'" [size]="14" />{{ copied() === k ? 'Copied' : 'Copy' }}
                  </button>
                </div>
                <pre>{{ p.text }}</pre>
              </div>
            }
          }

          @case ('steps') {
            <ol class="steps">
              @for (st of g.steps; track $index; let k = $index) {
                <li>
                  <span class="n">{{ k + 1 }}</span>
                  <div>
                    <div class="s-head"><strong>{{ st.title }}</strong>@if (st.tool) { <span class="badge plain">{{ st.tool }}</span> }</div>
                    @if (st.body) { <p>{{ st.body }}</p> }
                  </div>
                </li>
              }
            </ol>
          }

          @case ('takeaways') {
            <div class="takes">
              @for (t of g.takeaways; track $index; let k = $index) {
                <div class="tile take"><span class="big">{{ (k + 1).toString().padStart(2, '0') }}</span><strong>{{ t.title }}</strong>@if (t.body) { <p>{{ t.body }}</p> }</div>
              }
            </div>
          }

          @case ('downloads') {
            <div class="files">
              @for (f of g.downloads; track $index) {
                <div class="file">
                  <span class="f-ic"><app-icon name="file" [size]="20" /></span>
                  <div class="f-text"><strong>{{ f.name }}</strong><span>{{ f.description }}@if (f.description && f.size) { · }{{ f.size }}</span></div>
                  <a class="btn btn-secondary btn-sm" [href]="f.url" target="_blank" rel="noopener noreferrer"><app-icon name="download" [size]="14" />Download</a>
                </div>
              }
            </div>
          }
        }
      </section>
    }
  `,
  styles: `
    :host{display:block}
    .toc{display:flex;gap:8px;overflow-x:auto;padding:2px 0 4px;margin-bottom:8px;scrollbar-width:none}
    .toc::-webkit-scrollbar{display:none}
    .toc a{flex:none;font-size:13px;font-weight:600;color:var(--text-2);padding:7px 14px;border:1px solid var(--line);border-radius:999px;background:var(--surface);white-space:nowrap}
    .toc a:hover{border-color:var(--brand-tx);color:var(--brand-tx);background:var(--brand-50)}
    .sec{padding-top:40px;scroll-margin-top:80px}
    .sec-head{display:flex;align-items:baseline;gap:12px;margin-bottom:18px}
    .sec-n{font:700 13px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--brand-tx);letter-spacing:.04em}
    h2{font-size:22px;font-weight:700;letter-spacing:-.02em}
    .tile{border:1px solid var(--line);border-radius:14px;background:var(--surface);padding:16px}
    .needs{list-style:none;margin:0;padding:0;display:grid;gap:10px}
    @media (min-width:640px){.needs{grid-template-columns:1fr 1fr}}
    .needs li{display:flex;gap:12px;align-items:flex-start}
    .dot{width:26px;height:26px;border-radius:8px;background:var(--brand-50);color:var(--brand-tx);font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;flex:none}
    .needs strong{display:block;font-size:15px}
    .needs p,.take p{margin:4px 0 0;color:var(--text-2);font-size:14px}
    .stills{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
    @media (min-width:720px){.stills{grid-template-columns:repeat(4,1fr)}}
    figure{margin:0}
    .frame{position:relative;border-radius:12px;overflow:hidden;background:#101828;aspect-ratio:9/16}
    .frame img{width:100%;height:100%;object-fit:cover;display:block}
    .tag{position:absolute;top:8px;left:8px;min-width:24px;height:24px;padding:0 6px;border-radius:999px;background:rgba(16,24,40,.72);color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px)}
    figcaption{margin-top:8px;display:flex;flex-direction:column;gap:2px;font-size:13px;color:var(--text-2)}
    figcaption strong{color:var(--fg);font-size:14px}
    .sub-h{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:600;margin:28px 0 12px;color:var(--text-2)}
    .stills+.sub-h{margin-top:28px}
    .sub-h:first-child{margin-top:0}
    .beats{list-style:none;margin:0;padding:0;border:1px solid var(--line);border-radius:14px;background:var(--surface);overflow:hidden}
    .beats li{display:grid;grid-template-columns:96px 1fr;gap:14px;padding:14px 16px;align-items:start}
    .beats li+li{border-top:1px solid var(--line)}
    .time{font:600 12px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--brand-tx);background:var(--brand-50);border-radius:6px;padding:4px 8px;text-align:center;white-space:nowrap}
    .time i{font-style:normal;opacity:.6;margin:0 2px}
    .beats strong{font-size:15px}
    .beats p{margin:2px 0 0;color:var(--text-2);font-size:14px}
    @media (max-width:479px){.beats li{grid-template-columns:1fr;gap:6px}.time{justify-self:start}}
    .prompt{border-radius:14px;overflow:hidden;margin-bottom:14px;background:#0a0c10;border:1px solid var(--line);box-shadow:var(--sh-md)}
    .p-head{display:flex;align-items:center;gap:8px;padding:10px 10px 10px 16px;border-bottom:1px solid rgba(255,255,255,.08)}
    .p-label{color:#fff;font-weight:600;font-size:14px}
    .p-tool{font-size:12px;font-weight:600;color:#fda4ae;background:rgba(225,29,46,.16);border-radius:999px;padding:2px 9px}
    .copy{margin-left:auto;display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;font:600 13px/1 inherit;padding:7px 12px;border-radius:8px;cursor:pointer}
    .copy:hover{background:rgba(255,255,255,.12)}
    .copy.done{background:#067647;border-color:#067647}
    pre{margin:0;padding:16px;white-space:pre-wrap;word-break:break-word;font:13.5px/1.65 ui-monospace,SFMono-Regular,Menlo,monospace;color:#e4e7ec;max-height:420px;overflow:auto}
    .steps{list-style:none;padding:0;margin:0}
    .steps li{display:flex;gap:16px;position:relative;padding-bottom:24px}
    .steps li:not(:last-child)::before{content:"";position:absolute;left:15px;top:34px;bottom:4px;width:2px;background:var(--line)}
    .n{width:32px;height:32px;border-radius:50%;background:var(--fg);color:var(--bg);font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:center;flex:none}
    .s-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-height:32px}
    .steps p{margin-top:4px;color:var(--text-2);white-space:pre-line}
    .takes{display:grid;gap:10px}
    @media (min-width:640px){.takes{grid-template-columns:1fr 1fr}}
    .take{display:flex;flex-direction:column;gap:2px}
    .big{font-size:28px;font-weight:800;letter-spacing:-.04em;color:var(--brand-tx);line-height:1;margin-bottom:8px}
    .files{display:flex;flex-direction:column;gap:10px}
    .file{display:flex;align-items:center;gap:14px;border:1px solid var(--line);border-radius:14px;padding:14px 16px;background:var(--surface)}
    .f-ic{width:40px;height:40px;border-radius:10px;background:var(--soft);border:1px solid var(--line);color:var(--text-2);display:flex;align-items:center;justify-content:center;flex:none}
    .f-text{display:flex;flex-direction:column;min-width:0;flex:1}
    .f-text span{font-size:13px;color:var(--text-3)}
    @media (max-width:479px){.file{flex-wrap:wrap}.file .btn{width:100%;justify-content:center}}
  `,
})
export class GuideSections {
  readonly data = input.required<GuideSectionsData>();
  /** Show the "on this page" links above the sections. */
  readonly nav = input(true);

  protected copied = signal(-1);
  protected media = mediaUrl;

  protected sections = computed<SectionId[]>(() => {
    const g = this.data();
    const has = (list?: unknown[]) => Boolean(list?.length);
    const out: SectionId[] = [];
    if (has(g.needs)) out.push('needs');
    if (has(g.stills) || has(g.beats)) out.push('breakdown');
    if (has(g.prompts)) out.push('prompts');
    if (has(g.steps)) out.push('steps');
    if (has(g.takeaways)) out.push('takeaways');
    if (has(g.downloads)) out.push('downloads');
    return out;
  });

  protected label(s: SectionId): string {
    return LABELS[s];
  }

  protected letter(i: number): string {
    return String.fromCharCode(65 + (i % 26));
  }

  protected jump(event: Event, id: string): void {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async copy(i: number, text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.copied.set(i);
      setTimeout(() => this.copied() === i && this.copied.set(-1), 1500);
    } catch {
      /* clipboard blocked: the text is still selectable */
    }
  }
}
