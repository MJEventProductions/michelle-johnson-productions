import { createHash, timingSafeEqual } from 'node:crypto';

function hash(value) {
  return createHash('sha256').update(value).digest();
}

function page(content, status = 200) {
  return new Response(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>MJP | Private Viewing Test</title>
      <style>
        body {
          background: #102238;
          color: white;
          font-family: Arial, sans-serif;
          text-align: center;
          padding: 40px 20px;
        }
        h1 { color: #C5A46D; font-weight: 400; }
        main { max-width: 1000px; margin: auto; }
        input, button {
          padding: 14px;
          border-radius: 6px;
          font-size: 16px;
          margin: 8px;
        }
        button {
          background: #C5A46D;
          color: #102238;
          border: 0;
          cursor: pointer;
        }
        iframe {
          width: 100%;
          aspect-ratio: 16/9;
          border: 0;
          border-radius: 12px;
        }
      </style>
    </head>
    <body>
      <main>
        <h1>Michelle Johnson Productions</h1>
        ${content}
      </main>
    </body>
    </html>
  `, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Content-Security-Policy':
        "default-src 'none'; style-src 'unsafe-inline'; frame-src https://player.mediadelivery.net; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"
    }
  });
}

export function GET() {
  return page(`
    <h2>Private Viewing Test</h2>
    <p>Enter your authorized access code.</p>
    <form method="POST">
      <input type="password" name="code"
        aria-label="Access code" placeholder="Access code" required>
      <button type="submit">Access Video</button>
    </form>
  `);
}

export async function POST(request) {
  const key = process.env.BUNNY_PRIVATE_TOKEN_KEY;
  const accessCode = process.env.MJP_TEST_ACCESS_CODE;

  if (!key || !accessCode || accessCode.length < 32) {
    return page('<h2>Configuration required</h2>', 503);
  }

  const form = await request.formData();
  const entered = String(form.get('code') || '');

  if (!timingSafeEqual(hash(entered), hash(accessCode))) {
    return page(`
      <h2>Access Denied</h2>
      <p>The access code is incorrect.</p>
      <a style="color:#C5A46D" href="/api/private-preview">Try again</a>
    `, 403);
  }

  const libraryId = '843880';
  const videoId = '0da77839-2a28-4234-9af2-04205b0091c2';
  const expires = Math.floor(Date.now() / 1000) + 120;

  const token = createHash('sha256')
    .update(key + videoId + expires)
    .digest('hex');

  const url =
    `https://player.mediadelivery.net/embed/${libraryId}/${videoId}` +
    `?token=${token}&amp;expires=${expires}&amp;autoplay=false&amp;muted=false`;

  return page(`
    <h2>Welcome to Your Private Viewing Experience</h2>
    <p>Authorization successful.</p>
    <iframe src="${url}" title="Private video test" allowfullscreen></iframe>
    <p>This test viewing authorization expires in two minutes.</p>
  `);
}
