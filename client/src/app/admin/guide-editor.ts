import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminService } from './admin.service';
import { Category, Guide, GuideInput, GuidePrompt, GuideStep } from './admin.models';
import { GuidePreview } from './guide-preview';
import { ImagePicker } from './image-picker';
import { errorMessage } from '../core/api-error';
import { Icon } from '../shared/icon';

function emptyDraft(): GuideInput {
  return {
    title: '',
    summary: '',
    category: null,
    tags: [],
    tools: [],
    access: 'free',
    freeNote: '',
    freeUntil: null,
    media: { posterUrl: '', beforeUrl: '', reelUrl: '' },
    prompts: [],
    steps: [],
    needs: [],
    stills: [],
    stats: [],
    beats: [],
    takeaways: [],
    downloads: [],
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
    freeNote: g.freeNote ?? '',
    freeUntil: g.freeUntil ? g.freeUntil.slice(0, 10) : null,
    media: { posterUrl: g.media.posterUrl, beforeUrl: g.media.beforeUrl, reelUrl: g.media.reelUrl ?? '' },
    prompts: g.prompts.map((p) => ({ ...p })),
    steps: g.steps.map((s) => ({ ...s })),
    needs: (g.needs ?? []).map((x) => ({ ...x })),
    stills: (g.stills ?? []).map((x) => ({ ...x })),
    stats: (g.stats ?? []).map((x) => ({ ...x })),
    beats: (g.beats ?? []).map((x) => ({ ...x })),
    takeaways: (g.takeaways ?? []).map((x) => ({ ...x })),
    downloads: (g.downloads ?? []).map((x) => ({ ...x })),
  };
}

const splitList = (value: string) => value.split(',').map((s) => s.trim()).filter(Boolean);

