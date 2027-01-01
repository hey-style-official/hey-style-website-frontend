// Checks the STORE_LINKS redirect at the top of /app and /partner:
// Android goes to the right Play Store listing, everyone else sees the page.
// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const UA = {
  android: ['Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36', 0],
  iphone: ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1', 5],
  // iPadOS 13+ reports a Mac user agent; touch points give it away.
  ipad: ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15', 5],
  desktop: ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36', 0],
};

const redirectFor = (page, device, search = '') => {
  const html = readFileSync(new URL(`../${page}/index.html`, import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?STORE_LINKS[\s\S]*?)<\/script>/)[1];
  let target = null;
  const [userAgent, maxTouchPoints] = UA[device];
  new Function('navigator', 'location', script)(
    { userAgent, maxTouchPoints },
    { search, replace: (url) => { target = url; } },
  );
  return target;
};

const PLAY = 'https://play.google.com/store/apps/details?id=';

test('Android goes to the customer app from /app', () => {
  assert.equal(redirectFor('app', 'android'), `${PLAY}com.heystyle.user`);
});

test('Android goes to the partner app from /partner', () => {
  assert.equal(redirectFor('partner', 'android'), `${PLAY}com.heystyle.admin`);
});

test('the ?s= source tag reaches Play Store install referrer', () => {
  assert.equal(
    redirectFor('app', 'android', '?s=website'),
    `${PLAY}com.heystyle.user&referrer=utm_source%3Dwebsite`,
  );
});

for (const page of ['app', 'partner']) {
  for (const device of ['iphone', 'ipad', 'desktop']) {
    test(`${device} stays on /${page} (no App Store link yet; desktop sees the QR)`, () => {
      assert.equal(redirectFor(page, device), null);
    });
  }
}
