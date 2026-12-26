import { config } from "../config.js";

// Branded email layout. Table-based with inline styles so it holds up in Gmail,
// Outlook, Apple Mail and phone mail apps.

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const BRAND = "#e11d2e";

function button(href, label) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px">
  <tr><td align="center" bgcolor="${BRAND}" style="border-radius:10px">
    <a href="${esc(href)}" target="_blank" style="display:inline-block;padding:14px 28px;font:600 15px/1 ${FONT};color:#ffffff;text-decoration:none;border-radius:10px">${esc(label)}</a>
  </td></tr></table>`;
}

/**
 * layout({ preheader, heading, paragraphs, action: { href, label }, note, reason })
 * paragraphs and note are plain text; everything is escaped here.
 */
export function layout({ preheader = "", heading, paragraphs = [], code, action, note, reason, unsubscribe }) {
  const app = config.appUrl;
  const host = app.replace(/^https?:\/\//, "");
  const body = paragraphs.map((p) => `<p style="margin:0 0 16px;font:400 15px/1.6 ${FONT};color:#475467">${esc(p)}</p>`).join("");
  const codeHtml = code
    ? `<div style="margin:8px 0 8px;padding:18px 0;border:1px solid #eaecf0;border-radius:12px;background:#f9fafb;text-align:center;font:700 32px/1 ${FONT};letter-spacing:.3em;color:#101828">${esc(code)}</div>`
    : "";
  const cta = action ? button(action.href, action.label) : "";
  const fallback = action
    ? `<p style="margin:20px 0 0;font:400 13px/1.6 ${FONT};color:#667085">Button not working? Copy this link into your browser:<br><a href="${esc(action.href)}" style="color:${BRAND};word-break:break-all">${esc(action.href)}</a></p>`
    : "";
  const noteHtml = note
    ? `<tr><td class="px" style="padding:0 40px 32px"><div style="border-top:1px solid #eaecf0;padding-top:20px;font:400 13px/1.6 ${FONT};color:#667085">${esc(note)}</div></td></tr>`
    : "";

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(heading)}</title><style>@media (max-width:480px){.px{padding-left:24px!important;padding-right:24px!important}.pt{padding-top:28px!important}h1{font-size:22px!important}}</style></head>
<body style="margin:0;padding:0;background:#f4f5f7;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(preheader)}&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f5f7">
<tr><td align="center" style="padding:32px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
    <tr><td style="padding:0 4px 20px">
      <a href="${esc(app)}" target="_blank" style="text-decoration:none">
        <img src="${esc(app)}/apple-touch-icon.png" width="32" height="32" alt="" style="vertical-align:middle;border:0;border-radius:8px">
        <span style="vertical-align:middle;margin-left:8px;font:800 18px/1 ${FONT};letter-spacing:-.02em;color:#101828">copycat<span style="color:${BRAND}">.video</span></span>
      </a>
    </td></tr>
    <tr><td bgcolor="#ffffff" style="border:1px solid #eaecf0;border-radius:16px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td style="height:4px;line-height:4px;font-size:0;background:${BRAND};border-radius:16px 16px 0 0">&nbsp;</td></tr>
        <tr><td class="px pt" style="padding:36px 40px 8px">
          <h1 style="margin:0 0 16px;font:800 24px/1.25 ${FONT};letter-spacing:-.02em;color:#101828">${esc(heading)}</h1>
          ${body}${codeHtml}${cta}${fallback}
        </td></tr>
        <tr><td style="height:28px;line-height:28px;font-size:0">&nbsp;</td></tr>
        ${noteHtml}
      </table>
    </td></tr>
    <tr><td style="padding:24px 8px 0;font:400 12px/1.6 ${FONT};color:#98a2b3;text-align:center">
      ${reason ? `${esc(reason)}<br>` : ""}
      ${unsubscribe ? `<a href="${esc(unsubscribe)}" style="color:#667085;text-decoration:underline">Unsubscribe from new-guide emails</a><br>` : ""}
      <a href="${esc(app)}" style="color:#667085;text-decoration:none">${esc(host)}</a>
      &nbsp;·&nbsp;<a href="${esc(app)}/privacy" style="color:#667085;text-decoration:none">Privacy</a>
      &nbsp;·&nbsp;<a href="${esc(app)}/terms" style="color:#667085;text-decoration:none">Terms</a><br>
      © ${new Date().getFullYear()} copycat.video
    </td></tr>
  </table>
</td></tr>
</table>
</body></html>`;
}