@Component({
  selector: 'app-guide-editor',
  imports: [FormsModule, RouterLink, GuidePreview, ImagePicker, Icon],
  template: `
    <nav class="crumbs" aria-label="Breadcrumb">
      <a routerLink="/admin/guides">Guides</a><app-icon name="chevron-right" [size]="14" />
      <span>{{ isNew() ? 'New guide' : 'Edit guide' }}</span>
    </nav>

    @if (loadError()) {
      <div class="alert alert-error" role="alert"><app-icon name="alert" />{{ loadError() }}</div>
    } @else if (loading()) {
      <div class="skel" style="height:44px;width:40%;margin-bottom:24px"></div>
      <div class="skel" style="height:320px"></div>
    } @else {
      <div class="page-head">
        <div>
          <h1 class="page-title">{{ isNew() ? 'New guide' : draft.title || 'Untitled guide' }}</h1>
          <p class="sub state">
            @if (isNew()) { <span class="badge">Not saved yet</span> }
            @else {
              @if (status() === 'published') { <span class="badge badge-ok">Published</span> } @else { <span class="badge">Draft</span> }
              <span>{{ dirty() ? 'Unsaved changes' : 'All changes saved' }}</span>
            }
          </p>
        </div>
        <div class="actions">
          <div class="seg">
            <button type="button" [class.on]="!preview()" (click)="preview.set(false)"><app-icon name="edit" [size]="14" /> Edit</button>
            <button type="button" [class.on]="preview()" (click)="preview.set(true)"><app-icon name="eye" [size]="14" /> Preview</button>
          </div>
        </div>
      </div>

      @if (message()) {
        <div class="alert top" [class.alert-ok]="ok()" [class.alert-error]="!ok()" role="status">
          <app-icon [name]="ok() ? 'check' : 'alert'" [size]="16" />{{ message() }}
        </div>
      }

      <div class="layout">
        <div class="main">
          @if (preview()) {
            <div class="card"><app-guide-preview [guide]="draft" [categoryName]="categoryName()" /></div>
          } @else {
            <form (ngSubmit)="save()" (input)="touch()" (change)="touch()" novalidate>
              <section class="card">
                <div class="card-head"><h2>Basics</h2></div>
                <div class="field">
                  <label for="title">Title</label>
                  <input id="title" name="title" [(ngModel)]="draft.title" maxlength="140" placeholder="e.g. Bold captions that pop" />
                </div>
                <div class="field">
                  <label for="summary">Short description</label>
                  <textarea id="summary" name="summary" rows="2" [(ngModel)]="draft.summary" maxlength="400" placeholder="One or two lines shown on the guide card"></textarea>
                  <span class="hint">{{ draft.summary.length }}/400</span>
                </div>
                <div class="two">
                  <div class="field">
                    <label for="tools">AI tools used</label>
                    <input id="tools" name="tools" [ngModel]="draft.tools.join(', ')" (ngModelChange)="draft.tools = split($event)" placeholder="e.g. Runway, CapCut" />
                    <span class="hint">Separate with commas.</span>
                  </div>
                  <div class="field">
                    <label for="tags">Tags</label>
                    <input id="tags" name="tags" [ngModel]="draft.tags.join(', ')" (ngModelChange)="draft.tags = split($event)" placeholder="e.g. captions, talking head" />
                    <span class="hint">Help people find it in search.</span>
                  </div>
                </div>
              </section>


              <section class="card">
                <div class="card-head">
                  <div><h2>Before you start <span class="count">{{ draft.needs.length }}</span> <span class="opt">Optional</span></h2><p class="small muted">What members need ready before they begin. Everyone can see this.</p></div>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="addNeed()"><app-icon name="plus" [size]="14" />Add item</button>
                </div>
                @for (n of draft.needs; track $index; let i = $index; let first = $first; let last = $last) {
                  <div class="item">
                    <div class="item-head">
                      <span class="num">{{ i + 1 }}</span><strong>Item {{ i + 1 }}</strong>
                      <span class="tools">
                        <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="first" (click)="move(draft.needs, i, -1)" aria-label="Move up"><app-icon name="arrow-up" [size]="15" /></button>
                        <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="last" (click)="move(draft.needs, i, 1)" aria-label="Move down"><app-icon name="arrow-down" [size]="15" /></button>
                        <button type="button" class="btn btn-plain btn-icon btn-sm del" (click)="removeAt(draft.needs, i)" aria-label="Remove"><app-icon name="trash" [size]="15" /></button>
                      </span>
                    </div>
                    <div class="field"><label [for]="'nt' + i">What they need</label><input [id]="'nt' + i" [name]="'nt' + i" [(ngModel)]="n.title" maxlength="120" placeholder="e.g. A 30 second talking clip" /></div>
                    <div class="field last"><label [for]="'nb' + i">Details</label><textarea [id]="'nb' + i" [name]="'nb' + i" rows="2" [(ngModel)]="n.body" maxlength="1000" placeholder="Optional. Why it matters or where to get it"></textarea></div>
                  </div>
                } @empty {
                  <button type="button" class="add-empty" (click)="addNeed()"><app-icon name="plus" />Add what they need before starting</button>
                }
              </section>

              <section class="card">
                <div class="card-head">
                  <div><h2>Numbers <span class="count">{{ draft.stats.length }}</span> <span class="opt">Optional</span></h2><p class="small muted">Shown big at the top of the page, like 32s length or 14 cuts. Up to 6. Everyone can see these.</p></div>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="addStat()"><app-icon name="plus" [size]="14" />Add number</button>
                </div>
                <div class="stat-rows">
                  @for (x of draft.stats; track $index; let i = $index) {
                    <div class="stat-row">
                      <input [name]="'xv' + i" [(ngModel)]="x.value" maxlength="20" placeholder="e.g. 32s" aria-label="Value" />
                      <input [name]="'xl' + i" [(ngModel)]="x.label" maxlength="60" placeholder="e.g. Length" aria-label="Label" />
                      <button type="button" class="btn btn-plain btn-icon btn-sm del" (click)="removeAt(draft.stats, i)" aria-label="Remove"><app-icon name="trash" [size]="15" /></button>
                    </div>
                  } @empty {
                    <button type="button" class="add-empty" (click)="addStat()"><app-icon name="plus" />Add a number, like length or cut count</button>
                  }
                </div>
              </section>

              <section class="card">
                <div class="card-head">
                  <div><h2>The breakdown <span class="opt">Optional</span></h2><p class="small muted">Key frames from the reel and a second-by-second timeline. Members only.</p></div>
                </div>
                <h3 class="mini">Key frames</h3>
                @for (st of draft.stills; track $index; let i = $index; let first = $first; let last = $last) {
                  <div class="item">
                    <div class="item-head">
                      <span class="num">{{ i + 1 }}</span><strong>Frame {{ i + 1 }}</strong>
                      <span class="tools">
                        <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="first" (click)="move(draft.stills, i, -1)" aria-label="Move up"><app-icon name="arrow-up" [size]="15" /></button>
                        <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="last" (click)="move(draft.stills, i, 1)" aria-label="Move down"><app-icon name="arrow-down" [size]="15" /></button>
                        <button type="button" class="btn btn-plain btn-icon btn-sm del" (click)="removeAt(draft.stills, i)" aria-label="Remove"><app-icon name="trash" [size]="15" /></button>
                      </span>
                    </div>
                    <app-image-picker label="Frame picture" hint="A still from the reel. Needed for this frame." [(value)]="st.imageUrl" (valueChange)="touch()" />
                    <div class="two">
                      <div class="field"><label [for]="'kt' + i">Title</label><input [id]="'kt' + i" [name]="'kt' + i" [(ngModel)]="st.title" maxlength="120" placeholder="e.g. The hook" /></div>
                      <div class="field"><label [for]="'kc' + i">Caption</label><input [id]="'kc' + i" [name]="'kc' + i" [(ngModel)]="st.caption" maxlength="300" placeholder="e.g. Big text over a fast zoom" /></div>
                    </div>
                  </div>
                } @empty {
                  <button type="button" class="add-empty" (click)="addStill()"><app-icon name="plus" />Add a key frame</button>
                }
                @if (draft.stills.length) { <button type="button" class="btn btn-plain btn-sm more" (click)="addStill()"><app-icon name="plus" [size]="14" />Add frame</button> }

                <h3 class="mini">Timeline</h3>
                @for (b of draft.beats; track $index; let i = $index; let first = $first; let last = $last) {
                  <div class="item">
                    <div class="item-head">
                      <span class="num">{{ i + 1 }}</span><strong>Moment {{ i + 1 }}</strong>
                      <span class="tools">
                        <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="first" (click)="move(draft.beats, i, -1)" aria-label="Move up"><app-icon name="arrow-up" [size]="15" /></button>
                        <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="last" (click)="move(draft.beats, i, 1)" aria-label="Move down"><app-icon name="arrow-down" [size]="15" /></button>
                        <button type="button" class="btn btn-plain btn-icon btn-sm del" (click)="removeAt(draft.beats, i)" aria-label="Remove"><app-icon name="trash" [size]="15" /></button>
                      </span>
                    </div>
                    <div class="three">
                      <div class="field"><label [for]="'bs' + i">From</label><input [id]="'bs' + i" [name]="'bs' + i" [(ngModel)]="b.start" maxlength="10" placeholder="0:00" /></div>
                      <div class="field"><label [for]="'be' + i">To</label><input [id]="'be' + i" [name]="'be' + i" [(ngModel)]="b.end" maxlength="10" placeholder="0:02" /></div>
                      <div class="field"><label [for]="'bt' + i">What happens</label><input [id]="'bt' + i" [name]="'bt' + i" [(ngModel)]="b.title" maxlength="120" placeholder="e.g. Hook line" /></div>
                    </div>
                    <div class="field last"><label [for]="'bb' + i">Details</label><input [id]="'bb' + i" [name]="'bb' + i" [(ngModel)]="b.body" maxlength="600" placeholder="Optional. What's on screen" /></div>
                  </div>
                } @empty {
                  <button type="button" class="add-empty" (click)="addBeat()"><app-icon name="plus" />Add a moment</button>
                }
                @if (draft.beats.length) { <button type="button" class="btn btn-plain btn-sm more" (click)="addBeat()"><app-icon name="plus" [size]="14" />Add moment</button> }
              </section>
              <section class="card">
                <div class="card-head">
                  <div><h2>Prompts <span class="count">{{ draft.prompts.length }}</span></h2><p class="small muted">The exact prompts, so members can copy them.</p></div>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="addPrompt()"><app-icon name="plus" [size]="14" />Add prompt</button>
                </div>
                @for (p of draft.prompts; track $index; let i = $index; let first = $first; let last = $last) {
                  <div class="item">
                    <div class="item-head">
                      <span class="num">{{ i + 1 }}</span><strong>Prompt {{ i + 1 }}</strong>
                      <span class="tools">
                        <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="first" (click)="move(draft.prompts, i, -1)" aria-label="Move prompt up"><app-icon name="arrow-up" [size]="15" /></button>
                        <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="last" (click)="move(draft.prompts, i, 1)" aria-label="Move prompt down"><app-icon name="arrow-down" [size]="15" /></button>
                        <button type="button" class="btn btn-plain btn-icon btn-sm del" (click)="removeAt(draft.prompts, i)" aria-label="Remove prompt"><app-icon name="trash" [size]="15" /></button>
                      </span>
                    </div>
                    <div class="two">
                      <div class="field"><label [for]="'pl' + i">Label</label><input [id]="'pl' + i" [name]="'pl' + i" [(ngModel)]="p.label" maxlength="120" placeholder="e.g. Caption style" /></div>
                      <div class="field"><label [for]="'pt' + i">Tool</label><input [id]="'pt' + i" [name]="'pt' + i" [(ngModel)]="p.tool" maxlength="60" placeholder="e.g. Runway" /></div>
                    </div>
                    <div class="field last"><label [for]="'px' + i">Prompt text</label><textarea [id]="'px' + i" [name]="'px' + i" rows="4" class="mono" [(ngModel)]="p.text" maxlength="8000" placeholder="Paste the prompt exactly as you used it"></textarea></div>
                  </div>
                } @empty {
                  <button type="button" class="add-empty" (click)="addPrompt()"><app-icon name="plus" />Add the first prompt</button>
                }
              </section>

              <section class="card">
                <div class="card-head">
                  <div><h2>Steps <span class="count">{{ draft.steps.length }}</span></h2><p class="small muted">Each step in order. Publishing needs at least one.</p></div>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="addStep()"><app-icon name="plus" [size]="14" />Add step</button>
                </div>
                @for (s of draft.steps; track $index; let i = $index; let first = $first; let last = $last) {
                  <div class="item">
                    <div class="item-head">
                      <span class="num">{{ i + 1 }}</span><strong>Step {{ i + 1 }}</strong>
                      <span class="tools">
                        <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="first" (click)="move(draft.steps, i, -1)" aria-label="Move step up"><app-icon name="arrow-up" [size]="15" /></button>
                        <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="last" (click)="move(draft.steps, i, 1)" aria-label="Move step down"><app-icon name="arrow-down" [size]="15" /></button>
                        <button type="button" class="btn btn-plain btn-icon btn-sm del" (click)="removeAt(draft.steps, i)" aria-label="Remove step"><app-icon name="trash" [size]="15" /></button>
                      </span>
                    </div>
                    <div class="two">
                      <div class="field"><label [for]="'st' + i">What to do</label><input [id]="'st' + i" [name]="'st' + i" [(ngModel)]="s.title" maxlength="160" placeholder="e.g. Cut the clip to 30 seconds" /></div>
                      <div class="field"><label [for]="'so' + i">Tool</label><input [id]="'so' + i" [name]="'so' + i" [(ngModel)]="s.tool" maxlength="60" placeholder="e.g. CapCut" /></div>
                    </div>
                    <div class="field last"><label [for]="'sb' + i">Details</label><textarea [id]="'sb' + i" [name]="'sb' + i" rows="3" [(ngModel)]="s.body" maxlength="8000" placeholder="Settings, timings and anything easy to miss"></textarea></div>
                  </div>
                } @empty {
                  <button type="button" class="add-empty" (click)="addStep()"><app-icon name="plus" />Add the first step</button>
                }
              </section>

              <section class="card">
                <div class="card-head">
                  <div><h2>Why it works <span class="count">{{ draft.takeaways.length }}</span> <span class="opt">Optional</span></h2><p class="small muted">The ideas that make the reel work. Members only.</p></div>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="addTakeaway()"><app-icon name="plus" [size]="14" />Add point</button>
                </div>
                @for (n of draft.takeaways; track $index; let i = $index; let first = $first; let last = $last) {
                  <div class="item">
                    <div class="item-head">
                      <span class="num">{{ i + 1 }}</span><strong>Item {{ i + 1 }}</strong>
                      <span class="tools">
                        <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="first" (click)="move(draft.takeaways, i, -1)" aria-label="Move up"><app-icon name="arrow-up" [size]="15" /></button>
                        <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="last" (click)="move(draft.takeaways, i, 1)" aria-label="Move down"><app-icon name="arrow-down" [size]="15" /></button>
                        <button type="button" class="btn btn-plain btn-icon btn-sm del" (click)="removeAt(draft.takeaways, i)" aria-label="Remove"><app-icon name="trash" [size]="15" /></button>
                      </span>
                    </div>
                    <div class="field"><label [for]="'wt' + i">Point</label><input [id]="'wt' + i" [name]="'wt' + i" [(ngModel)]="n.title" maxlength="120" placeholder="e.g. The first second does the work" /></div>
                    <div class="field last"><label [for]="'wb' + i">Details</label><textarea [id]="'wb' + i" [name]="'wb' + i" rows="2" [(ngModel)]="n.body" maxlength="1000" placeholder="Optional. Explain it in a line or two"></textarea></div>
                  </div>
                } @empty {
                  <button type="button" class="add-empty" (click)="addTakeaway()"><app-icon name="plus" />Add a reason it works</button>
                }
              </section>

              <section class="card">
                <div class="card-head">
                  <div><h2>Downloads <span class="count">{{ draft.downloads.length }}</span> <span class="opt">Optional</span></h2><p class="small muted">Links to files kept elsewhere, like Google Drive. Members only.</p></div>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="addDownload()"><app-icon name="plus" [size]="14" />Add file</button>
                </div>
                @for (f of draft.downloads; track $index; let i = $index; let first = $first; let last = $last) {
                  <div class="item">
                    <div class="item-head">
                      <span class="num">{{ i + 1 }}</span><strong>File {{ i + 1 }}</strong>
                      <span class="tools">
                        <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="first" (click)="move(draft.downloads, i, -1)" aria-label="Move up"><app-icon name="arrow-up" [size]="15" /></button>
                        <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="last" (click)="move(draft.downloads, i, 1)" aria-label="Move down"><app-icon name="arrow-down" [size]="15" /></button>
                        <button type="button" class="btn btn-plain btn-icon btn-sm del" (click)="removeAt(draft.downloads, i)" aria-label="Remove"><app-icon name="trash" [size]="15" /></button>
                      </span>
                    </div>
                    <div class="two">
                      <div class="field"><label [for]="'fn' + i">Name</label><input [id]="'fn' + i" [name]="'fn' + i" [(ngModel)]="f.name" maxlength="120" placeholder="e.g. reference.mp4" /></div>
                      <div class="field"><label [for]="'fs' + i">Size</label><input [id]="'fs' + i" [name]="'fs' + i" [(ngModel)]="f.size" maxlength="20" placeholder="Optional. e.g. 12 MB" /></div>
                    </div>
                    <div class="field"><label [for]="'fu' + i">Link</label><input [id]="'fu' + i" [name]="'fu' + i" type="url" [(ngModel)]="f.url" maxlength="2000" placeholder="https://drive.google.com/..." /></div>
                    <div class="field last"><label [for]="'fd' + i">Description</label><input [id]="'fd' + i" [name]="'fd' + i" [(ngModel)]="f.description" maxlength="300" placeholder="Optional. e.g. The clip used as the reference" /></div>
                  </div>
                } @empty {
                  <button type="button" class="add-empty" (click)="addDownload()"><app-icon name="plus" />Add a file link</button>
                }
              </section>
            </form>
          }
        </div>

        <aside class="rail">
          <section class="card">
            <div class="card-head"><h2>{{ isNew() ? 'Save' : 'Publish' }}</h2></div>
            <ul class="checks">
              @for (c of checks(); track c.label) {
                <li [class.done]="c.done"><span class="tick"><app-icon [name]="c.done ? 'check' : 'x'" [size]="12" /></span>{{ c.label }}</li>
              }
            </ul>
            <div class="btns">
              @if (isNew()) {
                <button type="button" class="btn btn-primary btn-block" [disabled]="busy()" (click)="save()">{{ busy() ? 'Saving…' : 'Save draft' }}</button>
                <p class="small muted">Save the draft first, then you can publish it.</p>
              } @else {
                @if (status() === 'published') {
                  <button type="button" class="btn btn-primary btn-block" [disabled]="busy() || !dirty()" (click)="save()">{{ busy() ? 'Saving…' : 'Save changes' }}</button>
                  <button type="button" class="btn btn-secondary btn-block" [disabled]="busy()" (click)="setPublished(false)">Unpublish</button>
                } @else {
                  <button type="button" class="btn btn-primary btn-block" [disabled]="busy() || !ready()" (click)="setPublished(true)">{{ busy() ? 'Please wait…' : 'Publish guide' }}</button>
                  <button type="button" class="btn btn-secondary btn-block" [disabled]="busy() || !dirty()" (click)="save()">Save draft</button>
                  @if (!ready()) { <p class="small muted">Finish the checklist to publish.</p> }
                }
              }
            </div>
          </section>

          <section class="card" (change)="touch()">
            <div class="card-head"><h2>Settings</h2></div>
            <div class="field">
              <label for="category">Category</label>
              <select id="category" name="category" [(ngModel)]="draft.category">
                <option [ngValue]="null">No category</option>
                @for (c of categories(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
              </select>
            </div>
            <div class="field">
              <span class="label">Who can see it</span>
              <div class="seg acc">
                <button type="button" [class.on]="draft.access === 'members'" (click)="setAccess('members')">Members only</button>
                <button type="button" [class.on]="draft.access === 'free'" (click)="setAccess('free')">Free for all</button>
              </div>
            </div>
            <div class="field">
              <label for="freeNote">What's free</label>
              <input id="freeNote" name="freeNote" [(ngModel)]="draft.freeNote" maxlength="160" placeholder="For example: ₹100 free credit, no card" />
            </div>
            <div class="field">
              <label for="freeUntil">Offer ends (leave empty if it doesn't end)</label>
              <input id="freeUntil" name="freeUntil" type="date" [ngModel]="draft.freeUntil" (ngModelChange)="draft.freeUntil = $event || null" />
            </div>
            @if (!isNew()) {
              <div class="field last">
                <label for="slug">Web address</label>
                <div class="slug"><span>/guides/</span><input id="slug" name="slug" [(ngModel)]="draft.slug" (input)="touch()" /></div>
              </div>
            }
          </section>

          <section class="card">
            <div class="card-head"><h2>Pictures</h2></div>
            <app-image-picker label="Thumbnail" hint="A frame from the final video. Needed to publish." [(value)]="draft.media.posterUrl" (valueChange)="touch()" />
            <app-image-picker label="Before picture" hint="Optional. A frame from the starting clip." [(value)]="draft.media.beforeUrl" (valueChange)="touch()" />
            <div class="field last reel" (input)="touch()">
              <label for="reel">Link to the reel</label>
              <input id="reel" name="reel" type="url" [(ngModel)]="draft.media.reelUrl" maxlength="2000" placeholder="https://www.instagram.com/reel/..." />
              <span class="hint">Optional. Adds a Watch the reel button.</span>
            </div>
          </section>

          @if (!isNew()) {
            <section class="card danger">
              <h2>Delete guide</h2>
              <p class="small muted">Removes it for everyone. This can't be undone.</p>
              <button type="button" class="btn btn-danger btn-sm" [disabled]="busy()" (click)="remove()"><app-icon name="trash" [size]="14" />Delete guide</button>
            </section>
          }
        </aside>
      </div>
      <div class="savebar" [class.show]="(isNew() || dirty()) && !preview()">
        <span class="small muted">{{ isNew() ? 'Not saved yet' : 'Unsaved changes' }}</span>
        <button type="button" class="btn btn-primary btn-sm" [disabled]="busy()" (click)="save()">{{ busy() ? 'Saving…' : isNew() ? 'Save draft' : 'Save changes' }}</button>
      </div>
    }
  `,
  styles: `
    .state{display:flex;gap:10px;align-items:center;margin-top:8px}
    .seg button{display:inline-flex;align-items:center;gap:6px}
    .top{margin-bottom:20px}
    .layout{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;align-items:start}
    .savebar{display:none}
    @media (max-width:1099px){.savebar.show{display:flex;position:sticky;bottom:12px;z-index:20;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:var(--sh-lg);padding:10px 12px 10px 16px;align-items:center;justify-content:space-between;gap:12px;margin-top:16px}}
    @media (min-width:1100px){.layout{grid-template-columns:minmax(0,1fr) 320px}.rail{position:sticky;top:24px}}
    .main form,.rail{display:flex;flex-direction:column;gap:20px}
    h2{font-size:16px;font-weight:600}
    .count{display:inline-flex;min-width:22px;height:20px;padding:0 6px;border-radius:999px;background:var(--hover);font-size:12px;color:var(--text-2);align-items:center;justify-content:center;margin-left:6px;vertical-align:middle}
    .opt{font-size:11px;font-weight:600;color:var(--text-3);background:var(--hover);border-radius:999px;padding:2px 8px;margin-left:6px;vertical-align:middle}
    .mini{font-size:14px;font-weight:600;color:var(--text-2);margin:18px 0 0}
    .mini:first-of-type{margin-top:4px}
    .more{margin-top:8px}
    .three{display:grid;gap:0 12px;grid-template-columns:1fr 1fr}
    @media (min-width:640px){.three{grid-template-columns:90px 90px 1fr}}
    .three .field:last-child{grid-column:1/-1}
    @media (min-width:640px){.three .field:last-child{grid-column:auto}}
    .stat-rows{display:flex;flex-direction:column;gap:8px}
    .stat-row{display:grid;grid-template-columns:110px 1fr auto;gap:8px;align-items:center}
    .stat-row input{min-height:38px;border:1px solid var(--line-2);border-radius:var(--r);padding:7px 10px;font:inherit;font-size:14px}
    .reel{margin-top:8px}
    .two{display:grid;gap:0 16px}
    @media (min-width:640px){.two{grid-template-columns:1fr 1fr}}
    .item{border:1px solid var(--line);border-radius:12px;padding:14px 16px 16px;margin-top:12px;background:var(--soft)}
    .item-head{display:flex;align-items:center;gap:10px;margin-bottom:12px}
    .num{width:24px;height:24px;border-radius:50%;background:var(--fg);color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center}
    .tools{margin-left:auto;display:flex;gap:2px}
    .del:hover{color:var(--bad);background:var(--bad-50)}
    .last{margin-bottom:0}
    .mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace!important;font-size:13px!important}
    .add-empty{width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:22px;border:1.5px dashed var(--line-2);border-radius:12px;background:#fff;color:var(--text-2);font-weight:600;font-size:14px}
    .add-empty:hover{border-color:var(--brand);color:var(--brand);background:var(--brand-50)}
    .checks{list-style:none;padding:0;margin:0 0 16px;display:flex;flex-direction:column;gap:8px;font-size:14px;color:var(--text-2)}
    .checks li{display:flex;align-items:center;gap:10px}
    .tick{width:20px;height:20px;border-radius:50%;background:var(--hover);color:#98a2b3;display:flex;align-items:center;justify-content:center}
    .done{color:var(--fg)}
    .done .tick{background:var(--ok-50);color:var(--ok)}
    .btns{display:flex;flex-direction:column;gap:8px}
    .acc{display:flex}
    .acc button{flex:1}
    .slug{display:flex;align-items:center;border:1px solid var(--line-2);border-radius:var(--r);overflow:hidden;box-shadow:var(--sh-xs)}
    .slug span{padding:0 10px;color:var(--text-3);font-size:14px;background:var(--soft);align-self:stretch;display:flex;align-items:center;border-right:1px solid var(--line)}
    .slug input{border:0!important;box-shadow:none!important;border-radius:0!important}
    .danger h2{margin-bottom:4px}
    .danger p{margin-bottom:12px}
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

  /** What publishing needs, read fresh on every render. */
  protected checks = () => [
    { label: 'Title', done: Boolean(this.draft.title.trim()) },
    { label: 'Thumbnail', done: Boolean(this.draft.media.posterUrl) },
    { label: 'At least one step', done: this.draft.steps.some((s) => s.title.trim() || s.body.trim()) },
  ];
  protected ready = () => this.checks().every((c) => c.done);

  setAccess(value: 'free' | 'members'): void {
    this.draft.access = value;
    this.touch();
  }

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

  addNeed(): void {
    this.draft.needs.push({ title: '', body: '' });
    this.touch();
  }

  addStill(): void {
    this.draft.stills.push({ imageUrl: '', title: '', caption: '' });
    this.touch();
  }

  addStat(): void {
    if (this.draft.stats.length >= 6) return;
    this.draft.stats.push({ value: '', label: '' });
    this.touch();
  }

  addBeat(): void {
    const prev = this.draft.beats.at(-1);
    this.draft.beats.push({ start: prev?.end ?? '', end: '', title: '', body: '' });
    this.touch();
  }

  addTakeaway(): void {
    this.draft.takeaways.push({ title: '', body: '' });
    this.touch();
  }

  addDownload(): void {
    this.draft.downloads.push({ name: '', description: '', size: '', url: '' });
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
      needs: d.needs.filter((n) => n.title.trim() || n.body.trim()),
      stills: d.stills.filter((x) => x.imageUrl || x.title.trim() || x.caption.trim()),
      stats: d.stats.filter((x) => x.value.trim() || x.label.trim()),
      beats: d.beats.filter((x) => x.title.trim() || x.body.trim() || x.start.trim() || x.end.trim()),
      takeaways: d.takeaways.filter((n) => n.title.trim() || n.body.trim()),
      downloads: d.downloads.filter((x) => x.name.trim() || x.url.trim()),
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
