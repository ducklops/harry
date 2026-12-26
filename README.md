# Harry — the jungle site

A layered, pixel-art 3D jungle home page for GitHub Pages, with a console for editing it.

## What's in here

| File / folder | What it is |
|---|---|
| `index.html` | The home page: the jungle, the title, the menu and social links. Every page opens inside it |
| `about/`, `projects/`, `gallery/`, `contact/` | Your pages. Each is a folder with an `index.html`, so it lives at harryh.xyz/about and so on |
| `flappy/` | Jungle Flappy, the game, at harryh.xyz/flappy. It's a cabinet in the Jungle Arcade (its **◂ Arcade** button goes back there) |
| `trolley/` | Trolley Trials, the jungle-market trolley game, at harryh.xyz/trolley |
| `arcade/` | The Jungle Arcade, at harryh.xyz/arcade: six CRT cabinets standing in the jungle (Jungle Flappy, Vine Swing, Canopy Stack, Tongue Snap, Grub Sort and Snakes and 'Adders), each playing a tiny preview of its game. It hangs as one **Arcade** sign in the jungle |
| `swing/`, `stack/`, `snap/` | The arcade's three endless games: Vine Swing, Canopy Stack and Tongue Snap |
| `arcade-kit.js`, `arcade-kit.css` | The shared frame for the three arcade games: menu, missions, ranks, shop, result screen, sounds and share card |
| `focus/` | Focus, the study page, at harryh.xyz/focus: pomodoro, race and hunt timers, stopwatch, branch clock, Shush Snake in a tab, and Focus together (see below). `looks.js` is the timer scenes, `backdrops.js` the backgrounds, `sound.js` the soundscape and alarms, `app.js` the page itself |
| `shush/` | Shush Snake, the jungle noise meter, at harryh.xyz/shush. Too loud and a snake eats the animals one by one; quiet for long enough and they come back. The microphone level is worked out on the device and never sent or stored (see below) |
| `sloth/` | Sloth Scramble, the daily crosswords (a 5×5 mini and a 13×13 large), at harryh.xyz/sloth. `sloth/data/` holds the built days (encoded) |
| `vocab/` | Vocab Vine, three daily word games (the Climb, Leaf Ladder, Rare Roots), at harryh.xyz/vocab. `vocab/data/` holds the built days (encoded) and the ladder word list |
| `daily/` | The Daily Games hub, at harryh.xyz/daily: one **Daily Games** sign in the jungle leads here. A checklist of today's daily games (ticks come from each game's saved results, so storage must be allowed), **Copy all scores** for one tidy text block, and a 1:1 score-card image that says "Join me at harryh.xyz/daily" |
| `gecko/` | Gecko Grid, the daily themed wordsearch, at harryh.xyz/gecko: a Medium 12×12 and a Hard 18×18 (any direction, backwards too). Grids are built in the browser from the date, so there are no day files. `gecko/bank.js` holds about 120 themes, one per day in order (about four months before a theme comes back with a fresh word mix); add new themes at the end |
| `grub/` | Grub Sort, an endless Arcade cabinet at harryh.xyz/grub: sort 30 jungle-bug words into four baskets, with the reason shown for every sneaky one. The baskets and words are in the page itself |
| `adders/` | Snakes and 'Adders, local multiplayer snakes and ladders for 2–6 players (with computer players), at harryh.xyz/adders |
| `puzzle-core.js`, `daily-desk.js` | Shared code for Sloth Scramble and Vocab Vine (dates, numbering, encoding, checks, the top-up text format), and the console's daily puzzles desk |
| `.github/scripts/sloth-grids.py` | Fills new crossword grids from real, common words (for topping up Sloth Scramble; instructions at the top of the file) |
| `trivia/` | Tree-Frog Trivia, the daily trivia climb, at harryh.xyz/trivia. `trivia/data/` holds the question bank and the built days (encoded, see below) |
| `cookies/` | The cookie policy, at harryh.xyz/cookies |
| `404.html` | The "Lost in the jungle" page, at harryh.xyz/404. GitHub Pages shows it for any address that doesn't exist; it switches the address to /404 and suggests the page you probably meant. Keep it at the top of the repository |
| `console.html` | The console for editing the site (harryh.xyz/console.html) |
| `status.js` | The downtime switch. Every page loads it first; while downtime is on it sends visitors to `down/`. The console's Downtime desk writes it |
| `down/` | The status page shown while the site is closed (harryh.xyz/down), and `desk.js`, the console's Downtime desk |
| `uptime.json` | The downtime log, kept by the console |
| `site.json` | The content: title, tagline, pages and socials. The console edits this for you |
| `letterboxd.json`, `letterboxd/` | Harry's most recent Letterboxd review and its poster, refreshed automatically (see below) |
| `.github/` | The automatic jobs: one refreshes the Letterboxd review, one builds Tree-Frog Trivia days |
| `jungle-kit.js` | The shared engine: animals, pixel painter, 6 fps clock, cookie banner, icons |
| `page.css` | Styling used when a page is opened on its own |
| `fonts/` | Self-hosted fonts (Climate Crisis, Pixelify Sans, Barlow, Cormorant Garamond), so nothing loads from Google |
| `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` | The "H" icon |
| `icons/` | Icons you upload through the console end up here |
| `robots.txt` | Tells search engines what to read: everything except the console and the old `pages` folder, and where the sitemap is |
| `sitemap/` | The Jungle map, at harryh.xyz/sitemap: a readable list of every page for people. Pages you add, rename or remove in the console update by themselves under **About Harry**; for a new game, add a line to the right section in `sitemap/index.html` |
| `sitemap.xml` | The list of pages for search engines: home, the games and the arcade. Add a line if you make a new game |
| `share/` | The 1200×630 preview pictures shown when a game is shared or turns up in search (`home.jpg`, `trivia.jpg`, `sloth.jpg`, `vocab.jpg`, `adders.jpg`, `flappy.jpg`, `trolley.jpg`, `arcade.jpg`, `focus.jpg`, `swing.jpg`, `stack.jpg`, `snap.jpg`) |

