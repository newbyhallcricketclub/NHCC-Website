/**
 * Newby Hall CC - website enquiry forms (playing, juniors, Monthly Draw)
 *
 * Lives in Google Apps Script, signed in as the club Gmail. It emails each enquiry to the club
 * inbox, and pressing Reply goes to the person who sent it. It can't read the inbox, and it can
 * only ever send to TO. Set-up steps are in README.md, "Enquiry forms".
 */
const TO = 'newbyhallcricketclub@gmail.com';
const KINDS = ['Playing', 'Juniors', 'Monthly Draw'];
const DAILY_LIMIT = 30;   // leaves room in Gmail's daily limit for the Monthly Draw results email

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const req = JSON.parse(e.postData.contents);
    const f = req.fields || {};
    const email = String(f.Email || '').trim();
    if (KINDS.indexOf(req.kind) < 0 || !f.Name || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
      return reply_({ ok: false });
    }
    lock.waitLock(10000);
    const props = PropertiesService.getScriptProperties();
    const today = Utilities.formatDate(new Date(), 'Europe/London', 'yyyy-MM-dd');
    const sent = props.getProperty('day') === today ? Number(props.getProperty('sent')) : 0;
    if (sent >= DAILY_LIMIT) return reply_({ ok: false });

    const text = Object.keys(f).slice(0, 12).map(function (k) {
      return String(k).slice(0, 40) + ': ' + String(f[k]).slice(0, 2000);
    }).join('\n\n');
    const name = String(f.Name).replace(/[\r\n]+/g, ' ').slice(0, 60);
    MailApp.sendEmail(TO, 'Website: ' + req.kind + ' - ' + name, text, { name: 'Club website', replyTo: email });
    props.setProperties({ day: today, sent: String(sent + 1) });
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ ok: false });
  } finally {
    lock.releaseLock();
  }
}

/** Run this once from the editor to give the script permission to send email. */
function authorise() {
  Logger.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
