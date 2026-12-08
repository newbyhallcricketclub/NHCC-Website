# Newby Hall Cricket Club website

The club's website: a single page (`index.html`) with its styles in `css/site.css` and a few small scripts in `js/site.js`. There is no build step. Edit the files on GitHub and the site updates when the change is published.

## What's where

| Folder or file | What it holds |
| --- | --- |
| `index.html` | All the words on the page. Each section starts with a comment such as `<!-- ===== PLAY ===== -->` |
| `css/site.css` | Colours, fonts and layout. Club colours are at the top |
| `js/site.js` | Mobile menu, copy-email button, fixtures feed, safeguarding panel and form |
| `scripts/update_matches.py` | Fetches fixtures and results from Play-Cricket (run by the workflow below) |
| `data/matches.json` | The latest fixtures and results, written by that script |
| `images/` | Photos (each in two sizes), crest, sponsor logo and the picture used when the site is shared |
| `fonts/` | Montserrat, the font used on the club's social media graphics (free to use under the OFL licence) |

## Jobs each year

- **Each spring:** check the divisions in the Play section, the fees and the training text.
- **When the committee changes:** update the committee list in the Contact section.
- **When sponsors change:** swap the logo in `images/` and the name and link in the Sponsors section.

## Safeguarding form: one-off setup

The form sends messages to the Club Safeguarding Officers through [Formspree](https://formspree.io), so their email addresses never appear on the website.

1. Sign up to Formspree with the club email address and create a form called "Safeguarding".
2. Set the form's email to the address the messages should go to (Formspree emails it once to confirm).
3. Copy the form's ID (the part after `formspree.io/f/`) and put it in `index.html` in place of `YOUR_FORM_ID`.
4. Send a test message from the live site.

Formspree's free plan covers 50 messages a month. If the free plan won't send each message to both officers, set the form's email to a dedicated safeguarding inbox that forwards to both of them.

Until step 3 is done, the form tells people it isn't switched on yet and gives the NSPCC and 999 numbers instead.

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

## Photos

Photos have their location and camera details removed. To add one, save it at 1600 and 800 pixels wide (for example `images/new-photo-1600.jpg` and `images/new-photo-800.jpg`) and copy the markup of an existing photo in `index.html`.

## Hosting

The site is plain files, so it can be hosted free on GitHub Pages or Cloudflare Pages. When it goes live, point newbyhallcricketclub.com at the host in GoDaddy's DNS settings, then cancel the Wix plan before it renews.
