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
}

export interface Guide {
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
export interface GuideInput {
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
}

export interface MemberChanges {
  role?: 'member' | 'admin';
  status?: 'active' | 'blocked';
  access?: { plan?: string; endsAt: string } | null;
}
