(() => {
  'use strict';
  const website = document.currentScript?.dataset.websiteId || '';
  const key = 'borecount-analytics-consent-v1';
  const lifetime = 180 * 24 * 60 * 60 * 1000;
  const events = new Set(['github_click', 'npm_click', 'docs_open', 'quickstart_open', 'demo_open', 'install_command_copy']);
  const paths = new Set(['/', '/index.html', '/guides/', '/guides/index.html']);
  const campaigns = {
    utm_source: ['producthunt', 'product_hunt', 'github', 'npm', 'linkedin', 'reddit', 'x', 'twitter', 'newsletter'],
    utm_medium: ['referral', 'social', 'email', 'organic', 'launch'],
    utm_campaign: ['launch', 'product_hunt', 'product_hunt_launch', 'borecount_launch'],
    utm_content: ['post', 'comment', 'profile', 'button', 'gallery', 'first_comment'],
    utm_term: ['ledger', 'credits', 'typescript'],
  };
  const sources = new Set(['producthunt.com', 'github.com', 'npmjs.com', 'google.com', 'bing.com', 'duckduckgo.com', 'linkedin.com', 'reddit.com', 'x.com', 't.co', 'twitter.com', 'news.ycombinator.com', 'borecount.dev']);
  const blocked = () => navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  const production = location.protocol === 'https:' && location.hostname === 'borecount.dev';
  const configured = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(website);
  let choice;
  try {
    const stored = JSON.parse(localStorage.getItem(key) || 'null');
    if (stored && ['accepted', 'rejected'].includes(stored.value) && stored.expires > Date.now() && stored.expires <= Date.now() + lifetime) choice = stored.value;
  } catch { /* Storage restrictions leave analytics off until an explicit choice. */ }
  let tracker;
  let pageSent = false;
  let active = true;
  const allowed = () => active && choice === 'accepted' && !blocked() && production && configured && paths.has(location.pathname);
  const pageUrl = () => {
    const url = new URL(location.href);
    const query = new URLSearchParams();
    for (const [name, values] of Object.entries(campaigns)) {
      const value = url.searchParams.get(name);
      if (values.includes(value)) query.set(name, value);
    }
    return (url.pathname === '/index.html' ? '/' : url.pathname) + (query.size ? `?${query}` : '');
  };
  const referrer = () => {
    try {
      const host = new URL(document.referrer).hostname.replace(/^www\./, '');
      return sources.has(host) ? `https://${host}/` : 'https://other.invalid/';
    } catch { return ''; }
  };
  // Reconstruct rather than redact: never pass through title, form values, IDs or event properties.
  window.borecountAnalyticsBeforeSend = (type, payload) => {
    if (!allowed() || type !== 'event' || (payload.name && !events.has(payload.name))) return false;
    return {
      website, hostname: 'borecount.dev', url: pageUrl(), referrer: referrer(),
      ...(payload.name ? { name: payload.name } : {}),
    };
  };
  const track = name => {
    if (!allowed() || !window.umami || (name && !events.has(name))) return;
    try {
      const request = window.umami.track({ website, ...(name ? { name } : {}) });
      Promise.resolve(request).catch(() => {});
    } catch { /* Analytics failures must not break navigation or copying. */ }
  };
  const start = () => {
    if (!allowed() || tracker) return;
    tracker = document.createElement('script');
    tracker.src = 'https://cloud.umami.is/script.js';
    tracker.async = true;
    tracker.referrerPolicy = 'no-referrer';
    Object.assign(tracker.dataset, {
      websiteId: website, domains: 'borecount.dev', autoTrack: 'false',
      beforeSend: 'borecountAnalyticsBeforeSend', doNotTrack: 'true',
      excludeHash: 'true', errors: 'false', performance: 'false', fetchCredentials: 'omit',
    });
    tracker.onload = () => {
      if (allowed() && !pageSent) { pageSent = true; track(); }
    };
    document.head.append(tracker);
  };
  const stop = () => { tracker?.remove(); tracker = undefined; };
  const panel = document.createElement('section');
  panel.setAttribute('aria-label', 'Analytics preferences');
  panel.style.cssText = 'position:sticky;top:0;z-index:1000;font:16px/1.5 system-ui;box-sizing:border-box;width:100%;margin:0;padding:16px;border:1px solid #94a3b8;border-radius:0;background:#f8fafc;color:#172438';
  panel.innerHTML = '<p>Optional analytics help us count visits, campaign sources and documentation/install clicks. Umami receives limited usage information and processes your IP address to estimate visitors. No analytics loads before you accept. <a href="/privacy.html">Privacy details</a>.</p><div style="display:flex;gap:12px;flex-wrap:wrap"><button type="button" data-choice="accepted">Accept analytics</button><button type="button" data-choice="rejected">Reject analytics</button></div><p role="status" data-analytics-status></p>';
  for (const button of panel.querySelectorAll('button')) button.style.cssText = 'font:inherit;padding:8px 14px;border:1px solid #64748b;border-radius:4px;background:white;color:#172438;cursor:pointer';
  const status = panel.querySelector('[data-analytics-status]');
  const update = () => {
    status.textContent = blocked() ? 'Analytics disabled by your browser privacy preference.' : choice === 'accepted' ? 'Analytics allowed. You can withdraw consent here at any time.' : 'Analytics disabled.';
    panel.hidden = Boolean(choice);
  };
  panel.addEventListener('click', event => {
    const value = event.target.closest('[data-choice]')?.dataset.choice;
    if (!['accepted', 'rejected'].includes(value)) return;
    choice = value;
    try { localStorage.setItem(key, JSON.stringify({ value, expires: Date.now() + lifetime })); } catch { /* The choice applies to this page only. */ }
    if (choice === 'accepted') start(); else stop();
    update();
  });
  document.body.prepend(panel);
  const settings = document.createElement('button');
  settings.type = 'button';
  settings.textContent = 'Analytics preferences';
  settings.style.cssText = 'display:block;margin:16px auto;font:inherit';
  settings.addEventListener('click', () => { panel.hidden = false; panel.scrollIntoView({ block: 'start' }); panel.querySelector('button').focus(); });
  document.body.append(settings);
  update();
  let privacyDialog;
  const openPrivacy = () => {
    if (!privacyDialog) {
      privacyDialog = document.createElement('dialog');
      privacyDialog.className = 'borecount-privacy-dialog';
      privacyDialog.setAttribute('aria-labelledby', 'borecount-privacy-title');
      privacyDialog.style.cssText = 'width:min(960px,calc(100vw - 32px));height:min(800px,calc(100dvh - 32px));max-width:none;max-height:none;box-sizing:border-box;padding:0;border:1px solid #94a3b8;border-radius:8px;background:#f8fafc;color:#172438';
      privacyDialog.innerHTML = '<style>.borecount-privacy-dialog::backdrop{background:rgb(15 23 42 / 55%)}</style><div style="display:flex;flex-direction:column;height:100%"><header style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 16px;border-bottom:1px solid #94a3b8;font:16px/1.5 system-ui"><strong id="borecount-privacy-title">Website privacy</strong><button type="button" autofocus style="font:inherit;padding:8px 14px;cursor:pointer">Close privacy details</button></header><iframe src="/privacy.html" title="Borecount privacy notice" style="flex:1;min-height:0;width:100%;border:0"></iframe></div>';
      const privacyFrame = privacyDialog.querySelector('iframe');
      privacyFrame.addEventListener('load', () => {
        privacyFrame.contentDocument?.addEventListener('keydown', event => {
          if (event.key === 'Escape') { event.preventDefault(); privacyDialog.close(); }
        });
      });
      privacyDialog.querySelector('button').addEventListener('click', () => privacyDialog.close());
      document.body.append(privacyDialog);
    }
    privacyDialog.showModal();
  };
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href="/privacy.html"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
    event.preventDefault();
    openPrivacy();
  });
  // Never replay clicks made before consent or while the tracker was unavailable.
  document.addEventListener('click', async event => {
    const target = event.target.closest('[data-analytics-event], [data-copy-install]');
    if (!target) return;
    if (target.hasAttribute('data-copy-install')) {
      try {
        await navigator.clipboard.writeText('npm install @borecount/core @borecount/postgres-adapter');
        target.textContent = 'Copied';
        track('install_command_copy');
      } catch { target.textContent = 'Copy unavailable — select the command'; }
      return;
    }
    track(target.dataset.analyticsEvent);
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      // Another tab can withdraw consent, but cannot silently enable this page.
      choice = 'rejected'; stop(); update();
    }
  });
  window.addEventListener('pagehide', () => { active = false; });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    // A cached page must re-check consent before resuming analytics.
    location.reload();
  });
  const localPreview = ['localhost', '127.0.0.1'].includes(location.hostname);
  if ((!configured || !production) && !localPreview) panel.hidden = true;
  start();
})();
