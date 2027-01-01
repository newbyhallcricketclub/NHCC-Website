# Newby Hall Cricket Club website

The club's website: a single page (`index.html`) with its styles in `css/site.css` and a few small scripts in `js/site.js`. There is no build step. Edit the files on GitHub and the site updates when the change is published.

## What's where

| Folder or file | What it holds |
| --- | --- |
| `index.html` | All the words on the page. Each section starts with a comment such as `<!-- ===== PLAY ===== -->` |
| `privacy.html` | The privacy notice, linked from the footer, the Contact section and the safeguarding form |
| `css/site.css` | Colours, fonts and layout. Club colours are at the top |
| `js/site.js` | Mobile menu, copy-email button, fixtures feed, safeguarding panel and form |
| `scripts/update_matches.py` | Fetches fixtures and results from Play-Cricket (run by the workflow below) |
| `data/matches.json` | The latest fixtures and results, written by that script |
| `data/whats-on.json` | The What's on strip (see below) |
| `scripts/enquiry_form.gs` | Emails the enquiry forms to the club Gmail (a copy of the Google Apps Script) |
| `images/` | Photos (each in two sizes), crest, sponsor logo and the picture used when the site is shared |
| `fonts/` | Montserrat and Anton, the fonts used on the club's social media graphics (free to use under the OFL licence) |
| `screen/` | The clubhouse TV on match days (see below). Not linked from the website |

## Jobs each year

- **Each winter:** add the winter nets dates to the Training part of the Play section.
- **Each spring:** check the divisions in the Play section, the fees and the training text. Take the winter nets dates down after the last session (18 April in 2027).
- **When the committee changes:** update the committee list in the Contact section.
- **Each December:** read through the privacy notice and update the date at the top. Update it sooner if the club starts using a new app or service that holds people's details. If you ever add analytics, embedded maps, videos or social feeds to the site, check first whether they need a cookie banner.
- **When sponsors change:** put the logo in `images/` and copy the example block in the sponsor row (Sponsors section of `index.html`). The main sponsor stays first and shows larger. Ask sponsors for a high-resolution PNG or SVG logo so it stays sharp.
- **Juniors:** update the dates, price and "What parents ask" in the Juniors section, and the What's on strip, once All Stars and Dynamos are confirmed.
- **Monthly Draw:** the example prizes are the worked example from the lottery rules. Update them only if the rules change.

## What's on

The strip under the front page numbers comes from `data/whats-on.json` and shows the first three items. Each one disappears by itself after its `until` date, and the strip hides when nothing is left. To add something, copy an existing block, keep the commas between blocks and put the soonest first.

## Enquiry forms

The playing, juniors and Monthly Draw forms are emailed to the club Gmail by a Google Apps Script called "Website enquiries", connected in January 2027. If `ENQUIRY_URL` in `js/site.js` is ever emptied, they open the visitor's own email app with their answers filled in instead.

**How it was set up (to do it again, or to replace the script).** If you only change the script, use **Deploy > Manage deployments > Edit > New version**, which keeps the same address.

1. Signed in as the club Gmail, go to script.google.com and press **New project**. Name it "Website enquiries".
2. Replace what's there with the contents of `scripts/enquiry_form.gs` and save.
3. Choose `authorise` in the menu at the top, press **Run** and allow it to send email.
4. Press **Deploy > New deployment > Web app**. Set "Execute as" to **Me** and "Who has access" to **Anyone**, then deploy.
5. Copy the web app address and put it between the quotes of `ENQUIRY_URL` in `js/site.js`. It isn't a secret.
6. Send a TEST from each form on the live site.

It sends at most 30 a day, so a burst of spam can't use up the Gmail allowance the Monthly Draw results email needs. Delete enquiries after 12 months, as the privacy notice says.

Don't send these forms through the safeguarding Formspree account: that one is only for the safeguarding officers.

## Monthly Draw winners

The latest winners come from the socials bot's approved results (`week.json` on the `screen-data` branch), as first name and initial. If they can't be loaded, the worked example shows instead.

## Visitor numbers

Cloudflare Web Analytics counts visits without cookies. To see them, sign in to Cloudflare with the club Gmail and open **Web Analytics**. The code is at the end of `js/site.js`.

## Safeguarding form

