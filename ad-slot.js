// Retired ad placement: only handle the return of pre-existing noads PayPal orders.
// Loaded before hand-url.js rewrites search parameters. No new orders or ad requests.
(function () {
  'use strict';

  // A cached homepage may still contain the retired slot. Keep it hidden.
  const oldSlot = document.getElementById('sideAdSlot');
  if (oldSlot) {
    oldSlot.hidden = true;
    oldSlot.innerHTML = '';
  }
  const NOADS_PLAN = 'noads-lifetime';
  const KEYS = { email: 'bc_paid_email', features: 'bc_paid_features' };
  const initialParams = new URLSearchParams(window.location.search);
  if (!initialParams.get('paypal') || initialParams.get('plan') !== NOADS_PLAN) return;
  const memory = new Map();

  function read(key) {
    try {
      const value = window.localStorage.getItem(key);
      if (value !== null) return value;
    } catch { /* storage blocked */ }
    return memory.get(key) || '';
  }

  function write(key, value) {
    memory.set(key, value);
    try { window.localStorage.setItem(key, value); } catch { /* storage blocked */ }
  }

  function loadFeatures() {
    try { return JSON.parse(read(KEYS.features) || '{}') || {}; } catch { return {}; }
  }

  // bc-analytics.js loads deferred, after this script; queue events until it is ready.
  const pending = [];
  let flushTimer = null;
  function flushPending() {
    if (!window.bcAnalytics) return false;
    while (pending.length) {
      const [name, props] = pending.shift();
      try { window.bcAnalytics.track(name, props); } catch { /* ignore */ }
    }
    return true;
  }
  function track(name, props) {
    pending.push([name, props || {}]);
    if (flushPending() || flushTimer) return;
    let tries = 0;
    flushTimer = setInterval(() => {
      tries += 1;
      if (flushPending() || tries > 40) {
        clearInterval(flushTimer);
        flushTimer = null;
      }
    }, 250);
  }

  function saveNoAds(email) {
    const features = loadFeatures();
    features.noads = { plan: NOADS_PLAN, expiresAt: null };
    write(KEYS.features, JSON.stringify(features));
    if (email && !read(KEYS.email)) write(KEYS.email, email);
  }

  function normalizeEmail(value) {
    return String(value || '').trim().toLowerCase();
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  async function postJson(url, payload) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  // ---------- legacy return / restore ----------
  let modal;
  let emailInput;
  let statusEl;

  function setStatus(message, isError) {
    if (!statusEl) return;
    statusEl.textContent = message || '';
    statusEl.classList.toggle('is-error', Boolean(isError));
  }

  function buildModal() {
    if (modal) return;
    modal = document.createElement('div');
    modal.id = 'removeAdsModal';
    modal.className = 'removeAdsModal';
    modal.hidden = true;
    modal.innerHTML = `
      <div class="removeAdsModal__box" role="dialog" aria-modal="true" aria-labelledby="removeAdsTitle">
        <button type="button" class="removeAdsModal__close" aria-label="Close">&times;</button>
        <h2 id="removeAdsTitle">Previous ad-free purchase</h2>
        <p>The old advertising placement has been retired. If you already started a purchase, you can complete or restore it here.</p>
        <label for="removeAdsEmail">Email (used to restore on another device)</label>
        <input id="removeAdsEmail" type="email" placeholder="you@example.com" autocomplete="email">
        <button type="button" class="removeAdsModal__restore">Already paid? Restore</button>
        <div class="removeAdsModal__status" aria-live="polite"></div>
      </div>`;
    document.body.appendChild(modal);
    emailInput = modal.querySelector('#removeAdsEmail');
    statusEl = modal.querySelector('.removeAdsModal__status');
    emailInput.value = read(KEYS.email);
    modal.querySelector('.removeAdsModal__close').addEventListener('click', closeModal);
    modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });
    modal.querySelector('.removeAdsModal__restore').addEventListener('click', restore);
  }

  function openModal() {
    buildModal();
    setStatus('');
    modal.hidden = false;
  }

  function closeModal() {
    if (modal) modal.hidden = true;
  }

  async function restore() {
    const email = normalizeEmail(emailInput.value);
    if (!validEmail(email)) {
      setStatus('Enter the email you paid with.', true);
      return;
    }
    setStatus('Checking...');
    try {
      const res = await fetch(`/api/subscription?email=${encodeURIComponent(email)}&feature=noads`, { credentials: 'same-origin' });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.active) {
        saveNoAds(email);
        closeModal();
        return;
      }
      setStatus('No ad-free purchase found for this email.', true);
    } catch {
      setStatus('Could not check right now. Please try again.', true);
    }
  }

  async function handlePaypalReturn() {
    const state = initialParams.get('paypal');
    if (!state || initialParams.get('plan') !== NOADS_PLAN) return;
    const cleaned = new URLSearchParams(window.location.search);
    ['paypal', 'plan', 'token', 'PayerID'].forEach((key) => cleaned.delete(key));
    const query = cleaned.toString();
    window.history.replaceState(null, '', query ? `${window.location.pathname}?${query}` : window.location.pathname);

    openModal();
    if (state === 'cancel') {
      track('payment_cancelled', { plan: NOADS_PLAN });
      setStatus('Payment canceled.', true);
      return;
    }
    const token = initialParams.get('token');
    if (state !== 'success' || !token) return;
    setStatus('Finalizing PayPal...');
    try {
      const data = await postJson('/api/paypal/capture', { orderId: token });
      if (!data.active) {
        setStatus('Payment pending. Please try Restore in a few minutes.', true);
        return;
      }
      saveNoAds(normalizeEmail(data.email));
      track('payment_success', { plan: NOADS_PLAN, period: 'lifetime' });
      setStatus('Your previous purchase is recorded.');
      setTimeout(closeModal, 1800);
    } catch (error) {
      setStatus(error.message || 'PayPal verification failed.', true);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', handlePaypalReturn, { once: true });
  } else {
    handlePaypalReturn();
  }
})();
