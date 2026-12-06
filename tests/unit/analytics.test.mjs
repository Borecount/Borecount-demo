import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(process.env.ANALYTICS_SOURCE || new URL('../../apps/web/public/analytics.js', import.meta.url), 'utf8');
const website = 'b7a82ee0-2698-4ed1-9373-1d3e2e8a7311';
function setup({ consent, host = 'borecount.dev', path = '/', id = website, dnt, gpc, storageBlocked = false, referrer = 'https://www.producthunt.com/posts/borecount?email=private@example.com', search = '' } = {}) {
  const handlers = {};
  const requests = [];
  const scripts = [];
  const copied = [];
  const values = new Map();
  if (consent) values.set('borecount-analytics-consent-v1', JSON.stringify(consent));
  const makeElement = () => ({ style: {}, dataset: {}, hidden: false, textContent: '', handlers: {}, setAttribute() {}, addEventListener(type, fn) { this.handlers[type] = fn; }, querySelector() { return this.status ||= { focus() {} }; }, querySelectorAll() { return []; }, remove() { this.removed = true; } });
  const body = [];
  const document = {
    currentScript: { dataset: { websiteId: id } }, referrer,
    createElement: makeElement,
    body: { prepend(element) { body.unshift(element); }, append(element) { body.push(element); } },
    head: { append(script) { scripts.push(script); } },
    addEventListener(type, fn) { const previous = handlers[`document:${type}`]; handlers[`document:${type}`] = previous ? event => { previous(event); return fn(event); } : fn; },
  };
  const location = { protocol: 'https:', hostname: host, pathname: path, href: `https://${host}${path}${search}`, reload() { location.reloaded = true; } };
  const window = {
    addEventListener(type, fn) { handlers[type] = fn; },
    umami: { track(payload) { const result = window.borecountAnalyticsBeforeSend('event', payload); if (result) requests.push(result); return Promise.resolve(); } },
  };
  const navigator = { doNotTrack: dnt, globalPrivacyControl: gpc, clipboard: { async writeText(value) { copied.push(value); } } };
  const localStorage = { getItem(key) { if (storageBlocked) throw Error('blocked'); return values.get(key); }, setItem(key, value) { if (storageBlocked) throw Error('blocked'); values.set(key, value); } };
  vm.runInNewContext(source, { document, window, location, navigator, localStorage, URL, URLSearchParams, Date, Promise, Set });
  const choose = value => body[0].handlers.click({ target: { closest() { return { dataset: { choice: value } }; } } });
  const click = async (name, copy = false) => handlers['document:click']({ target: { closest(selector) { if (selector.includes('privacy.html')) return null; return { dataset: { analyticsEvent: name }, hasAttribute() { return copy; } }; } } });
  return { requests, scripts, body, window, choose, click, handlers, navigator, copied, values, location };
}
const accepted = () => ({ value: 'accepted', expires: Date.now() + 100_000 });

test('no tracker or requests before consent; rejection persists without loading', () => {
  const app = setup();
  assert.equal(app.scripts.length, 0);
  assert.equal(app.requests.length, 0);
  app.choose('rejected');
  assert.equal(app.scripts.length, 0);
  assert.equal(JSON.parse([...app.values.values()][0]).value, 'rejected');
});

test('consent loads one async tracker and one pageview; no automatic capture', () => {
  const app = setup();
  app.choose('accepted'); app.choose('accepted');
  assert.equal(app.scripts.length, 1);
  const script = app.scripts[0];
  assert.equal(script.async, true);
  assert.equal(script.referrerPolicy, 'no-referrer');
  assert.equal(script.dataset.autoTrack, 'false');
  assert.equal(script.dataset.errors, 'false');
  assert.equal(script.dataset.performance, 'false');
  assert.equal(script.dataset.fetchCredentials, 'omit');
  script.onload(); script.onload();
  assert.equal(app.requests.length, 1);
});

test('only allowlisted UTM labels and public referrer hostname leave the browser', () => {
  const app = setup({ consent: accepted(), search: '?utm_source=producthunt&utm_medium=referral&utm_campaign=product_hunt_launch&utm_content=first_comment&utm_term=credits&email=private@example.com&token=secret#balance=120' });
  app.scripts[0].onload();
  const payload = JSON.parse(JSON.stringify(app.requests[0]));
  assert.deepEqual(payload, { website, hostname: 'borecount.dev', url: '/?utm_source=producthunt&utm_medium=referral&utm_campaign=product_hunt_launch&utm_content=first_comment&utm_term=credits', referrer: 'https://producthunt.com/' });
  const cleaned = app.window.borecountAnalyticsBeforeSend('event', { name: 'github_click', title: 'secret', data: { balance: 120, email: 'secret' }, id: 'tenant', url: '/customer/secret' });
  assert.deepEqual(Object.keys(cleaned).sort(), ['hostname', 'name', 'referrer', 'url', 'website']);
});

