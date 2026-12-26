import { GuideBeat, GuideDownload, GuideNote, GuideStat, GuideStill } from '../core/models';

export type GuideStatus = 'draft' | 'published';
export type GuideAccess = 'free' | 'members';

export interface Category {
  id: string;
  name: string;
  slug: string;
  order: number;
  guideCount?: number;
}

export interface GuideListItem {
  id: string;
  title: string;
  slug: string;
  category: { id: string; name: string } | null;
  access: GuideAccess;
  status: GuideStatus;
  publishedAt: string | null;
  hasThumbnail: boolean;
  promptCount: number;
  stepCount: number;
  updatedAt: string;
}

export interface GuidePrompt {
  id?: string;
  label: string;
  tool: string;
  text: string;
}

export interface GuideStep {
  id?: string;
  title: string;
  body: string;
  tool: string;
}

export interface GuideMedia {
  /** The final video's thumbnail: /api/images/<id> or an https link. */
  posterUrl: string;
  /** Optional picture of the starting clip. */
  beforeUrl: string;
  /** Optional link to the finished reel (Instagram, YouTube...). */
  reelUrl: string;
}

/** The extra sections of a guide page, all optional. */
export interface GuideExtras {
  /** What the tool gives for free, in a few words. */
  freeNote?: string;
  /** The day a free offer ends (ISO date), or null when it doesn't end. */
  freeUntil?: string | null;
  needs: GuideNote[];
  stills: GuideStill[];
  stats: GuideStat[];
  beats: GuideBeat[];
  takeaways: GuideNote[];
  downloads: GuideDownload[];
}

export interface Guide extends GuideExtras {
  id: string;
  title: string;
  slug: string;
  summary: string;
  category: { id: string; name?: string; slug?: string } | null;
  tags: string[];
  tools: string[];
  access: GuideAccess;
  status: GuideStatus;
  publishedAt: string | null;
  media: GuideMedia;
  prompts: GuidePrompt[];
  steps: GuideStep[];
  createdAt: string;
  updatedAt: string;
}

/** What the editor sends on save. */
export interface GuideInput extends GuideExtras {
  title: string;
  slug?: string;
  summary: string;
  category: string | null;
  tags: string[];
  tools: string[];
  access: GuideAccess;
  media: GuideMedia;
  prompts: GuidePrompt[];
  steps: GuideStep[];
}

export interface Member {
  id: string;
  name: string;
  email: string;
  role: 'member' | 'admin';
  status: 'active' | 'blocked';
  access: { active: boolean; plan: string | null; startsAt: string | null; endsAt: string | null };
  lastLoginAt: string | null;
  createdAt: string;
  savedCount: number;
  /** True when the email is in ADMIN_EMAILS on the server. */
  listedAdmin: boolean;
  /** New-guide emails: on or off, and when and where they last changed it. */
  emails?: { newGuides: boolean; changedAt: string | null; source: 'signup' | 'account' | 'unsubscribe' | null };
}

export interface MemberChanges {
  role?: 'member' | 'admin';
  status?: 'active' | 'blocked';
  access?: { plan?: string; endsAt: string } | null;
}

export interface AdminPlan {
  id: string;
  name: string;
  description: string;
  /** Price in paise. */
  amount: number;
  currency: string;
  durationDays: number;
  active: boolean;
  order: number;
  createdAt: string;
}

export interface PlanInput {
  name: string;
  description: string;
  amount: number;
  durationDays: number;
  active: boolean;
}

export interface GatewayStatus {
  ready: boolean;
  webhook: boolean;
  mode: 'live' | 'test' | null;
}

export type PaymentStatus = 'created' | 'paid' | 'failed';

export interface AdminPayment {
  id: string;
  user: { id: string; name: string; email: string } | null;
  planName: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  method: string | null;
  error: string | null;
  orderId: string;
  paymentId: string | null;
  confirmedBy: 'checkout' | 'redirect' | 'webhook' | null;
  paidAt: string | null;
  accessEndsAt: string | null;
  createdAt: string;
}

export interface PaymentTotals {
  currency: string;
  amount: number;
  count: number;
}