## The Jungle Arcade

harryh.xyz/arcade is a clearing in the jungle with four arcade cabinets: Jungle Flappy plus the three games below. Each screen plays a little looping preview; tap a cabinet to play. Only the **Arcade** sign hangs in the jungle, so the games don't crowd the branches. Each game has a **◂ Arcade** button to get back.

Vine Swing, Canopy Stack and Tongue Snap are endless, played with one button or one tap, and start gently before getting harder the longer a run goes on. They share the same extras:
- **Currency and a shop.** Every run earns bananas, nuts or dewdrops. Spend them on new characters (8 per game) and upgrades (5 per game, each with a few levels).
- **Missions.** Three at a time, such as "Swing 400 m in one run". Finishing one pays out straight away and brings in a harder one. Every three missions raises your rank (Seedling, Sprout, Sapling … Jungle legend).
- **Changing scenery.** Time of day moves on as you play (Vine Swing and Tongue Snap) or the sky changes as you climb (Canopy Stack), and new hazards turn up.
- **Result screen** with your best, what you earned and mission progress, plus **Share** and **Save image** (a score card).
- **Pause** with the button, **Esc** or **P**; the game also pauses itself if you switch tabs.
- Progress is kept on the device only if cookies are accepted (`harry-swing`, `harry-stack`, `harry-snap`, listed in the cookie policy).