test('PII in UTM and unknown referrer subdomains is discarded, unknown events and identify are blocked', () => {
  const app = setup({ consent: accepted(), search: '?utm_campaign=private@example.com&utm_source=customer-123', referrer: 'https://customer-123.example.com/private?token=secret' });
  app.scripts[0].onload();
  assert.equal(app.requests[0].url, '/');
  assert.equal(app.requests[0].referrer, 'https://other.invalid/');
  assert.equal(app.window.borecountAnalyticsBeforeSend('identify', { data: { id: 'secret' } }), false);
  assert.equal(app.window.borecountAnalyticsBeforeSend('event', { name: 'balance_changed' }), false);
});

test('all six events work; copy records success only and sends no contents', async () => {
  const app = setup({ consent: accepted() }); app.scripts[0].onload();
  for (const name of ['github_click', 'npm_click', 'docs_open', 'quickstart_open', 'demo_open']) await app.click(name);
  await app.click(undefined, true);
  assert.deepEqual(app.requests.slice(1).map(p => p.name), ['github_click', 'npm_click', 'docs_open', 'quickstart_open', 'demo_open', 'install_command_copy']);
  assert.deepEqual(app.copied, ['npm install @borecount/core @borecount/postgres-adapter']);
  app.navigator.clipboard.writeText = async () => { throw Error('permission denied'); };
  await app.click(undefined, true);
  assert.equal(app.requests.length, 7);
});

test('copy and navigation remain independent from blocked or failing analytics', async () => {
  const app = setup();
  app.window.umami = undefined;
  await app.click('github_click'); await app.click(undefined, true);
  assert.equal(app.copied.length, 1); assert.equal(app.requests.length, 0);
  app.choose('accepted');
  app.window.umami = { track() { return Promise.reject(Error('offline')); } };
  await app.click('github_click'); await app.click(undefined, true);
  assert.equal(app.copied.length, 2);
});

test('DNT, GPC, local/preview hosts, console and unknown paths never load Umami', () => {
  for (const options of [{ dnt: '1' }, { gpc: true }, { host: 'localhost' }, { host: 'preview.onrender.com' }, { path: '/console.html' }, { path: '/v1/accounts/secret' }, { id: '' }]) {
    const app = setup({ consent: accepted(), ...options });
    app.choose('accepted');
    assert.equal(app.scripts.length, 0, JSON.stringify(options));
    assert.equal(app.window.borecountAnalyticsBeforeSend('event', {}), false);
  }
});

test('expired or unavailable stored consent does not enable tracking', () => {
  for (const options of [{ consent: { value: 'accepted', expires: Date.now() - 1 } }, { storageBlocked: true }]) assert.equal(setup(options).scripts.length, 0);
  const app = setup({ storageBlocked: true }); app.choose('accepted');
  assert.equal(app.scripts.length, 1);
});

test('withdrawal cancels queued payloads and revocation propagates across tabs', () => {
  for (const storageEvent of [undefined, { key: 'borecount-analytics-consent-v1' }, { key: null }]) {
    const app = setup({ consent: accepted() });
    if (storageEvent) app.handlers.storage(storageEvent); else app.choose('rejected');
    app.scripts[0].onload();
    assert.equal(app.requests.length, 0);
    assert.equal(app.window.borecountAnalyticsBeforeSend('event', {}), false);
  }
});

test('cached navigation rechecks consent and public guide index is tracked', () => {
  const app = setup({ consent: accepted(), path: '/guides/index.html' });
  app.scripts[0].onload(); assert.equal(app.requests[0].url, '/guides/index.html');
  app.handlers.pagehide(); assert.equal(app.window.borecountAnalyticsBeforeSend('event', {}), false);
  app.handlers.pageshow({ persisted: true }); assert.equal(app.location.reloaded, true);
});

test('local preview shows consent controls without loading analytics', () => {
  for (const host of ['localhost', '127.0.0.1']) {
    const app = setup({ host, id: '' });
    assert.equal(app.body[0].hidden, false);
    assert.equal(app.scripts.length, 0);
    assert.equal(app.requests.length, 0);
  }
});
