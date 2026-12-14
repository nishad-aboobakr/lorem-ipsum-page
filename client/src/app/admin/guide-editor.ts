import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminService } from './admin.service';
import { Category, Guide, GuideInput, GuidePrompt, GuideStep } from './admin.models';
import { GuidePreview } from './guide-preview';
import { errorMessage } from '../core/api-error';

function emptyDraft(): GuideInput {
  return {
    title: '',
    summary: '',
    category: null,
    tags: [],
    tools: [],
    access: 'members',
    media: { videoUrl: '', beforeUrl: '', posterUrl: '' },
    prompts: [],
    steps: [],
  };
}

function toDraft(g: Guide): GuideInput {
  return {
    title: g.title,
    slug: g.slug,
    summary: g.summary,
    category: g.category?.id ?? null,
    tags: [...g.tags],
    tools: [...g.tools],
    access: g.access,
    media: { ...g.media },
    prompts: g.prompts.map((p) => ({ ...p })),
    steps: g.steps.map((s) => ({ ...s })),
  };
}

const splitList = (value: string) => value.split(',').map((s) => s.trim()).filter(Boolean);

@Component({
  selector: 'app-guide-editor',
  imports: [FormsModule, RouterLink, GuidePreview],
  template: `
    <a routerLink="/admin/guides" class="back">← All guides</a>

    @if (loadError()) {
      <p class="msg err">{{ loadError() }}</p>
    } @else if (loading()) {
      <p class="sub">Loading…</p>
    } @else {
      <div class="head">
        <div>
          <h1 class="page-title">{{ isNew() ? 'New guide' : draft.title || 'Untitled guide' }}</h1>
          <p class="sub">
            @if (isNew()) { Not saved yet }
            @else {
              <span class="badge" [class.live]="status() === 'published'">{{ status() === 'published' ? 'Published' : 'Draft' }}</span>
              @if (dirty()) { · Unsaved changes } @else { · Saved }
            }
          </p>
        </div>
        <div class="actions">
          <button type="button" class="btn-ghost" (click)="preview.set(!preview())">{{ preview() ? 'Back to editing' : 'Preview' }}</button>
          <button type="button" class="btn-ghost" [disabled]="busy()" (click)="save()">{{ isNew() ? 'Save draft' : 'Save' }}</button>
          @if (!isNew()) {
            @if (status() === 'published') {
              <button type="button" class="btn-ghost" [disabled]="busy()" (click)="setPublished(false)">Unpublish</button>
            } @else {
              <button type="button" class="btn-red" [disabled]="busy()" (click)="setPublished(true)">Publish</button>
            }
          }
        </div>
      </div>
      <p class="msg" [class.err]="!ok()" [class.ok]="ok()" aria-live="polite">{{ message() }}</p>

      @if (preview()) {
        <app-guide-preview [guide]="draft" [categoryName]="categoryName()" />
      } @else {
        <form class="field" (ngSubmit)="save()" (input)="touch()" (change)="touch()" novalidate>
          <section class="card">
            <h2>Details</h2>
            <label for="title">Title</label>
            <input id="title" name="title" [(ngModel)]="draft.title" maxlength="140" placeholder="e.g. Bold captions that pop" />
            <label for="summary">Short description</label>
            <textarea id="summary" name="summary" rows="2" [(ngModel)]="draft.summary" maxlength="400"
              placeholder="One or two lines shown on the guide card"></textarea>
            <div class="two">
              <div>
                <label for="category">Category</label>
                <select id="category" name="category" [(ngModel)]="draft.category">
                  <option [ngValue]="null">No category</option>
                  @for (c of categories(); track c.id) {
                    <option [ngValue]="c.id">{{ c.name }}</option>
                  }
                </select>
              </div>
              <div>
                <label for="access">Who can see it</label>
                <select id="access" name="access" [(ngModel)]="draft.access">
                  <option value="members">Members only</option>
                  <option value="free">Free for everyone</option>
                </select>
              </div>
            </div>
            <div class="two">
              <div>
                <label for="tools">AI tools used (comma separated)</label>
                <input id="tools" name="tools" [ngModel]="draft.tools.join(', ')" (ngModelChange)="draft.tools = split($event)"
                  placeholder="e.g. Runway, CapCut" />
              </div>
              <div>
                <label for="tags">Tags (comma separated)</label>
                <input id="tags" name="tags" [ngModel]="draft.tags.join(', ')" (ngModelChange)="draft.tags = split($event)"
                  placeholder="e.g. captions, talking head" />
              </div>
            </div>
            @if (!isNew()) {
              <label for="slug">Web address</label>
              <div class="slug"><span>copycat.in/guides/</span><input id="slug" name="slug" [(ngModel)]="draft.slug" /></div>
            }
          </section>

          <section class="card">
            <h2>Video</h2>
            <p class="hint">Paste links for now. Uploading straight from here comes once the video host is picked.</p>
            <label for="videoUrl">Final video link</label>
            <input id="videoUrl" name="videoUrl" type="url" [(ngModel)]="draft.media.videoUrl" placeholder="https://" />
            <label for="beforeUrl">Starting clip link (optional)</label>
            <input id="beforeUrl" name="beforeUrl" type="url" [(ngModel)]="draft.media.beforeUrl" placeholder="https://" />
            <label for="posterUrl">Cover image link (optional)</label>
            <input id="posterUrl" name="posterUrl" type="url" [(ngModel)]="draft.media.posterUrl" placeholder="https://" />
          </section>

          <section class="card">
            <div class="sec-head">
              <h2>Prompts <small>{{ draft.prompts.length }}</small></h2>
              <button type="button" class="btn-ghost" (click)="addPrompt()">Add prompt</button>
            </div>
            @for (p of draft.prompts; track $index; let i = $index; let first = $first; let last = $last) {
              <div class="item">
                <div class="item-head">
                  <strong>Prompt {{ i + 1 }}</strong>
                  <span class="tools">
                    <button type="button" class="icon" [disabled]="first" (click)="move(draft.prompts, i, -1)" aria-label="Move prompt up">↑</button>
                    <button type="button" class="icon" [disabled]="last" (click)="move(draft.prompts, i, 1)" aria-label="Move prompt down">↓</button>
                    <button type="button" class="icon" (click)="removeAt(draft.prompts, i)" aria-label="Remove prompt">×</button>
                  </span>
                </div>
                <div class="two">
                  <div>
                    <label [for]="'pl' + i">Label</label>
                    <input [id]="'pl' + i" [name]="'pl' + i" [(ngModel)]="p.label" maxlength="120" placeholder="e.g. Caption style" />
                  </div>
                  <div>
                    <label [for]="'pt' + i">Tool</label>
                    <input [id]="'pt' + i" [name]="'pt' + i" [(ngModel)]="p.tool" maxlength="60" placeholder="e.g. Runway" />
                  </div>
                </div>
                <label [for]="'px' + i">Prompt text</label>
                <textarea [id]="'px' + i" [name]="'px' + i" rows="4" class="mono" [(ngModel)]="p.text" maxlength="8000"></textarea>
              </div>
            } @empty {
              <p class="hint">Add the exact prompts used, so members can copy them.</p>
            }
          </section>

          <section class="card">
            <div class="sec-head">
              <h2>Steps <small>{{ draft.steps.length }}</small></h2>
              <button type="button" class="btn-ghost" (click)="addStep()">Add step</button>
            </div>
            @for (s of draft.steps; track $index; let i = $index; let first = $first; let last = $last) {
              <div class="item">
                <div class="item-head">
                  <strong>Step {{ i + 1 }}</strong>
                  <span class="tools">
                    <button type="button" class="icon" [disabled]="first" (click)="move(draft.steps, i, -1)" aria-label="Move step up">↑</button>
                    <button type="button" class="icon" [disabled]="last" (click)="move(draft.steps, i, 1)" aria-label="Move step down">↓</button>
                    <button type="button" class="icon" (click)="removeAt(draft.steps, i)" aria-label="Remove step">×</button>
                  </span>
                </div>
                <div class="two">
                  <div>
                    <label [for]="'st' + i">What to do</label>
                    <input [id]="'st' + i" [name]="'st' + i" [(ngModel)]="s.title" maxlength="160" placeholder="e.g. Cut the clip to 30 seconds" />
                  </div>
                  <div>
                    <label [for]="'so' + i">Tool</label>
                    <input [id]="'so' + i" [name]="'so' + i" [(ngModel)]="s.tool" maxlength="60" placeholder="e.g. CapCut" />
                  </div>
                </div>
                <label [for]="'sb' + i">Details</label>
                <textarea [id]="'sb' + i" [name]="'sb' + i" rows="3" [(ngModel)]="s.body" maxlength="8000"
                  placeholder="Settings, timings and anything easy to miss"></textarea>
              </div>
            } @empty {
              <p class="hint">Add each step in order. Publishing needs at least one.</p>
            }
          </section>

          @if (!isNew()) {
            <button type="button" class="btn-ghost danger" [disabled]="busy()" (click)="remove()">Delete guide</button>
          }
        </form>
      }
    }
  `,
  styles: `
    .back{display:inline-block;color:var(--faint);font-size:14px;margin-bottom:12px}
    .head{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px}
    .actions{display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap}
    .badge{font-size:12px;font-weight:700;border-radius:999px;padding:2px 9px;background:#f4f4f5;color:var(--muted)}
    .badge.live{background:#dcfce7;color:#166534}
    form{display:flex;flex-direction:column;gap:16px;margin-top:8px}
    h2{margin:0 0 14px;font-size:18px;letter-spacing:-.02em}
    h2 small{color:var(--faint);font-weight:600;font-size:14px;margin-left:4px}
    .sec-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
    .sec-head h2{margin:0}
    .two{display:grid;grid-template-columns:1fr;gap:0 14px}
    @media (min-width:640px){.two{grid-template-columns:1fr 1fr}}
    .hint{color:var(--faint);font-size:14px;margin:0 0 12px}
    .item{border:1px solid var(--line);border-radius:12px;padding:14px 14px 0;margin-top:12px;background:var(--soft)}
    .item-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
    .tools{display:flex;gap:6px}
    .icon{border:1px solid var(--line);background:#fff;border-radius:8px;width:30px;height:30px}
    .icon:disabled{opacity:.4;cursor:default}
    .mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px}
    .slug{display:flex;align-items:baseline;gap:4px}
    .slug span{color:var(--faint);font-size:14px;white-space:nowrap}
    .danger{color:var(--red);align-self:flex-start}
  `,
})
export class GuideEditor implements OnInit {
  /** Route param: a guide id, or undefined on /admin/guides/new. */
  readonly id = input<string>();