| Game | How it plays | What changes as you go |
|---|---|---|
| **Vine Swing** (`swing/`) | Hold to grab the nearest vine (it blinks when it's in reach), let go to fling. Cross the crocodile river, collect bananas. Fast swinging builds **flow** (up to ×5 bananas). Flinging past a vine without grabbing it is a **skip** bonus; a fast fling does a **flip**. Lily pads bounce you back up once. A **BEST** flag marks your record in the river. | A new time of day every 400 m. Rotten vines that snap from 300 m, swaying vines from 600 m, longer gaps, fewer lily pads, and wasps that knock you off from 1 km. |
| **Canopy Stack** (`stack/`) | Tap to drop the swinging plank onto the treehouse. Overhangs are chopped off; **perfect** drops keep the width, and a streak of perfects grows it back. Animals move in at milestones (a tree frog at 10 floors, a toucan at 32 and so on). | The sky changes from forest floor to canopy, clouds, sunset and stars. Planks speed up, come from alternate sides from floor 25, gust about from floor 60, and clouds drift in front from floor 100. |
| **Tongue Snap** (`snap/`) | Tap where you want the chameleon's tongue to go (Space aims at the nearest bug). Bugs keep its **belly** full; it slowly empties and the run ends when it's empty. Catch in a row for a multiplier, line bugs up for doubles. Eating a wasp costs a chunk of belly. | A new time of day every 45 seconds, with fireflies at dusk and night. Wasps from 25 s, hornets from 2 minutes, faster bugs and a hungrier chameleon. |

To tweak a game, the characters, prices, upgrade costs and mission targets are near the top of each game's `index.html`; the difficulty lives further down (`generate()` in Vine Swing, `speed()` in Canopy Stack, `spawn()` and the belly drain in Tongue Snap). Add `?time=night` to preview a time of day.

## Shush Snake (noise meter)

harryh.xyz/shush is a classroom-style noise meter. It's a tab inside **Focus** (which hangs in the jungle in its place) and also has its own page. Inside Focus it runs in a frame at `shush/?embed=1`, so its privacy lock still applies.

- **How it plays.** Up to 12 animals stand in a clearing (some hang from the branch). When the noise stays above the **Too loud** line, eyes appear in the bushes, the animals start shaking, and then an emerald tree boa slithers in, rears up and eats one (CHOMP, bits everywhere, a bulge travelling down its body). It keeps coming while it's loud. When it's been quiet for the set time, the last animal eaten comes back: either the snake coughs it up covered in slime (HURK!) or it sneaks back in by itself.
- **Settings** (in the page, not saved): the Too loud line (or drag it on the meter, or **Set it from the room** to measure 5 seconds and put the line 10 dB above), how long the noise must last before the snake strikes, how long the quiet must last to win one back (10 s to 5 min), and how many animals (4 to 12). **Bring everyone back** resets. **Full screen** for a projector. **Try it without a mic** is a demo where holding a button or Space counts as loud.
- **Privacy.** The mic starts only when **Allow microphone** is pressed, and there's a picker for which mic to use. The page only measures loudness (one number, about 60 times a second) and discards the audio straight away; nothing is recorded. Echo cancelling, noise suppression and auto gain are switched off so the level is honest. The page has a Content Security Policy with `connect-src 'none'`, so it can't send data anywhere even by mistake, and it stores nothing (no cookies or local storage). The mic switches off when you press **Mic on**, switch tabs or leave. Browsers decide whether they remember the permission: choosing **Allow this time** / **Allow once** makes them ask on every visit, and the page shows a note if the browser is set to always allow.
- **dB readings are approximate.** Browsers can't give a calibrated sound level, so the number is a rough guide; set the line by ear or with **Set it from the room**.
- The animals, sizes and order are in `ROSTER` near the top of the script in `shush/index.html`; the snake's speed and timing are in `updateSnake()`.

## Focus (study timers)

harryh.xyz/focus hangs as a **Focus** sign in the jungle. No sign-up and no server.

- **Pomodoro.** Four ready-made ones (Classic, Quick hop, Slow and steady, On the hunt) or **Make your own**: name, icon, lengths, rounds and looks, plus the background and sounds you have on. **Save and download** gives a small `.json` file; **Import a file** (or dropping it on the page) brings it back on any device. Clicking a saved pomodoro that's already selected edits it.
- **Looks.** Branch clock, sloth race, frog race, bird race, jaguar stalk, snake creep, rain pool and big numbers, for focus, breaks and timers. Races take 2 to 6 racers with your own names and a random winner. Hunts end with a **Chomp** or a **Gentle** escape.
- **Timer, stopwatch, clock.** Any length up to 99 hours, saved timers, laps, 12 or 24-hour.
- **Background and sounds.** The live home jungle (the home page at `/?scene=1`), the canopy, the forest floor or a plain colour, with time of day and weather. The soundscape matches the background, or set each part by hand.
- **Study time.** Each tool has a **Count as study time** switch (on for pomodoros, off for the others), and every session can be added or taken out at the end. The totals, streak and calendar show on the jungle profile and travel with it between devices. Each device keeps its own daily count, so merging never counts anything twice.
- **Focus together.** Pick a start time and share the link. It carries the start time in GMT, the lengths and the look, and every device works out where the group is, so late joiners land in the right place. Pausing warns that you'll lose sync; **Rejoin the group** catches you up. If a device's clock is more than 2.5 seconds out, the page corrects for it using the website's own time.
- **Big view** (B) fills the browser tab with the timer and leaves the browser itself alone. **Full screen** (F) fills the whole display, for a projector. You can switch between the two. Space starts and pauses.

To change the ready-made pomodoros, edit `BUILT` near the top of `focus/app.js`. The animals and their names are near the top of `focus/looks.js`.

## Tree-Frog Trivia

A daily trivia climb from the forest floor to the canopy at harryh.xyz/trivia. Everyone gets the same game each day (London time). The style changes through the week:

| Day | Style |
|---|---|
| Mon, Thu | **Canopy Chase**: 3 “Name a…” prompts (rarer answers give a bigger head start), then 7 questions against an emerald tree boa that gets the same ones right for everyone. Safe climb (3 options, +1 rung) or risky leap (typed, +2). Escape the canopy, then push the boa back with 30 seconds of quick connections. |
| Tue, Fri | **Vine Ladder**: 12 rungs, safe ledges at 3 and 9, three lifelines (Shake the branch 50:50, Ask the troop, Swap the vine), walk away any time. |
| Wed, Sat | **Tangled Wall**: 16 vines, 4 hidden groups with red herrings, 3 lives once two groups are found, 2½ minutes, then name each connection. |
| Sun | **Summit**: a mini wall, a 5-rung ladder and a quick chase, added together. |

- **Timer.** Every question gives you 3 seconds to read it, then 25 seconds on a pixel vine: a leafcutter ant snips one leaf per second and carries it off. The wall (2½ minutes) and the final pushback (30 seconds) have their own vines.
- **Typed answers are forgiving.** Small typos are corrected, alternative names count (“Swaziland” → Eswatini, “Henry the Eighth” → Henry VIII), and the game says what it counted. Real things that don't fit (“Australia” for a landlocked country) are recognised and refused.
- **Rarity** in the “Name a…” prompts is worked out ahead of time from how often each answer's English Wikipedia page was viewed over the last 12 months. 0 means the most obvious answer and 100 the deepest cut. Until the Action first runs, it uses hand estimates.
- **Nothing repeats within 730 days.** Every question, finale clue, wall and prompt is retired for two years once used.
- **Sharing.** **Share result** sends an emoji track of the climb; **Challenge a friend** sends a link with your score inside it. Players can go back over the last 7 days. With cookies accepted, results and a streak are kept on the device, and a day can't be replayed for a better score (there's an unsaved practice run instead).
- **Preview** with `?day=2026-11-24` (last 7 days only), `?time=night&weather=rain`.

