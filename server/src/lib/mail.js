import { config } from "../config.js";

// Sends one email through the provider set in MAIL_PROVIDER (resend or brevo),
// with MAIL_API_KEY and MAIL_FROM set on Render. Returns false when mail is not set up.
export const mailReady = () => Boolean(config.mail.provider && config.mail.apiKey && config.mail.from);

const parseFrom = (from) => {
  const m = /^(.*)<([^>]+)>\s*$/.exec(from);
  return m ? { name: m[1].trim().replace(/^"|"$/g, ""), email: m[2].trim() } : { email: from.trim() };
};

async function post(url, headers, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    const err = new Error(`Mail provider answered ${res.status}`);
    err.status = res.status;
    throw err;
  }
}

export async function sendMail({ to, subject, text, html, headers }) {
  if (!mailReady()) return false;
  const { provider, apiKey, from } = config.mail;
  if (provider === "resend") {
    await post("https://api.resend.com/emails", { Authorization: `Bearer ${apiKey}` }, { from, to: [to], subject, text, html, ...(headers ? { headers } : {}) });
  } else if (provider === "brevo") {
    await post("https://api.brevo.com/v3/smtp/email", { "api-key": apiKey, accept: "application/json" }, {
      sender: parseFrom(from), to: [{ email: to }], subject, textContent: text, htmlContent: html,
      ...(headers ? { headers } : {}),
    });
  } else {
    throw new Error(`Unknown MAIL_PROVIDER ${provider}`);
  }
  return true;
}
