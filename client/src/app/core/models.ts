export type Role = 'member' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** False until the member opens the confirmation link. Older accounts count as confirmed. */
  emailVerified: boolean;
  /** True when the member asked for an email each time a new guide goes live. */
  newGuideEmails?: boolean;
  access: { active: boolean; plan: string | null; endsAt: string | null };
  createdAt?: string;
}

export interface Session {
  token: string;
  user: User;
}

export interface LibraryCategory {
  name: string;
  slug: string;
  guideCount: number;
}

export interface GuideNote { title: string; body: string }
export interface GuideStill { imageUrl: string; title: string; caption: string }
export interface GuideStat { value: string; label: string }
export interface GuideBeat { start: string; end: string; title: string; body: string }
export interface GuideDownload { name: string; description: string; size: string; url: string }

/** The sections a guide page shows below its header; any of them may be missing. */
export interface GuideSectionsData {
  needs?: GuideNote[];
  stills?: GuideStill[];
  beats?: GuideBeat[];
  prompts?: { id?: string; label: string; tool: string; text: string }[];
  steps?: { id?: string; title: string; body: string; tool: string }[];
  takeaways?: GuideNote[];
  downloads?: GuideDownload[];
}

/**
 * A guide as the member side sees it. Everyone gets the header, what you need and the numbers;
 * locked guides come without the before picture, stills, timeline, prompts, steps, takeaways and downloads.
 */
export interface LibraryGuide {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: { name: string; slug: string } | null;
  tools: string[];
  access: 'free' | 'members';
  /** What the tool gives for free, in a few words. */
  freeNote?: string;
  /** The day a free offer ends, or null. */
  freeUntil?: string | null;
  updatedAt?: string;
  locked: boolean;
  posterUrl: string;
  publishedAt: string | null;
  promptCount: number;
  stepCount: number;
  saved?: boolean;
  tags?: string[];
  media?: { beforeUrl: string };
  prompts?: { id: string; label: string; tool: string; text: string }[];
  steps?: { id: string; title: string; body: string; tool: string }[];
  reelUrl?: string;
  needs?: GuideNote[];
  stats?: GuideStat[];
  counts?: { stills: number; beats: number; takeaways: number; downloads: number };
  stills?: GuideStill[];
  beats?: GuideBeat[];
  takeaways?: GuideNote[];
  downloads?: GuideDownload[];
}