### Where the questions live

`trivia/data/bank.tft` is the question bank and `trivia/data/days/` has one file per built day. They're encoded so answers can't be read at a glance or found by search engines; the console shows them readably. `trivia/data/index.json` lists the built days and what has been used. `trivia/tft-core.js` is the shared engine (matching, rarity, building days).

### The Trivia desk (console)

Console → **Open the trivia desk**:
- **Calendar** of every built day, past and future. Open any day to read and edit every question, answer, accepted alternative, rarity score, boa answer, finale clue and wall group. Each day gets automatic checks (duplicate options, missing answers, phrases that date) and you can add a flag note.
- **Swap** any question, prompt or wall for an unused one from the bank, and retire the old one if it was wrong.
- **Play-test** opens the day as you've edited it in a new tab, without saving anything.
- **Build more days** and **Refresh rarity** do in the browser what the Action does.
- **Download top-up pack** gives a readable text file with every question and when it was used, what's running low, and a ready-made request. Paste it into a chat with Claude, then paste the reply into **Import questions**. Anything already in the bank is skipped.
- **Save** commits everything to GitHub.

### The weekly Action

`.github/workflows/trivia.yml` runs every Monday (or Actions → **Tree-Frog Trivia** → **Run workflow**). It:
1. scores rarity from Wikipedia page views for future days still on hand estimates, and adds alternative names from Wikidata where a prompt has a query;
2. builds days so there are always about 5 weeks ready, as far as the bank allows.

If the bank runs low it leaves a warning on the run. The first 12 weeks (to 11 February 2027) are already built. **Run the Action once after uploading** so the first weeks get Wikipedia rarity.

### No elimination

