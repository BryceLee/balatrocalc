// A voluntary, local-frequency-limited survey. No analytics calls or personal
// information until the visitor explicitly sends feedback to the existing API.
const TOOLS = ['calculator', 'seed_analyzer'];
const COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;
const memory = new Map();
const timers = new Map();
let activeDialog;
let pendingOpen = false;
let turnstileScript;
const key = tool => 'bc_satisfaction_v1_' + tool;
function read(tool) {
  try { return JSON.parse(localStorage.getItem(key(tool)) || 'null') || memory.get(tool) || {}; }
  catch { return memory.get(tool) || {}; }
}
function write(tool, data) {
  memory.set(tool, data);
  try { localStorage.setItem(key(tool), JSON.stringify(data)); } catch {}
}
export function nextSurveyState(previous = {}, now = Date.now()) {
  if (typeof previous.until === 'number' && previous.until > now) return { count: 0, until: previous.until, eligible: false };
  const count = Math.min(3, Math.max(0, Number.isInteger(previous.count) ? previous.count : 0) + 1);
  return { count, until: 0, eligible: count >= 3 };
}
const COPY = {
  en: ['Help improve BalatroCalc', 'Does this tool meet your needs?', '0 — Not at all', '5 — Completely', 'What is missing? What should we change?', 'Your suggestions (optional)', 'Email (optional)', 'Leave your email only if you are happy for us to follow up. Your response goes to our private Feishu feedback group. Do not include passwords or payment details.', 'Send feedback', 'Not now', 'Checking spam protection…', 'Sending…', 'Thank you for your feedback!', 'Could not send feedback. Please try again.', 'Choose a rating from 0 to 5.', 'Privacy policy', 'Calculator', 'Seed Analyzer'],
  zh: ['帮助改进 BalatroCalc', '这个工具满足你的需求吗？', '0 — 完全不满足', '5 — 完全满足', '还缺什么功能？哪些地方需要改进？', '你的建议（选填）', '邮箱（选填）', '如果愿意接受后续沟通，可以留下邮箱。你的反馈将发送到我们的私有飞书反馈群。请勿填写密码或支付信息。', '提交反馈', '暂不反馈', '正在加载防垃圾验证…', '正在发送…', '感谢你的反馈！', '反馈发送失败，请重试。', '请选择 0 到 5 分。', '隐私政策', '分数计算器', '种子分析器'],
  tw: ['協助改進 BalatroCalc', '這個工具符合你的需求嗎？', '0 — 完全不符合', '5 — 完全符合', '還缺少什麼功能？哪些地方需要改進？', '你的建議（選填）', '電子郵件（選填）', '如果願意接受後續聯絡，可以留下電子郵件。你的回饋將傳送至我們的私人飛書回饋群組。請勿填寫密碼或付款資訊。', '送出回饋', '暫不回饋', '正在載入防垃圾驗證…', '正在傳送…', '感謝你的回饋！', '傳送失敗，請再試一次。', '請選擇 0 到 5 分。', '隱私政策', '分數計算器', '種子分析器'],
  ja: ['BalatroCalc の改善にご協力ください', 'このツールはあなたのニーズを満たしていますか？', '0 — まったく満たさない', '5 — 十分に満たす', '足りない機能や改善してほしい点はありますか？', 'ご意見（任意）', 'メールアドレス（任意）', '返信を希望する場合のみメールアドレスをご入力ください。回答は非公開の Feishu フィードバックグループに送信されます。パスワードや決済情報は入力しないでください。', '送信', '今はしない', 'スパム対策の確認中…', '送信中…', 'ご意見ありがとうございます！', '送信に失敗しました。もう一度お試しください。', '0〜5 の評価を選択してください。', 'プライバシーポリシー', 'スコア計算機', 'シード分析ツール']
};
function copyForPage() {
  const lang = document.documentElement.lang.toLowerCase();
  return COPY[/^zh-(tw|hant|hk)/.test(lang) ? 'tw' : /^zh/.test(lang) ? 'zh' : /^ja/.test(lang) ? 'ja' : 'en'];
}
function loadTurnstile() {
  if (window.turnstile?.render) return Promise.resolve();
  if (turnstileScript) return turnstileScript;
  turnstileScript = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    const timer = setTimeout(() => { script.remove(); reject(new Error('timeout')); }, 12000);
    script.onload = () => { clearTimeout(timer); resolve(); };
    script.onerror = () => { clearTimeout(timer); script.remove(); reject(new Error('load')); };
    document.head.append(script);
  }).catch(error => { turnstileScript = null; throw error; });
  return turnstileScript;
}
function mayShow() {
  const blockingDialog = [...document.querySelectorAll('dialog[open], #seedPaywall.active, [role="dialog"][aria-modal="true"]')].some(node => node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden');
  return !document.hidden && !activeDialog && !blockingDialog &&
    !document.activeElement?.matches('input, textarea, select, [contenteditable="true"]');
}
function schedule(tool) {
  clearTimeout(timers.get(tool));
  timers.set(tool, setTimeout(() => {
    if (read(tool).until > Date.now()) return;
    if (document.hidden || pendingOpen || !mayShow()) { schedule(tool); return; }
    openSurvey(tool).catch(() => {});
  }, 2200));
}
export function recordSatisfactionUse(tool) {
  if (!TOOLS.includes(tool)) return;
  const state = nextSurveyState(read(tool));
  write(tool, { count: state.count, until: state.until });
  if (state.eligible && !activeDialog) schedule(tool);
}
async function openSurvey(tool) {
  if (pendingOpen || !mayShow() || read(tool).until > Date.now()) return;
  pendingOpen = true;
  try {
    // Don't interrupt users when the production API is not configured.
    const res = await fetch('/api/feedback', { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return;
    const { siteKey } = await res.json();
    if (!siteKey) return;
    if (!mayShow()) { schedule(tool); return; }
    const copy = copyForPage();
    const dialog = document.createElement('dialog');
    dialog.className = 'bc-satisfaction';
    dialog.setAttribute('aria-labelledby', 'bc-satisfaction-title');
    // All injected text comes from fixed, trusted locale strings.
    dialog.innerHTML = `<form><h2 id="bc-satisfaction-title">${copy[0]}</h2><p class="bc-survey-tool">${copy[tool === 'calculator' ? 16 : 17]}</p>
    <fieldset><legend>${copy[1]}</legend><div class="bc-survey-ratings">${[0,1,2,3,4,5].map(n => `<label><input type="radio" name="rating" value="${n}" required><span>${n}<span aria-hidden="true">★</span></span></label>`).join('')}</div><div class="bc-survey-anchors"><span>${copy[2]}</span><span>${copy[3]}</span></div></fieldset>
    <label for="bc-survey-message">${copy[4]}</label><textarea id="bc-survey-message" name="message" placeholder="${copy[5]}" maxlength="2000" rows="3"></textarea>
    <label for="bc-survey-email">${copy[6]}</label><input id="bc-survey-email" type="email" name="email" maxlength="254" autocomplete="email">
    <p class="bc-survey-note">${copy[7]} <a href="/privacy-policy/" target="_blank" rel="noopener">${copy[15]}</a></p>
    <div class="bc-survey-verification"></div><p role="status" class="bc-survey-status"></p>
    <div class="bc-survey-actions"><button type="button" data-dismiss>${copy[9]}</button><button type="submit" disabled>${copy[8]}</button></div></form>`;
    const style = document.createElement('link');
    style.rel = 'stylesheet'; style.href = '/feedback/satisfaction.css?v=20261230';
    if (!document.querySelector('link[href="/feedback/satisfaction.css?v=20261230"]')) {
      const loaded = new Promise(resolve => { style.onload = style.onerror = resolve; setTimeout(resolve, 1500); });
      document.head.append(style);
      await loaded;
    }
    if (!mayShow()) { schedule(tool); return; }
    document.body.append(dialog);
    activeDialog = dialog;
    const form = dialog.querySelector('form');
    const status = dialog.querySelector('[role="status"]');
    const send = form.querySelector('[type="submit"]');
    const dismiss = form.querySelector('[data-dismiss]');
    let widgetId, token = '', sending = false, closed = false, completed = false;
    const reset = () => { token = ''; send.disabled = true; };
    const close = () => {
      if (sending || closed) return;
      closed = true;
      write(tool, { count: 0, until: Date.now() + COOLDOWN_MS });
      if (widgetId !== undefined) window.turnstile?.remove(widgetId);
      dialog.close(); dialog.remove(); activeDialog = null;
    };
    dismiss.addEventListener('click', close);
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.showModal();
    dismiss.focus();
    status.textContent = copy[10];
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (sending || completed || !token) return;
      const rating = form.querySelector('input[name="rating"]:checked');
      if (!rating) { status.textContent = copy[14]; return; }
      sending = true; send.disabled = dismiss.disabled = true;
      const body = { kind: 'satisfaction', tool, rating: Number(rating.value), message: form.elements.message.value.trim(), email: form.elements.email.value.trim(), token };
      status.textContent = copy[11];
      let success = false;
      try {
        const res = await fetch('/api/feedback', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
        success = res.ok && (await res.json()).ok === true;
      } catch {}
      sending = false;
      if (success) { completed = true; token = ''; status.textContent = copy[12]; send.disabled = true; setTimeout(close, 900); }
      else { status.textContent = copy[13]; dismiss.disabled = false; reset(); if (widgetId !== undefined) window.turnstile?.reset(widgetId); }
    });
    try {
      await loadTurnstile();
      if (closed) return;
      widgetId = window.turnstile.render(dialog.querySelector('.bc-survey-verification'), {
        sitekey: siteKey, action: 'feedback', theme: 'dark', size: 'flexible',
        appearance: 'interaction-only', 'response-field': false,
        callback(value) { if (closed) return; token = value; send.disabled = sending || completed; if (!sending && status.textContent === copy[10]) status.textContent = ''; },
        'expired-callback': reset,
        'error-callback'() { reset(); status.textContent = copy[13]; }
      });
    } catch { if (!closed) status.textContent = copy[13]; }
  } finally { pendingOpen = false; }
}
