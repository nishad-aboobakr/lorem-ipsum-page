// PREVIEW ONLY: the preview site reaches the API through its own address (see vercel.json).
export const API_BASE = '';
export const TOKEN_KEY = 'copycat_token';

/** Pictures uploaded to the API are stored as /api/images/<id>; links to other sites pass through. */
export const mediaUrl = (u: string | null | undefined): string => (u && u.startsWith('/api/') ? API_BASE + u : u || '');

/** The Instagram account where the daily reels go out. */
export const INSTAGRAM_HANDLE = '@copycat.vdo';
export const INSTAGRAM_URL = 'https://www.instagram.com/copycat.vdo/';
