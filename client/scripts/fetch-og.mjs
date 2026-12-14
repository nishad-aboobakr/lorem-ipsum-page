// Fetches the link preview image before a build when it isn't in the upload.
import { existsSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const file = 'static/og-image.jpg';
const url = 'https://raw.githubusercontent.com/nishad-aboobakr/lorem-ipsum-page/55c6ea1ce76427ad8808a5ce0e18ff5ccc363688/client/static/og-image.jpg';
const sha1 = '13f1c8c6780dfbdf5e7bd3bc0ad984c2f3a96a8d';

if (!existsSync(file)) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`og-image download failed: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const got = createHash('sha1').update(buf).digest('hex');
  if (got !== sha1) throw new Error(`og-image checksum mismatch: ${got}`);
  writeFileSync(file, buf);
  console.log('og-image fetched');
}
