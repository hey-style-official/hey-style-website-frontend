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
  const classes = new Set();
  const [userAgent, maxTouchPoints] = UA[device];
  const document = { documentElement: { classList: { add: (c) => classes.add(c) } } };
  new Function('navigator', 'location', 'document', script)(
    { userAgent, maxTouchPoints },
    { search, replace: (url) => { target = url; } },
    document,
  );
  return { target, isIOS: classes.has('is-ios') };
};

const PLAY = 'https://play.google.com/store/apps/details?id=';

test('Android goes to the customer app from /app', () => {
  assert.equal(redirectFor('app', 'android').target, `${PLAY}com.heystyle.user`);
});

test('Android goes to the partner app from /partner', () => {
  assert.equal(redirectFor('partner', 'android').target, `${PLAY}com.heystyle.admin`);
});

test('the ?s= source tag reaches Play Store install referrer', () => {
  assert.equal(
    redirectFor('app', 'android', '?s=website').target,
    `${PLAY}com.heystyle.user&referrer=utm_source%3Dwebsite`,
  );
});

for (const page of ['app', 'partner']) {
  for (const device of ['iphone', 'ipad', 'desktop']) {
    test(`${device} stays on /${page} (no App Store link yet; desktop sees the QR)`, () => {
      const { target, isIOS } = redirectFor(page, device);
      assert.equal(target, null);
      // iPhone/iPad get the class that hides the Play button and QR.
      assert.equal(isIOS, device !== 'desktop');
    });
  }
}

for (const page of ['app', 'partner']) {
  test(`/${page}: the Google Play button's fallback href matches STORE_LINKS`, () => {
    const html = readFileSync(new URL(`../${page}/index.html`, import.meta.url), 'utf8');
    const storeLink = html.match(/android: '([^']+)'/)[1];
    const buttonHref = html.match(/id="play-link" href="([^"]+)"/)[1];
    assert.equal(buttonHref, storeLink);
  });
}