  private admin = inject(AdminService);
  private router = inject(Router);

  protected draft: GuideInput = emptyDraft();
  protected categories = signal<Category[]>([]);
  protected status = signal<'draft' | 'published'>('draft');
  protected loading = signal(true);
  protected loadError = signal('');
  protected busy = signal(false);
  protected dirty = signal(false);
  protected preview = signal(false);
  protected ok = signal(false);
  protected message = signal('');
  protected isNew = computed(() => !this.id());
  protected categoryName = signal('');

  async ngOnInit(): Promise<void> {
    try {
      const [cats, guide] = await Promise.all([
        this.admin.categories(),
        this.id() ? this.admin.guide(this.id()!) : Promise.resolve(null),
      ]);
      this.categories.set(cats);
      if (guide) this.load(guide);
    } catch (err) {
      this.loadError.set(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  private load(guide: Guide): void {
    this.draft = toDraft(guide);
    this.status.set(guide.status);
    this.dirty.set(false);
    this.updateCategoryName();
  }

  private updateCategoryName(): void {
    this.categoryName.set(this.categories().find((c) => c.id === this.draft.category)?.name ?? '');
  }

  protected split = splitList;

  touch(): void {
    this.dirty.set(true);
    this.updateCategoryName();
  }

  addPrompt(): void {
    this.draft.prompts.push({ label: '', tool: '', text: '' } satisfies GuidePrompt);
    this.touch();
  }

  addStep(): void {
    this.draft.steps.push({ title: '', body: '', tool: '' } satisfies GuideStep);
    this.touch();
  }

  move<T>(list: T[], index: number, delta: number): void {
    const [item] = list.splice(index, 1);
    list.splice(index + delta, 0, item);
    this.touch();
  }

  removeAt<T>(list: T[], index: number): void {
    list.splice(index, 1);
    this.touch();
  }

  private say(text: string, ok: boolean): void {
    this.ok.set(ok);
    this.message.set(text);
  }

  private payload(): GuideInput {
    const d = this.draft;
    return {
      ...d,
      // Drop rows left completely empty rather than failing the save.
      prompts: d.prompts.filter((p) => p.text.trim() || p.label.trim()),
      steps: d.steps.filter((s) => s.title.trim() || s.body.trim()),
    };
  }

  async save(): Promise<boolean> {
    this.busy.set(true);
    this.say('', true);
    try {
      if (this.isNew()) {
        const guide = await this.admin.createGuide(this.payload());
        this.dirty.set(false);
        await this.router.navigate(['/admin/guides', guide.id], { replaceUrl: true });
        return true;
      }
      this.load(await this.admin.updateGuide(this.id()!, this.payload()));
      this.say('Saved.', true);
      return true;
    } catch (err) {
      this.say(errorMessage(err), false);
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  async setPublished(published: boolean): Promise<void> {
    if (this.dirty() && !(await this.save())) return;
    this.busy.set(true);
    try {
      this.load(await this.admin.setPublished(this.id()!, published));
      this.say(published ? 'Published. Members can see it now.' : 'Moved back to drafts.', true);
    } catch (err) {
      this.say(errorMessage(err), false);
    } finally {
      this.busy.set(false);
    }
  }

  async remove(): Promise<void> {
    if (!confirm(`Delete "${this.draft.title || 'this guide'}"? This can't be undone.`)) return;
    this.busy.set(true);
    try {
      await this.admin.deleteGuide(this.id()!);
      await this.router.navigateByUrl('/admin/guides');
    } catch (err) {
      this.say(errorMessage(err), false);
      this.busy.set(false);
    }
  }
}
