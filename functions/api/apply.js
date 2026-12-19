// POST /api/apply: business listing applications from site/partners.html.
// Cloudflare Pages Function. It needs two settings in the Pages project (see docs/PARTNERS.md):
//   DB                    a D1 database binding (table in functions/schema.sql)
//   TURNSTILE_SECRET_KEY  an encrypted secret (never in this repository)
// Until both exist it answers 503 "not-configured", and the page offers email instead.
//
// Rules: check method, size and every field; verify Turnstile on the server; store in D1; answer JSON;
// set our own security headers (site/_headers does not apply to Functions); never log personal data.

export const MAX_BYTES = 16 * 1024;
export const PRIVACY_VERSION = '2026-12-19';   // date of the privacy policy the applicant agreed to
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export const TYPES = ['cafe', 'restaurant', 'hotel', 'guesthouse', 'rental-motorbike', 'rental-car', 'rental-offroad',
  'rental-bicycle', 'rest-stop', 'fuel', 'boat-pier', 'bus-station', 'clinic', 'other'];
export const PROVINCES = ['Banteay Meanchey', 'Battambang', 'Kampong Cham', 'Kampong Chhnang', 'Kampong Speu',
  'Kampong Thom', 'Kampot', 'Kandal', 'Kep', 'Koh Kong', 'Kratie', 'Mondulkiri', 'Oddar Meanchey', 'Pailin',
  'Phnom Penh', 'Preah Sihanouk', 'Preah Vihear', 'Prey Veng', 'Pursat', 'Ratanakiri', 'Siem Reap', 'Stung Treng',
  'Svay Rieng', 'Takeo', 'Tbong Khmum'];
export const INTERESTS = ['listing', 'featured', 'rest-stop', 'rental-referrals', 'tours'];

const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'X-Robots-Tag': 'noindex',
};

function reply(status, body, extra = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...HEADERS, ...extra } });
}

// Text fields: [name, required, min, max, multi-line]
const TEXT = [
  ['name', true, 2, 120, false],
  ['location', true, 3, 500, false],
  ['contactName', true, 2, 100, false],
  ['phone', false, 6, 40, false],
  ['telegram', false, 3, 80, false],
  ['email', false, 6, 254, false],
  ['website', false, 4, 300, false],
  ['offer', true, 10, 2000, true],
  ['languages', false, 2, 200, false],
];

function clean(value, multiLine) {
  if (typeof value !== 'string') return '';
  // drop control characters (keep new lines in long answers), squeeze spaces, trim
  let s = value.replace(/\r\n?/g, '\n').replace(multiLine ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, ' ');
  s = s.replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n');
  return s.trim();
}

/** Check an application. Returns { ok: true, value } or { ok: false, fields: { name: message } }. */
export function validate(input) {
  const data = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const value = {};
  const fields = {};
  for (const [key, required, min, max, multi] of TEXT) {
    const s = clean(data[key], multi);
    if (!s) { if (required) fields[key] = 'This is needed.'; value[key] = ''; continue; }
    if (s.length < min) fields[key] = `Please write at least ${min} characters.`;
    else if (s.length > max) fields[key] = `Please keep this under ${max} characters.`;
    value[key] = s;
  }
  value.type = TYPES.includes(data.type) ? data.type : '';
  if (!value.type) fields.type = 'Please choose a type from the list.';
  value.province = PROVINCES.includes(data.province) ? data.province : '';
  if (!value.province) fields.province = 'Please choose a province from the list.';

  if (value.phone && !/^[0-9+()\-. ]{6,40}$/.test(value.phone)) fields.phone = 'Use only numbers, spaces and +.';
  if (value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.email)) fields.email = 'Please enter an email address like name@example.com.';
  if (value.telegram && /\s/.test(value.telegram.replace(/^\+?[\d ]+$/, ''))) fields.telegram = 'Please enter one username or phone number.';
  if (value.website && (/\s/.test(value.website) || !/^(https?:\/\/)?[^\s/$.?#]+\.[^\s]{2,}$/i.test(value.website))) {
    fields.website = 'Please enter a web address, for example facebook.com/yourpage.';
  }
  if (!value.phone && !value.telegram && !value.email && !fields.phone && !fields.telegram && !fields.email) {
    fields.phone = 'Please give at least one way to reach you: phone or WhatsApp, Telegram, or email.';
  }

  const interests = Array.isArray(data.interests) ? data.interests : [];
  value.interests = [...new Set(interests.filter(i => INTERESTS.includes(i)))];

  if (data.consent !== true) fields.consent = 'Please tick this box so we can store your details.';
  return Object.keys(fields).length ? { ok: false, fields } : { ok: true, value };
}

/** Ask Cloudflare whether the Turnstile token is real. Never throws. */
export async function verifyTurnstile(token, secret, ip) {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  try {
    const form = new FormData();
    form.append('secret', secret);
    form.append('response', token);
    if (ip) form.append('remoteip', ip);
    const res = await fetch(SITEVERIFY, { method: 'POST', body: form });
    if (!res.ok) return false;
    const out = await res.json();
    return out.success === true && (!out.action || out.action === 'apply');
  } catch (e) {
    return false;
  }
}

async function readBody(request) {
  const declared = Number(request.headers.get('Content-Length') || 0);
  if (declared > MAX_BYTES) return { tooBig: true };
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BYTES) return { tooBig: true };
  try { return { json: JSON.parse(text) }; } catch (e) { return { bad: true }; }
}

export async function handleApply({ request, env }) {
  if (request.method !== 'POST') return reply(405, { ok: false, error: 'method' }, { Allow: 'POST' });

  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return reply(403, { ok: false, error: 'origin' });

  if (!env || !env.DB || !env.TURNSTILE_SECRET_KEY) return reply(503, { ok: false, error: 'not-configured' });

  if (!/^application\/json\b/i.test(request.headers.get('Content-Type') || '')) {
    return reply(415, { ok: false, error: 'content-type' });
  }
  const body = await readBody(request);
  if (body.tooBig) return reply(413, { ok: false, error: 'too-big' });
  if (body.bad || !body.json || typeof body.json !== 'object') return reply(400, { ok: false, error: 'bad-json' });
  const data = body.json;

  // Hidden "fax" field: people never see it, simple bots fill it in. Pretend it worked and keep nothing.
  if (typeof data.fax === 'string' && data.fax.trim()) return reply(200, { ok: true });

  const checked = validate(data);
  if (!checked.ok) return reply(400, { ok: false, error: 'invalid', fields: checked.fields });

  const human = await verifyTurnstile(data.token, env.TURNSTILE_SECRET_KEY, request.headers.get('CF-Connecting-IP'));
  if (!human) return reply(403, { ok: false, error: 'check-failed' });

  const v = checked.value;
  try {
    await env.DB.prepare(
      `INSERT INTO applications (business_name, business_type, province, location, contact_name, phone, telegram,
         email, website, offer, languages, interests, consent_at, privacy_version)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)`,
    ).bind(v.name, v.type, v.province, v.location, v.contactName, v.phone, v.telegram, v.email, v.website, v.offer,
      v.languages, v.interests.join(','), new Date().toISOString(), PRIVACY_VERSION).run();
  } catch (e) {
    console.error('apply: could not save an application (database error)');   // no personal data in logs
    return reply(500, { ok: false, error: 'storage' });
  }
  return reply(200, { ok: true });
}

export const onRequest = context => handleApply(context);
