// For businesses page: checks the application form in the browser, adds the Cloudflare Turnstile
// spam check when a site key is set in config.js, sends the form to /api/apply, and falls back to
// email when the server is not there (testing on a computer, or before Cloudflare is set up).
// Nothing typed here is stored in the browser. Owned by the Partners workstream.

const API = '/api/apply';
const EMAIL = 'hello@unmarkeddestination.com';
const TURNSTILE_JS = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const CONTACTS = ['phone', 'telegram', 'email'];

const form = document.getElementById('apply');
const statusBox = document.getElementById('apply-status');
const submit = document.getElementById('apply-submit');
const fallback = document.getElementById('apply-fallback');
const done = document.getElementById('apply-done');
const siteKey = String((window.CONFIG && window.CONFIG.turnstileSiteKey) || '').trim();

let widgetId = null;          // Turnstile widget, when it loaded
let turnstileFailed = false;  // the check could not load (blocked, offline)

// ---------- Turnstile ----------
function loadTurnstile() {
  if (!siteKey) return;                       // not set up yet: the form still works, the server answers "not ready"
  const box = document.getElementById('turnstile-box');
  box.hidden = false;
  const s = document.createElement('script');
  s.src = TURNSTILE_JS;
  s.async = true;
  s.addEventListener('load', () => {
    try {
      widgetId = window.turnstile.render('#turnstile-widget', {
        sitekey: siteKey, action: 'apply', theme: 'auto', size: 'flexible',
        'error-callback': () => { turnstileFailed = true; return true; },
      });
    } catch (e) { turnstileFailed = true; }
  });
  s.addEventListener('error', () => {
    turnstileFailed = true;
    box.querySelector('.hint').textContent = 'The spam check could not load. You can still send your application by email.';
  });
  document.head.append(s);
}

function turnstileToken() {
  if (widgetId === null || !window.turnstile) return '';
  try { return window.turnstile.getResponse(widgetId) || ''; } catch (e) { return ''; }
}

function resetTurnstile() {
  if (widgetId !== null && window.turnstile) { try { window.turnstile.reset(widgetId); } catch (e) { /* ignore */ } }
}

// ---------- Checking the fields ----------
function errorBox(input) {
  const ids = (input.getAttribute('aria-describedby') || '').split(/\s+/);
  const id = ids.find(x => x.startsWith('e-'));
  return id ? document.getElementById(id) : null;
}

function labelText(input) {
  const label = form.querySelector(`label[for="${input.id}"]`);
  return label ? label.textContent.replace('*', '').trim().toLowerCase() : 'this field';
}

function messageFor(input) {
  const v = input.validity;
  if (input.type === 'checkbox' && v.valueMissing) return 'Please tick this box so we can store your details.';
  if (v.valueMissing) return input.tagName === 'SELECT' ? `Please choose your ${labelText(input)}.` : `Please fill in ${labelText(input)}.`;
  if (v.typeMismatch && input.type === 'email') return 'Please enter an email address like name@example.com.';
  if (v.patternMismatch) return input.dataset.patternMsg || 'Please check this answer.';
  if (v.tooShort) return `Please write at least ${input.minLength} characters.`;
  if (v.tooLong) return `Please keep this under ${input.maxLength} characters.`;
  return input.validationMessage || 'Please check this answer.';
}

function showError(input, message) {
  const box = errorBox(input);
  input.setAttribute('aria-invalid', 'true');
  if (box) { box.textContent = message; box.hidden = false; }
}

function clearError(input) {
  const box = errorBox(input);
  input.removeAttribute('aria-invalid');
  if (box) { box.textContent = ''; box.hidden = true; }
}

function check() {
  let first = null;
  for (const input of form.querySelectorAll('input[aria-describedby], select, textarea')) {
    if (input.name === 'fax') continue;
    if (typeof input.value === 'string' && input.type !== 'checkbox') input.value = input.value.trim();
    clearError(input);
    if (!input.checkValidity()) {
      showError(input, messageFor(input));
      first = first || input;
    }
  }
  if (!CONTACTS.some(name => form.elements[name].value.trim())) {
    const phone = form.elements.phone;
    showError(phone, 'Please give at least one way to reach you: phone or WhatsApp, Telegram, or email.');
    first = first || phone;
  }
  return first;
}

