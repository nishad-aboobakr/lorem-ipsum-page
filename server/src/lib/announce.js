import { config } from "../config.js";
import { dbReady } from "../db.js";
import { Guide } from "../models/Guide.js";
import { User } from "../models/User.js";
import { mailReady, sendMail } from "./mail.js";
import { newGuideEmail } from "./mail-templates.js";
import { unsubscribeUrl } from "./signing.js";

// Emails members once about each newly published guide.
//
// Guides are published from the admin dashboard and also by scripts that write to the database
// directly, so this listens to the database itself (a MongoDB change stream): the moment any guide
// becomes published, it sends. Nothing is checked on a timer. It also looks once when the server
// starts, for guides published while it was down. Each guide is claimed with one atomic update, so
// it is announced at most once, and editing, unpublishing or publishing it again never sends another.
//
// Who gets it: active members with a confirmed email who turned new-guide emails on.
// Nobody is on by default, existing accounts included.

const RECENT_MS = 3 * 24 * 60 * 60 * 1000; // never announce a guide first published more than 3 days ago
const STALE_MS = 30 * 60 * 1000; // a send that stopped this long ago (a restart) is carried on
const BATCH = 200;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MODES = new Set(["off", "log", "test", "on"]);

export function announceSettings() {
  const { mode, testTo, since } = config.newGuideEmails;
  const problems = [];
  if (!MODES.has(mode)) problems.push(`NEW_GUIDE_EMAILS must be off, log, test or on (it is "${mode}")`);
  if (mode !== "off" && (!since || Number.isNaN(since.getTime()))) problems.push("NEW_GUIDE_EMAILS_SINCE must be set to an ISO time");
  if (mode === "test" && !testTo) problems.push("NEW_GUIDE_EMAILS_TEST_TO must be set in test mode");
  if ((mode === "test" || mode === "on") && !mailReady()) problems.push("mail is not set up");
  return { mode, problems };
}

/** The members to mail, in _id order after `afterId`. */
function recipientFilter(afterId) {
  const filter = {
    "emailPrefs.newGuides": true,
    status: "active",
    emailVerified: { $ne: false },
  };
  if (afterId) filter._id = { $gt: afterId };
  return filter;
}

/** Guides that should be announced now: published, recent, after the start time, and not yet claimed. */
function dueFilter(now, mode) {
  const { since } = config.newGuideEmails;
  const after = new Date(Math.max(since.getTime(), now - RECENT_MS));
  const unclaimed = mode === "on"
    ? { $or: [{ "announce.state": null }, { "announce.state": "sent", "announce.mode": { $in: ["log", "test"] } }] }
    : { "announce.state": null };
  return { status: "published", publishedAt: { $gte: after, $lte: new Date(now) }, ...unclaimed };
}

async function claimNext(now, mode) {
  // A guide that is claimed fresh, or one whose send stopped part-way (the server restarted).
  const fresh = await Guide.findOneAndUpdate(
    dueFilter(now, mode),
    { $set: { "announce.state": "sending", "announce.mode": mode, "announce.startedAt": new Date(now), "announce.sent": 0, "announce.failed": 0, "announce.lastUserId": null } },
    { returnDocument: "after", sort: { publishedAt: 1 }, timestamps: false },
  );
  if (fresh) return fresh;
  return Guide.findOneAndUpdate(
    { status: "published", "announce.state": "sending", "announce.mode": mode, "announce.startedAt": { $lt: new Date(now - STALE_MS) } },
    { $set: { "announce.startedAt": new Date(now) } },
    { returnDocument: "after", timestamps: false },
  );
}

async function deliver({ to, mail }) {
  try {
    await sendMail({ to, ...mail });
  } catch (err) {
    // The provider's rate limit: wait a little and try once more.
    if (err.status !== 429) throw err;
    await sleep(2000);
    await sendMail({ to, ...mail });
  }
}