/** Plain-text twin for mail apps that don't show HTML. */
export function plain({ heading, paragraphs = [], code, action, note, reason, unsubscribe }) {
  const parts = [heading, "", ...paragraphs.flatMap((p) => [p, ""])];
  if (code) parts.push(code, "");
  if (action) parts.push(`${action.label}: ${action.href}`, "");
  if (note) parts.push(note, "");
  parts.push("—", "copycat.video");
  if (reason) parts.push(reason);
  if (unsubscribe) parts.push(`Unsubscribe: ${unsubscribe}`);
  return parts.join("\n");
}

export function resetPasswordEmail({ name, link, minutes }) {
  const first = String(name || "").trim().split(/\s+/)[0] || "there";
  const content = {
    preheader: `Your reset link works for ${minutes} minutes.`,
    heading: "Reset your password",
    paragraphs: [
      `Hi ${first},`,
      `We got a request to reset the password for your copycat.video account. Tap the button below to choose a new one. The link works for ${minutes} minutes and can be used once.`,
    ],
    action: { href: link, label: "Set a new password" },
    note: "Didn't ask for this? You can ignore this email. Your password stays the same until you use the link.",
    reason: "You're getting this because a password reset was requested for your account.",
  };
  return {
    subject: "Reset your copycat.video password",
    html: layout(content),
    text: plain(content),
  };
}

export function verifyEmail({ name, link, hours }) {
  const first = String(name || "").trim().split(/\s+/)[0] || "there";
  const content = {
    preheader: "Confirm your email to finish setting up your account.",
    heading: "Confirm your email",
    paragraphs: [
      `Hi ${first},`,
      `Thanks for joining copycat.video. Tap the button below to confirm this is your email and finish creating your account. The link works for ${hours} hours.`,
    ],
    action: { href: link, label: "Confirm my email" },
    note: "Didn't sign up? You can ignore this email and nothing will happen.",
    reason: "You're getting this because this email was used to create a copycat.video account.",
  };
  return {
    subject: "Confirm your email for copycat.video",
    html: layout(content),
    text: plain(content),
  };
}

export function accountExistsEmail({ name }) {
  const first = String(name || "").trim().split(/\s+/)[0] || "there";
  const app = config.appUrl;
  const content = {
    preheader: "You already have an account with this email.",
    heading: "You already have an account",
    paragraphs: [
      `Hi ${first},`,
      "Someone just tried to create a new copycat.video account with this email. You already have one, so nothing was changed.",
      "If that was you, open the site and tap Sign in at the top. If you've forgotten your password, choose \"Forgot password?\" there.",
    ],
    action: { href: app, label: "Go to copycat.video" },
    note: "Wasn't you? You can ignore this email. Your account and password stay the same.",
    reason: "You're getting this because this email was used on the copycat.video sign-up form.",
  };
  return {
    subject: "You already have a copycat.video account",
    html: layout(content),
    text: plain(content),
  };
}

export function signinCodeEmail({ name, code, minutes }) {
  const first = String(name || "").trim().split(/\s+/)[0] || "there";
  const content = {
    preheader: `Your admin sign-in code works for ${minutes} minutes.`,
    heading: "Your sign-in code",
    paragraphs: [
      `Hi ${first},`,
      `Enter this code on copycat.video to finish signing in to your admin account. It works for ${minutes} minutes and can be used once.`,
    ],
    code,
    note: "Didn't just sign in? Someone has your password. Reset it from the sign-in form now; without this code they can't get in.",
    reason: "You're getting this because someone signed in to your admin account with the right password.",
  };
  return {
    subject: `${code} is your copycat.video sign-in code`,
    html: layout(content),
    text: plain(content),
  };
}

/** Sent once per guide to members who turned on new-guide emails. */
export function newGuideEmail({ name, guide, link, unsubscribe }) {
  const first = String(name || "").trim().split(/\s+/)[0] || "there";
  const paragraphs = [`Hi ${first},`, "A new guide just went live on copycat.video."];
  if (guide.summary) paragraphs.push(guide.summary);
  if (guide.freeNote) paragraphs.push(`What's free: ${guide.freeNote}`);
  const content = {
    preheader: guide.summary || "A new step-by-step guide is up on copycat.video.",
    heading: guide.title,
    paragraphs,
    action: { href: link, label: "Open the guide" },
    reason: "You're getting this because you turned on new-guide emails on copycat.video.",
    unsubscribe,
  };
  return {
    subject: `New guide: ${guide.title}`,
    html: layout(content),
    text: plain(content),
  };
}