form.addEventListener('change', e => {
  const input = e.target;
  if (input.getAttribute('aria-invalid') === 'true' && input.checkValidity()) clearError(input);
  if (CONTACTS.includes(input.name) && input.value.trim()) clearError(form.elements.phone);
});

// ---------- Sending ----------
function answers() {
  const f = form.elements;
  const text = name => String(f[name].value || '').trim();
  return {
    name: text('name'), type: f.type.value, province: f.province.value, location: text('location'),
    contactName: text('contactName'), phone: text('phone'), telegram: text('telegram'), email: text('email'),
    website: text('website'), offer: text('offer'), languages: text('languages'),
    interests: [...form.querySelectorAll('input[name="interests"]:checked')].map(i => i.value),
    consent: f.consent.checked, fax: f.fax.value, token: turnstileToken(),
  };
}

async function send(data) {
  let res;
  try {
    res = await fetch(API, {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data),
    });
  } catch (e) { return { kind: 'unavailable' }; }
  let body = null;
  try { body = await res.json(); } catch (e) { /* not JSON: no server here */ }
  if (res.ok && body && body.ok) return { kind: 'ok' };
  if (body && body.error === 'invalid') return { kind: 'invalid', fields: body.fields || {} };
  if (body && body.error === 'check-failed') return { kind: 'check' };
  if (res.status === 429) return { kind: 'busy' };
  return { kind: 'unavailable' };
}

// A mailto link with the answers written in, for when the form cannot be sent.
export function mailtoFor(data) {
  const types = form ? form.elements.type : null;
  const typeName = types && types.selectedIndex > 0 ? types.options[types.selectedIndex].text : data.type;
  const lines = [
    'Hello, I would like my business to be listed on Unmarked Destination.', '',
    `Business name: ${data.name}`, `Type: ${typeName}`, `Province: ${data.province}`, `Where we are: ${data.location}`, '',
    `My name: ${data.contactName}`, `Phone or WhatsApp: ${data.phone}`, `Telegram: ${data.telegram}`, `Email: ${data.email}`,
    `Website or Facebook: ${data.website}`, '',
    `What we offer: ${String(data.offer).slice(0, 1200)}`, `Languages: ${data.languages}`,
    `Interested in: ${(data.interests || []).join(', ')}`, '',
    'I agree that Unmarked Destination may store these details to check my business and contact me about a listing.',
  ];
  const subject = `Business listing: ${data.name}`.slice(0, 120);
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
}

function setStatus(text, isError) {
  statusBox.textContent = text;
  statusBox.classList.toggle('error', Boolean(isError));
}

function showFallback(data, why) {
  document.getElementById('fallback-why').textContent = why;
  document.getElementById('fallback-mail').href = mailtoFor(data);
  fallback.hidden = false;
  setStatus('');
  fallback.focus();
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  setStatus('');
  fallback.hidden = true;
  const first = check();
  if (first) {
    setStatus('Some answers need a look. The first one is selected.', true);
    first.focus();
    return;
  }
  const data = answers();
  if (!siteKey) {               // no Turnstile site key in config.js means the server part is not set up yet
    showFallback(data, 'Our online form is not open yet, so your answers have not been sent.');
    return;
  }
  if (turnstileFailed && !data.token) {
    showFallback(data, 'The spam check could not load, so your answers have not been sent.');
    return;
  }
  if (!data.token) {
    setStatus('Please wait for the spam check below to finish, then press Send again.', true);
    return;
  }
  submit.setAttribute('aria-busy', 'true');
  submit.disabled = true;
  setStatus('Sending…');
  const result = await send(data);
  submit.removeAttribute('aria-busy');
  submit.disabled = false;

  if (result.kind === 'ok') {
    form.hidden = true;
    done.hidden = false;
    done.focus();
    return;
  }
  if (result.kind === 'invalid') {
    let firstBad = null;
    for (const [name, message] of Object.entries(result.fields)) {
      const input = form.elements[name];
      if (input && input.id) { showError(input, String(message)); firstBad = firstBad || input; }
    }
    setStatus('Some answers need a look.', true);
    if (firstBad) firstBad.focus();
    return;
  }
  resetTurnstile();
  if (result.kind === 'check') { setStatus('The spam check did not pass. Please wait for it to finish again, then press Send.', true); return; }
  if (result.kind === 'busy') { showFallback(data, 'Our form is busy right now, so your answers have not been sent.'); return; }
  showFallback(data, 'Our online form is not open yet, so your answers have not been sent.');
});

loadTurnstile();