function mailFor(user, guide) {
  const unsubscribe = unsubscribeUrl(user._id);
  const mail = newGuideEmail({
    name: user.name,
    guide,
    link: `${config.appUrl}/guides/${encodeURIComponent(guide.slug)}`,
    unsubscribe,
  });
  // RFC 8058 one-click unsubscribe, which Gmail and Yahoo show as an Unsubscribe button.
  mail.headers = { "List-Unsubscribe": `<${unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
  return mail;
}

/** Mails everyone for one claimed guide, carrying on from lastUserId. */
async function announceGuide(guide, mode) {
  const { gapMs, testTo } = config.newGuideEmails;
  let { sent = 0, failed = 0, lastUserId = null } = guide.announce || {};

  // A stand-in member for log and test mode, so no real member's name or unsubscribe link is used.
  const standIn = { _id: "000000000000000000000000", name: "there" };
  if (mode === "log") {
    sent = await User.countDocuments(recipientFilter(null));
    const mail = mailFor(standIn, guide);
    console.log(`new-guide email (log only, nothing sent) for ${guide.slug}: would go to ${sent} members\nSubject: ${mail.subject}\n${mail.text}`);
  } else if (mode === "test") {
    try { await deliver({ to: testTo, mail: mailFor(standIn, guide) }); sent = 1; } catch (err) { failed = 1; console.error(`new-guide test email failed: ${err.message}`); }
  } else {
    for (;;) {
      const users = await User.find(recipientFilter(lastUserId), { name: 1, email: 1 }).sort({ _id: 1 }).limit(BATCH);
      if (!users.length) break;
      for (const user of users) {
        try {
          await deliver({ to: user.email, mail: mailFor(user, guide) });
          sent += 1;
        } catch (err) {
          failed += 1;
          console.error(`new-guide email failed for one member: ${err.message}`);
        }
        lastUserId = user._id;
        await Guide.updateOne({ _id: guide._id }, { $set: { "announce.lastUserId": lastUserId, "announce.sent": sent, "announce.failed": failed } }, { timestamps: false });
        await sleep(gapMs);
      }
    }
  }
  await Guide.updateOne(
    { _id: guide._id },
    { $set: { "announce.state": "sent", "announce.finishedAt": new Date(), "announce.sent": sent, "announce.failed": failed } },
    { timestamps: false },
  );
  console.log(`new-guide email for ${guide.slug} done (${mode}): sent=${sent} failed=${failed}`);
}

let running = false;
let again = false;

/** One pass: announces every guide that is due. Safe to call at any time and from anywhere. */
export async function announceDueGuides(now = Date.now()) {
  const { mode, problems } = announceSettings();
  if (mode === "off" || problems.length || !dbReady()) return;
  // A publish that comes in during a pass gets its own pass right after.
  if (running) { again = true; return; }
  running = true;
  try {
    do {
      again = false;
      for (let guide = await claimNext(now, mode); guide; guide = await claimNext(Date.now(), mode)) {
        await announceGuide(guide, mode);
      }
      now = Date.now();
    } while (again);
  } catch (err) {
    console.error(`new-guide emails stopped: ${err.message}`);
  } finally {
    running = false;
  }
}

// Only events where a guide is published: a new published guide, or an update that sets status to published.
const PUBLISHED_EVENTS = [{
  $match: {
    $or: [
      { operationType: { $in: ["insert", "replace"] }, "fullDocument.status": "published" },
      { operationType: "update", "updateDescription.updatedFields.status": "published" },
    ],
  },
}];

let stream = null;
let retryMs = 30 * 1000;

function watchPublishes() {
  try {
    stream = Guide.watch(PUBLISHED_EVENTS);
  } catch (err) {
    return reopenLater(err);
  }
  stream.on("change", () => {
    retryMs = 30 * 1000;
    announceDueGuides();
  });
  stream.on("error", (err) => reopenLater(err));
}

function reopenLater(err) {
  console.error(`new-guide emails: lost the publish listener (${err.message}); trying again in ${Math.round(retryMs / 1000)} s`);
  try { stream?.removeAllListeners(); stream?.close().catch(() => {}); } catch { /* already closed */ }
  stream = null;
  setTimeout(() => {
    watchPublishes();
    announceDueGuides(); // anything published while it wasn't listening
  }, retryMs).unref();
  retryMs = Math.min(retryMs * 2, 30 * 60 * 1000);
}

/** Starts listening for publishes once the database is connected. Logs once why it is off, if it is. */
export function startAnnouncer() {
  const { mode, problems } = announceSettings();
  if (mode === "off") return console.log("new-guide emails: off");
  if (problems.length) return console.warn(`new-guide emails: off, ${problems.join("; ")}`);
  console.log(`new-guide emails: ${mode}, guides first published after ${config.newGuideEmails.since.toISOString()}`);
  watchPublishes();
  announceDueGuides(); // guides published while the server was down
}