- **“Name a…” prompts:** keep typing until an answer counts or the vine runs out. Hints under a prompt only state limits (like “Up to 2022”); they never name an answer, and an answer a hint names would score 0. The desk's checks flag any hint that gives an answer away.
- **Canopy Chase (and the Summit's quick chase):** if the boa catches you it costs 100 points, you wriggle free, the boa drops back to the roots and you keep climbing all 7 questions.
- **Vine Ladder (and the Summit's mini ladder):** you answer every question. A wrong answer slips you back a rung (never below a safe ledge you've reached); you score the rung you finish on, or walk away.

## Sloth Scramble (daily crosswords)

harryh.xyz/sloth has a new **mini** (5×5, straight clues) and **large** (13×13 British-style grid) every day at midnight UK time. They're numbered from **#1 on Thursday 3 December 2026**, one more each day.

- **Clues:** mostly straight definitions with misdirection and some general knowledge; clues ending in “?” are playful; clues marked 🦥 are easy cryptics (about six in each large). The help screen explains how cryptics work.
- **Stopwatch** by default, with pause. **Beat the Boa** races a clock (3 minutes mini, 25 large): a snake climbs the branch towards the sloth.
- **Check and reveal** (square, word, grid). Each use is a 💤 nap on the result.
- A sloth climbs the branch beside the grid as squares fill, and naps at the top. **Archive** of every past day, **share** and **challenge a friend** links.
- Phones get an on-screen keyboard; computers use the keyboard (arrows, Tab for the next clue, space to switch direction).
- **No answer repeats within a year.** 28 days are built (to 30 December 2026).

## Vocab Vine (three daily word games)

harryh.xyz/vocab, numbered from **#1 on 3 December 2026**:
- **The Climb:** 12 definitions, easy at the roots and hard at the top; the first letter and length are shown, two tries each, “show a letter” costs the star. A miss slips you down a leaf.
- **Leaf Ladder:** change one letter at a time from the start word to the goal; every step must be a real word (`vocab/data/ladder-words.json`). Par is the length of our route.
- **Rare Roots:** 10 unusual words, pick the meaning from four.
Each has its own score and share; once all three are done there's a combined share. 28 days are built (to 30 December 2026).

### The daily puzzles desk (console)

Console → **Open the daily puzzles desk**, with a tab for each game:
- **Calendar** of every built day. Open a day to read and edit clues, definitions, the ladder route and the meanings, with automatic checks (missing clues, a clue containing its answer, a ladder step that isn't one letter, repeats within a year).
- **Play-test** opens the day as you've edited it in a new tab, without saving anything.
- **Download top-up pack:** a readable file with every answer used so far, the last days as examples and a ready-made request. Paste it into a chat with Claude, then paste the reply into **Import days**: it checks every day (and that each answer matches its grid) before adding it. **Save** commits to GitHub.

## Snakes and 'Adders

harryh.xyz/adders (an Arcade cabinet): 2–6 players on one device, each a jungle animal, and any seat can be a computer player. Classic 100-square board or a quick 50. Snakes wriggle and you slide down their bodies; ladders are branches. House rules (all can be switched off): **a six rolls again** (with confetti; three sixes in a row sends you back to the start), **exact roll to finish** (overshoot and you bounce back), and **'Adders**: land on an adder and either set it on another player (it slithers across and knocks them down a row) or take the bite yourself (down a row, but you roll again); then it moves to a new square. Setup and sound are remembered with cookies accepted.

## Downtime (closing the site)

For emergencies, maintenance, or when something the site relies on (the weather, Letterboxd, GitHub) isn't working. While it's on, every page sends visitors to **harryh.xyz/down**, and only the console still opens.

The status page hangs a wooden sign in the jungle ("Closed for maintenance", "Out of order" or "Waiting on …") and shows:
- what's happening, in your words or the standard wording
- a **Down for** counter, and **Expected back** with a countdown and a growing vine if you give a time
- **Updates** you post while it's down, newest first
- **Keep me posted**: a "Wake me when it's back" button (a notification and a bird call, while the page is open), your extra links and the social links from the main page
- the **uptime log**: uptime for the last 30 and 90 days, a square for each of the last 90 days, and a table of past downtime

It checks for news every minute, so updates and the all-clear appear without a refresh. When the site comes back, people who were sent there get a "We're back!" screen and are taken back to the page they wanted. Visited when nothing's wrong, /down/ shows "All systems go".

Console → **Open the downtime desk**:
1. Pick the kind of downtime, and optionally a headline, message and expected time (quick picks: 30 min to 1 day). Press **Take the site down**, then **Publish**.
2. Post updates as you go (**Add update**, then **Publish**).
3. When it's fixed, press **Bring the site back** (add a note for the log if you like), then **Publish**. It goes into the uptime log automatically.

Also on the desk: a future **Down since** time schedules it; **Bring the site back by itself at the expected time** ends it automatically; **Preview the page** and **Preview "we're back"** use your unpublished settings; **Look around on this device** lets your browser see the normal site during downtime (with a reminder in the corner); **Let search engines keep seeing the normal site** helps if it's down for days; and the **Uptime log** section lets you fix, add or delete entries.

By hand: the block between the `STATUS` markers in `status.js` (each setting is explained at the top of the file) and `uptime.json`.

Good to know:
- New pages made in the console include the switch automatically. If you make a page by hand, put `<script src="../status.js"></script>` straight after `<meta charset="utf-8">`.
- GitHub Pages lets browsers keep a copy of `status.js` for up to about 10 minutes, so someone mid-visit may take a few minutes to be sent to the status page. The status page itself always asks for the latest.
- It closes the pages, not the files: someone who knows a file's exact address could still open it.
- The status page stores nothing on the visitor's device (just a note for that tab that the site is back).

## Updating your GitHub repository

1. In your repository, **delete the old `pages` folder**. The pages now live in their own folders.
2. **Keep the `CNAME` file.** It's what links the site to harryh.xyz.
3. Upload everything from this folder to the top of the repository (drag in all the files and folders, including the hidden `.github` folder), then commit.
4. After a minute or two, check harryh.xyz.

## Using the console

Go to harryh.xyz/console.html, paste your GitHub key and press **Log on**. Leave **Repository** blank and the console finds your site by itself.

To get a key: GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**. Under **Repository access**, choose your site's repository. Under **Permissions**, set **Contents: Read and write**.

## Good to know

- **Time and weather.** The jungle follows London's time of day and Liverpool's weather (from Open-Meteo) across every page. Preview other conditions with `?time=night&weather=storm`.
  - `time`: `dawn` `day` `golden` `dusk` `night`
  - `weather`: `clear` `cloudy` `overcast` `fog` `drizzle` `rain` `heavy` `storm` `snow`
- **Elephants.** A herd walks through every 60 seconds. On the hour, an elephant trumpets the time and knocks an animal out of the trees. Preview with `?chime=now`.
- **Sound.** Switch it on with the music-note button. If a visitor has accepted cookies, the site remembers it, and sound resumes on their next click.
- **Cookies.** Visitors choose **Accept** or **Essential only**. Nothing optional is stored on their device unless they accept. Add a contact email to `cookies/index.html` if you'd like one on the policy.
- **Editing a page.** In the console, press **✎ Edit page** next to any page. Type straight onto the page, add headings, text, pictures, galleries, quotes, buttons, embeds (YouTube, Vimeo, Spotify, SoundCloud, TikTok, Google Maps) and dividers from the **Add** bar, drag blocks by ⠿ to move them, and drop pictures from your computer anywhere on the page. Big photos are shrunk automatically and saved in `media/`. Only the inside of the page's content box changes; anything the editor doesn't recognise is kept as an HTML block, exactly as written.
- **Where links show.** In the console, each page can show in the main menu or hang as a wooden sign on a branch in the jungle (up to 5). Trolley Trials, Tree-Frog Trivia, the Arcade and Focus hang in the jungle by default; Jungle Flappy lives in the Arcade.
- **Jungle Flappy.** High scores stay on the visitor's device. **Share** sends "My Jungle Flappy high score is…" with a link to harryh.xyz/flappy, and **Save image** downloads a score card.
- **Trolley Trials.** A new store every day (London time): the aisles, items, prices, budget and hazards come from the date, so everyone gets the same one. **Copy receipt** shares a text receipt; **Challenge a friend** shares a link with your route packed inside it, and their game races your ghost trolley on that day's store. Preview another day with `?day=2026-12-25`.
- **Latest Letterboxd review.** Every three hours a GitHub Action (`.github/workflows/letterboxd.yml`) reads letterboxd.com/harryhayw/rss, saves the newest review to `letterboxd.json` and copies its poster into `letterboxd/`, so visitors never load anything from Letterboxd. It shows on the Gallery page as a card with the poster, stars and the start of the review (**Read the rest** opens the whole thing; reviews marked as spoilers stay hidden until tapped). To show it on another page, add an **HTML** block in the page editor containing `<div data-letterboxd></div>`. To refresh it straight away: repository → **Actions → Latest Letterboxd review → Run workflow**.
- **Search engines.** Each game has its own title, description, preview picture and structured data (schema.org) in its `<head>`, so search results and shared links look right. After uploading, add harryh.xyz to [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters) and submit `https://harryh.xyz/sitemap.xml`.
- **Phones.** Double-tapping no longer zooms the page in the games or the jungle (pinch-to-zoom still works). It's `touch-action: manipulation` in each page's CSS plus `JungleKit.noDoubleTapZoom()`. Text boxes are 16px or bigger so iPhones don't zoom when you type.
- **Animation speed.** The frame rate is `const FPS = 6` in `jungle-kit.js`.
