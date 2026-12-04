// Sends OnlyFriends Water-Glass update emails from support.onlyfriends@gmail.com
// to all confirmed Supabase Auth users (or a single TEST_EMAIL when testing).
// Never logs user email addresses so GitHub Actions logs stay privacy-safe.
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';

const {
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  GMAIL_APP_PASSWORD,
  RELEASE_VERSION = 'v1.1.1',
  RELEASE_BODY = '',
  TEST_EMAIL = '',
} = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !GMAIL_APP_PASSWORD) {
  console.error('Missing required secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, or GMAIL_APP_PASSWORD.');
  process.exit(1);
}

const FROM_EMAIL = 'support.onlyfriends@gmail.com';
const DOWNLOAD_URL = 'https://hammad-ahmed.com/onlyfriends?download=1';

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractHighlights(body) {
  const lines = String(body || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^[-*•]\s+/.test(l))
    .map((l) => l.replace(/^[-*•]\s+/, '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1'))
    .slice(0, 5);

  if (lines.length > 0) return lines;
  return [
    'Brand-new Water-Glass design and bright Sky-Blue app icon',
    'Nearby search radius extended up to 10 km',
    'Smoother auto-scrolling real-time chat',
    'Preview of the upcoming Confession feature (coming soon)',
  ];
}

function buildHtml(version, highlights) {
  const listHtml = highlights.map((h) => `• ${escapeHtml(h)}`).join('<br />');
  const v = escapeHtml(version);

  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background-color:#F3F6FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1A0A0A;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F3F6FA;padding:36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:460px;background-color:#FFFFFF;border-radius:24px;border:1px solid #DCE0E6;overflow:hidden;">
            <tr>
              <td align="center" style="background-color:#8ACFF0;background-image:linear-gradient(155deg,#9BD9F5 0%,#8ACFF0 55%,#CBEAF9 100%);padding:28px 24px 24px;">
                <div style="font-size:24px;font-weight:700;letter-spacing:-0.4px;color:#1A0A0A;">OnlyFriends</div>
                <div style="font-size:13px;color:#1A0A0A;opacity:0.8;margin-top:3px;">Find people nearby, privately.</div>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 28px 30px;">
                <div style="text-align:center;">
                  <span style="display:inline-block;background-color:#E3F3FA;color:#106683;font-size:11px;font-weight:700;letter-spacing:0.8px;padding:6px 14px;border-radius:999px;">
                    APP UPDATE · ${v.toUpperCase()}
                  </span>
                  <h1 style="margin:16px 0 10px;font-size:22px;line-height:28px;font-weight:700;color:#1A0A0A;letter-spacing:-0.25px;">
                    OnlyFriends ${v} is now live
                  </h1>
                  <p style="margin:0 0 20px;font-size:14px;line-height:21px;color:#594E4D;">
                    A new version of OnlyFriends is ready. Download the update to get the latest design and improvements.
                  </p>
                </div>

                <div style="background-color:#F3F6FA;border-radius:16px;padding:16px 18px;margin-bottom:24px;font-size:14px;line-height:22px;color:#1A0A0A;">
                  <strong>What's new:</strong><br />
                  ${listHtml}
                </div>

                <div style="text-align:center;">
                  <a href="${DOWNLOAD_URL}" style="display:inline-block;background-color:#106683;background-image:linear-gradient(180deg,#167A9C 0%,#106683 100%);color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:700;padding:15px 28px;border-radius:999px;">
                    Download OnlyFriends ${v}
                  </a>
                </div>

                <p style="margin:20px 0 0;font-size:12px;line-height:18px;color:#594E4D;text-align:center;">
                  Install the new APK directly over your current app — your account, profile, and chats stay safe.
                </p>
              </td>
            </tr>
          </table>
          <p style="margin:18px 0 0;max-width:380px;font-size:12px;line-height:18px;color:#948B8A;text-align:center;">
            Need help? Reply to this email (${FROM_EMAIL}).<br />
            OnlyFriends · https://hammad-ahmed.com/onlyfriends
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function fetchConfirmedEmails() {
  const key = SUPABASE_SERVICE_ROLE_KEY.trim();
  if (key.startsWith('sb_publishable_')) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is set to the publishable key. Replace it with your Secret key (sb_secret_...) or legacy service_role JWT.');
  }

  const supabase = createClient(SUPABASE_URL.trim(), key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const emails = new Set();
  let page = 1;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) {
      throw new Error(`Supabase Admin API error (${error.status || 'unknown'}): ${error.message}`);
    }
    const users = data?.users || [];
    for (const u of users) {
      if (u.email && u.email_confirmed_at) {
        emails.add(u.email.trim().toLowerCase());
      }
    }
    if (users.length < 1000) break;
    page++;
  }

  return [...emails];
}

async function main() {
  const recipients = TEST_EMAIL.trim() ? [TEST_EMAIL.trim()] : await fetchConfirmedEmails();
  console.log(
    TEST_EMAIL.trim()
      ? `Running in test mode for 1 recipient (${RELEASE_VERSION}).`
      : `Found ${recipients.length} confirmed user(s) to notify for ${RELEASE_VERSION}.`
  );

  if (recipients.length === 0) {
    console.log('No recipients found. Exiting.');
    return;
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: FROM_EMAIL, pass: GMAIL_APP_PASSWORD },
  });

  const highlights = extractHighlights(RELEASE_BODY);
  const html = buildHtml(RELEASE_VERSION, highlights);
  const subject = `OnlyFriends ${RELEASE_VERSION} is here — download the updated app`;

  let sent = 0;
  let failed = 0;

  for (let i = 0; i < recipients.length; i++) {
    try {
      await transporter.sendMail({
        from: `OnlyFriends <${FROM_EMAIL}>`,
        replyTo: FROM_EMAIL,
        to: recipients[i],
        subject,
        html,
      });
      sent++;
    } catch (err) {
      failed++;
      console.error(`Failed recipient #${i + 1}: ${err.code || err.message}`);
    }
    if (i < recipients.length - 1) {
      await new Promise((r) => setTimeout(r, 1200));
    }
  }

  console.log(`Finished sending: ${sent} sent, ${failed} failed.`);
  if (sent === 0 && failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
