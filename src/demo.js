import { EmailMessage } from 'cloudflare:email';
// POST /api/demo handler (called from src/worker.js)
// Emails a waitlist sign-up to Hasan, then a confirmation to the person (needs Workers Paid).
// Preferred: Cloudflare Email Routing via the SEND_EMAIL binding in wrangler.toml (no API key).
// Fallback: Resend (https://resend.com) if RESEND_API_KEY is set and no SEND_EMAIL binding exists.
//
// Set these in Cloudflare: Workers & Pages > full-plate-website > Settings > Variables and secrets
//   RESEND_API_KEY   (secret)  API key from Resend
//   DEMO_TO_EMAIL               where enquiries go, e.g. hasan@yourdomain
//   DEMO_FROM_EMAIL             a sender on a domain verified in Resend, e.g. "Full Plate <demo@fullplate.co.uk>"

function rawEmail({ from, to, replyTo, subject, body, domain }) {
  const b64 = (str) => btoa(String.fromCharCode(...new TextEncoder().encode(str)));
  return [
    `From: ${from}`, `To: ${to}`, `Reply-To: ${replyTo}`,
    `Subject: =?UTF-8?B?${b64(subject)}?=`,
    `Message-ID: <${crypto.randomUUID()}@${domain}>`,
    `Date: ${new Date().toUTCString()}`,
    'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '',
    b64(body.replace(/\r?\n/g, '\r\n')).replace(/.{76}/g, '$&\r\n'),
  ].join('\r\n');
}

const MAX = { name: 120, company: 160, email: 200, message: 2000 };

export async function onRequestPost({ request, env }) {
  const wantsJson = (request.headers.get('Accept') || '').includes('application/json');
  const reply = (ok, status, error) => wantsJson
    ? Response.json(ok ? { ok: true } : { ok: false, error }, { status })
    : Response.redirect(new URL(ok ? '/waitlist?sent=1' : '/waitlist?error=1', request.url).toString(), 303);

  let form;
  try { form = await request.formData(); }
  catch { return reply(false, 400, 'Please fill in the form and try again.'); }

  // Honeypot: bots fill the hidden "website" field. Pretend it worked.
  if ((form.get('website') || '').toString().trim() !== '') return reply(true, 200);

  const get = (k) => (form.get(k) || '').toString().trim();
  const data = {
    name: get('name').slice(0, MAX.name),
    company: get('company').slice(0, MAX.company),
    sites: parseInt(get('sites'), 10),
    email: get('email').slice(0, MAX.email),
    message: get('message').slice(0, MAX.message),
  };

  const emailOk = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(data.email);
  if (!data.name || !data.company || !emailOk || !Number.isFinite(data.sites) || data.sites < 1 || data.sites > 10000) {
    return reply(false, 422, 'Please fill in your name, company, number of sites and a valid email.');
  }

  const rowsText = [['Name', data.name], ['Company', data.company], ['Number of sites', data.sites], ['Email', data.email], ['Message', data.message || '(none)']]
    .map(([k, v]) => `${k}: ${v}`).join('\n');
  const subjectText = `Waitlist: ${data.company} (${data.sites} site${data.sites === 1 ? '' : 's'})`.replace(/[\r\n]/g, ' ');

  // Cloudflare Email Sending (send_email bindings in wrangler.toml)
  if (env.SEND_EMAIL && env.WAITLIST_TO && env.WAITLIST_FROM) {
    const domain = env.WAITLIST_FROM.split('@')[1];
    try {
      await env.SEND_EMAIL.send(new EmailMessage(env.WAITLIST_FROM, env.WAITLIST_TO, rawEmail({
        from: `Full Plate waitlist <${env.WAITLIST_FROM}>`, to: env.WAITLIST_TO, replyTo: data.email,
        subject: subjectText, body: `New waitlist sign-up\n\n${rowsText}\n`, domain,
      })));
    } catch (err) {
      console.error('Waitlist notification send failed', err && err.message);
      return reply(false, 502, 'Something went wrong sending your details. Please try again.');
    }

    // Confirmation to the person who signed up. A failure here is logged, not shown to them.
    if (env.SEND_CONFIRM) {
      const first = data.name.split(/\s+/)[0].replace(/[\r\n]/g, '');
      const body = [
        `Hi ${first},`, '',
        'Thanks for joining the Full Plate waitlist.', '',
        'As a waitlist member, you can get our founding price: £149 a site per month for your first 6 months, then the standard £249, with free setup. Founding places are limited.', '',
        'Before launch, we\'ll be in touch to arrange a short call, learn about your sites and get you set up.', '',
        'Any questions in the meantime? Just reply to this email.', '',
        'Hasan', 'Founder, Full Plate', 'fullplate.uk', '',
      ].join('\n');
      try {
        await env.SEND_CONFIRM.send(new EmailMessage(env.WAITLIST_FROM, data.email, rawEmail({
          from: `Hasan at Full Plate <${env.WAITLIST_FROM}>`, to: data.email, replyTo: env.WAITLIST_TO,
          subject: "You're on the Full Plate waitlist", body, domain,
        })));
      } catch (err) {
        console.error('Waitlist confirmation send failed', err && err.message);
      }
    }
    return reply(true, 200);
  }

  if (!env.RESEND_API_KEY || !env.DEMO_TO_EMAIL || !env.DEMO_FROM_EMAIL) {
    console.error('Demo form: RESEND_API_KEY, DEMO_TO_EMAIL or DEMO_FROM_EMAIL is not set');
    return reply(false, 503, 'Our form isn’t set up yet. Please try again later.');
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rows = [['Name', data.name], ['Company', data.company], ['Number of sites', data.sites], ['Email', data.email], ['Message', data.message || '(none)']];
  const html = `<h2 style="font-family:sans-serif">New waitlist sign-up</h2><table style="font-family:sans-serif;font-size:15px;border-collapse:collapse">${
    rows.map(([k, v]) => `<tr><td style="padding:6px 16px 6px 0;color:#5C5870;vertical-align:top">${k}</td><td style="padding:6px 0;white-space:pre-wrap">${esc(v)}</td></tr>`).join('')
  }</table>`;
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.DEMO_FROM_EMAIL,
      to: env.DEMO_TO_EMAIL.split(',').map((s) => s.trim()),
      reply_to: data.email,
      subject: `Waitlist:  ${data.company} (${data.sites} site${data.sites === 1 ? '' : 's'})`.replace(/[\r\n]/g, ' '),
      html, text,
    }),
  });

  if (!res.ok) {
    console.error('Resend error', res.status, await res.text());
    return reply(false, 502, 'Something went wrong sending your details. Please try again.');
  }
  return reply(true, 200);
}