The form sends messages through [Formspree](https://formspree.io) (form ID `xyejkypn`, set in `index.html`) to the inbox set as the form's email, which forwards them to the Club Safeguarding Officers with Gmail filters. Their own addresses never appear on the website. The subject line is "Safeguarding message from the club website", and replying goes straight to the person who wrote in.

- **Free plan:** 50 messages a month. The dashboard shows the last 30 days, but Formspree keeps older messages until they are deleted, so the safeguarding officers should delete each one from the dashboard once it has reached their inbox.
- **Who can read them:** anyone with the Formspree login, or with the mailbox that can reset its password. Keep both to the safeguarding officers.
- **Changing who receives them:** in Formspree, open the form's Workflow panel and pick a different target email (link and verify the new address on the account first). Or change the Gmail forwarding filters.
- **Settings:** leave Formspree's reCAPTCHA off (the page sends the form in the background, which it doesn't support) and keep spam filtering on. If you restrict the form to a domain, use the address the site is live at.
- **Testing:** send a message starting with TEST from the live site and check it arrives. The private preview on Claude can't send forms.

## Club documents

The PDFs in `documents/` are listed at the end of the Contact section, and some are linked from the page (the safeguarding policy, the Open to All policy and the data protection statement).

- **To update one:** save the new version as a PDF with the same file name and upload it to `documents/`, replacing the old one. Change the date shown next to it in the Contact section of `index.html`.
- **Before uploading:** take out personal phone numbers, personal email addresses, photos of people and handwritten signatures. The versions here had those removed in December 2026; the signed originals stay with the club.

## Fixtures and results feed

The Matches section always links to Play-Cricket. When `data/matches.json` has matches in it, the page also shows the next four fixtures and the last four results (senior teams only).

The file is updated by the **Update fixtures and results** workflow (`.github/workflows/matches.yml`, which runs `scripts/update_matches.py`). It checks Play-Cricket on Sunday afternoons (two API calls) from April to September, and on the first Sunday of the month from October to March. It saves the file only when something has changed, plus once a month so GitHub keeps the schedule switched on. Midweek results appear the following Sunday. This repository is public, so the workflow uses none of the club's free GitHub Actions minutes.

**One-off setup:** on GitHub, open this repository, go to **Settings > Secrets and variables > Actions > New repository secret**, name it `PLAY_CRICKET_API_TOKEN` and paste in the ECB API key (the same key the socials automation uses; secrets can't be copied between repositories). Then open the **Actions** tab, choose **Update fixtures and results** and press **Run workflow** to check it works.

The format of the file:

```json
{
  "updated": "2027-05-02T08:00:00Z",
  "fixtures": [
    { "date": "2027-05-08", "time": "13:00", "team": "1st XI", "opponent": "Example CC", "home": true, "competition": "Nidderdale League Division 4" }
  ],
  "results": [
    { "date": "2027-05-01", "team": "2nd XI", "opponent": "Example CC", "summary": "Newby Hall won by 5 wickets", "url": "https://newbyhall.play-cricket.com/website/results/123456" }
  ]
}
```

Fixtures dated before today are hidden automatically. If the file is missing or empty, the section shows the Play-Cricket buttons on their own.

## Clubhouse screen

`screen/` is the page the Mac mini in the clubhouse shows on match days, at newbyhallcricketclub.com/screen. It loops through a set of slides: welcome, today's teams, juniors, Monthly Draw, main sponsor, match sponsor and all sponsors.

- **What changes by itself:** team sheets, dated sponsors and draw results. The socials bot (the `nhcc-socials` repository) writes them to this repository's `screen-data` branch. Don't edit or delete that branch, and don't merge it.
- **When sponsors change:** put the logo in `screen/img/` and edit `screen/sponsors.json`. `lead` is the main and shirt sponsors, and `sponsors` is everyone else (12 fit neatly). The large main sponsor slide is in `screen/index.html`.
- **To check it:** open `/screen/?demo` for made-up teams with buttons to step through, or `/screen/?date=2027-05-08` to see what's lined up for a day.
- **If the wifi is down:** the Mac mini shows the last version it had (`screen/sw.js` does this).

## Photos

Photos have their location and camera details removed. To add one, save it at 1600 and 800 pixels wide (for example `images/new-photo-1600.jpg` and `images/new-photo-800.jpg`) and copy the markup of an existing photo in `index.html`.

## Hosting

The site is plain files, so it can be hosted free on GitHub Pages or Cloudflare Pages. When it goes live, point newbyhallcricketclub.com at the host in GoDaddy's DNS settings, then cancel the Wix plan before it renews.
