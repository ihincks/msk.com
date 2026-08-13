# miriamstewart-kroeker.com

The website for Miriam Stewart-Kroeker, cellist. Plain HTML and CSS built by
[Jekyll](https://jekyllrb.com/), published free by GitHub Pages.

## Adding or changing a concert

Everything on the calendar lives in one file: **`_data/events.yml`**. You never
need to touch HTML.

1. Go to [`_data/events.yml`](_data/events.yml) on GitHub.
2. Click the pencil icon (**Edit this file**).
3. Copy an existing block and change the details. A concert looks like this:

   ```yaml
   - when: "2026-11-14 19:30"
     title: Kitchener-Waterloo Symphony
     venue: Centre in the Square (Kitchener)
     address: 101 Queen St N, Kitchener, ON N2H 6P7, Canada
     details: |
       Andrei Feher, conductor
       Works by Tabakova, Dvořák & Beethoven
       Tickets at the KWS box office
   ```

4. Click **Commit changes**. The site rebuilds itself and is live in about a
   minute.

### The rules

- `when` and `title` are required. Everything else can be left out — delete the
  whole line if you don't need it.
- **`when` must be in quotes**, formatted `"YYYY-MM-DD HH:MM"` using a 24-hour
  clock. 7:30 PM is `19:30`, 2:00 PM is `14:00`, noon is `12:00`.
- Order in the file doesn't matter; the site sorts by date.
- Indentation matters. Each concert starts with `- ` and the following lines
  line up two spaces in, exactly as above.
- For multi-line `details`, keep the `|` and indent the text beneath it.
- Leave `venue` out entirely if it isn't settled — the page will say
  "Location to be announced".
- Ticket information, if there is any, just goes in `details` as ordinary
  prose. There's no separate ticket field.

Concerts move themselves from **Upcoming** to **Past performances** once their
date passes, so nothing breaks if you don't get around to tidying up. Delete old
entries whenever you feel like it.

Two small icons at the top of the calendar let visitors **subscribe** to the whole
season — one for Google Calendar, one for Apple Calendar, iPhones and Outlook.
Because they subscribe rather than import, concerts you add later turn up in their
calendars on their own. Both come from `events.yml` automatically.

### If something goes wrong

If the indentation or the date format is off, GitHub emails you and the
**published site keeps working, showing the last good version**. Fix the file
and commit again. Nothing you do in `events.yml` can take the site down.

## Editing the other pages

| Page            | File                |
| --------------- | ------------------- |
| Home            | `index.html`        |
| Bio             | `bio.html`          |
| Watch & Listen  | `watch-listen.html` |
| Calendar        | `calendar.html`     |
| Contact         | `contact.html`      |

Site-wide things — the email address on the contact page, the menu, the text
search engines show — live in `_config.yml`.

Images are in `assets/img/`. They're already sized for the web; the untouched
camera originals are not in this repository, so keep those somewhere safe.

The site icon is `favicon.svg`, with `favicon-32.png` and `apple-touch-icon.png`
as fallbacks for older browsers and iOS home screens. It's a plain letter M —
worth replacing if you ever have a proper mark drawn.

Fonts are self-hosted in `assets/fonts/` rather than loaded from Google, so the
site has no third-party dependencies at all. `assets/css/fonts.css` is generated,
not hand-written — regenerate it with:

```sh
python3 tools/fetch_fonts.py .
```

Only the `latin` and `latin-ext` character sets are shipped. `latin-ext` isn't
optional: it's what carries the ř in "Dvořák".

## Local preview (optional)

You don't need this to run the site — GitHub builds it for you — but it's handy
for bigger changes.

```sh
bundle install
bundle exec jekyll serve --livereload
```

Then open <http://localhost:4000>. Requires Ruby 3.x
(`brew install ruby` on a Mac; the Ruby that ships with macOS is too old).

## How the calendar works

Jekyll reads `_data/events.yml` at build time and writes every concert straight
into `calendar.html` as ordinary HTML, split into Upcoming and Past. That means
search engines and visitors without JavaScript see the full listings.

Because a static site can sit untouched for weeks, `assets/js/calendar.js` then
re-checks each concert against the visitor's own clock and moves anything that
has finished since the last build. It's a correction, not the thing that makes
the concerts appear.

`concerts.ics` is that same data as an iCalendar feed. The two subscribe icons
both point at it: Google takes the feed URL as a `cid` parameter, and Apple
Calendar, iOS and Outlook all respond to the `webcal://` scheme, which is the same
file under a different protocol — that's what makes it work by tapping on a phone.

Per-concert calendar links were tried and dropped. Downloading a single `.ics`
assumes a desktop calendar app, which is a dead end for the many people who read
their calendar in a browser tab, and subscribing to the season is more useful than
adding one date anyway.

The page also emits schema.org `MusicEvent` data for each upcoming concert, which
is what lets Google show your dates and venues directly in search results.
Concerts with no venue yet are left out of it, since that data requires a real
location.

## Hosting

- **Repository must stay public** for GitHub Pages to be free.
- Settings → Pages → Source: **Deploy from a branch**, branch `main`, folder
  `/ (root)`.
- The custom domain lives in the `CNAME` file. At the domain registrar:
  - `CNAME` record: `www` → `<username>.github.io`
  - Four `A` records for the apex domain `miriamstewart-kroeker.com`:
    `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
- Tick **Enforce HTTPS** in Settings → Pages once the certificate is issued
  (usually within an hour of the DNS change).
