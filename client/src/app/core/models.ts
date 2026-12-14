export type Role = 'member' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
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

/** A guide as the member side sees it. Locked guides come without media, prompts and steps. */
export interface LibraryGuide {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: { name: string; slug: string } | null;
  tools: string[];
  access: 'free' | 'members';
  locked: boolean;
  posterUrl: string;
  publishedAt: string | null;
  promptCount: number;
  stepCount: number;
  saved?: boolean;
  tags?: string[];
  media?: { videoUrl: string; beforeUrl: string };
  prompts?: { id: string; label: string; tool: string; text: string }[];
  steps?: { id: string; title: string; body: string; tool: string }[];
}
