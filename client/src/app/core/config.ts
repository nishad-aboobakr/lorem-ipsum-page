export const API_BASE = 'https://copycat-backend-hu8k.onrender.com';
export const TOKEN_KEY = 'copycat_token';

/** Pictures uploaded to the API are stored as /api/images/<id>; links to other sites pass through. */
export const mediaUrl = (u: string | null | undefined): string => (u && u.startsWith('/api/') ? API_BASE + u : u || '');
