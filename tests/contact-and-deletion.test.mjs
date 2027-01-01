// Contact email and the Play Store account-deletion page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const PAGES = ['index.html', 'src/App.jsx', 'privacy-policy/index.html', 'delete-account/index.html',
  'app/index.html', 'partner/index.html'];

test('every page uses support@heystyle.in, not the old Gmail address', () => {
  for (const page of PAGES) {
    assert.ok(!read(page).includes('officialheystyle@gmail.com'), page);
  }
});

test('the deletion page covers both apps on Google Play', () => {
  const html = read('delete-account/index.html');
  assert.match(html, /com\.heystyle\.user/);
  assert.match(html, /com\.heystyle\.admin/);
  assert.match(html, /mailto:support@heystyle\.in/);
});
