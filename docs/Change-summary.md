# Change summary

[Documentation handbook](README.md) · [Project home](../README.md)

## 2027-01-01 — New Year touch-ups

- **Homepage:** the mirrored ball and the **Drop the ball** button are gone, with the animation and its midnight playback. The fireworks and the 2027 board stay, as still art, and the stand is back at its usual height.
- **Hats:** no party hats on the surfer or the beach girl. The Santa hats still come back in December.
- **Footer:** the 2027 pennants run from one page margin to the other (24 flags, 12 on phones).
- **/contact:** the phone guy's string of lights is for Christmas only.
- **Sand game:** the pennants are the original red again. The 2027 sculpture is twice the size with 20 over 27, darker on the faces, and its tool icon matches.

## 2026-12-31 — Blog posts show their pictures

- **/blog:** every post has a square photo between its two rules, then the title over the date, then the teaser. On phones the teaser drops under the photo and title.
- **Post pages:** the polaroid holds the post's own picture instead of the boat. Beach City's cover moved up there from the top of the article.
- **Admin:** each post has a **Featured image** near the top of its form, with its own upload button (to UploadThing), your library, and a preview of both crops. Removing it now saves, and a picture assigned to the post in the Media Manager no longer overrides the one you pick.
- **Which picture:** the featured image picked in the admin, then the painted cover in `public/blog/covers/`, then the first picture in the post (`src/lib/post-picture.ts`, which also picks the share image). A post with none of those keeps the boat in both places.

## 2026-12-31 — New Year on the beach, January 1 to 3, 2027

- **Dates, Florida time:** Christmas runs through December 31, New Year from midnight on January 1 through January 3, then the regular beach from midnight on January 4. The 2027 art never comes back on its own; Christmas returns every December.
- **Homepage:** the lifeguard stand is the ball drop, with a mirrored buoy on the mast, a 2027 board on the rail and two gold fireworks. **Drop the ball** plays it (three seconds, silent). It also plays once by itself if the homepage is open and visible at midnight. With reduced motion the art stays still and the button is hidden.
- **Elsewhere:** a spark on the wordmark, party hats on the surfer and beach girl, a pennant strand over the footer, and a new line and warm white bulbs for the phone guy on /contact.
- **Sand game:** gold pennants and 2027 in sand. The wave washes the numerals away. A castle standing at midnight keeps its pieces and gets the new names and models.
- **Christmas now comes down:** the candy canes, Nativity, Santa hats, the bulbs on the stand and the "bah humbug" bubble were showing whatever the date. Off season, and in Beach City, the game is back to flags and a seashell (still one per beach) and those decorations are gone.
- **Previews:** `?newyear=on`, `?newyear=off` and `?newyear=auto`, and the same for `christmas` and `vice`. `on` replaces any other preview for that tab, `off` hides that edition only, `auto` goes back to the calendar. **Back to the regular site** returns to the calendar too, unless the calendar would show the same edition again; then it turns that edition off for the tab.
- An open tab changes editions on the hour, or when you come back to it.
- **One switch:** `src/lib/edition-script.ts` picks the one edition that's on, in place of `christmas.ts` and the script in `vice-day.ts`.
- **To turn New Year off early:** set `NEW_YEAR_END` equal to `NEW_YEAR_START` in that file. January goes back to the regular beach, and the previews still work.
- No Convex changes.

Validation: TypeScript, ESLint, all tests and the production build passed. `pnpm check:css` passes for every file but `shell.css`, which was already over its limit (182 raw colors, 63 allowed). Both boundaries, a late-resumed tab, a visitor on Tokyo time and January 2028 were checked in a browser with a set clock, and the layout in light and dark from 360 to 1386px.

## 2026-12-28 — Design theory page

- New page, `/design-theory`: 14 ideas behind the look of the site, each with an example to try, and a chart of every named color with its contrast on both papers. It replaces `/color-guide`, which redirects there.
- Words: `src/data/design-theory.ts`. Colors come from `src/data/design-system.ts`, which a test checks against the stylesheets.
- No Convex changes.

## 2026-12-28 — Parking lot: songs, spam, email, card links and event dates

- Four commercial songs that nothing played are off the site (`public/music/`), with their unused player. They are still in git history.
- The admin's Messages tab has a **Spam** list. The contact forms file bots and SEO pitches there; **Not spam** moves one back (ADR-029).
- New messages can be emailed through Resend. Off until `RESEND_API_KEY` and `CONTACT_NOTIFY_EMAIL` are set on Convex.
- Happy Holidays cards get `holiday.chrislanejones.com` links. Christmas cards keep theirs.
- The homepage and /events use the Eastern date on the server and in the browser, so evening visitors no longer get a mismatch.
- The Rust vs. garbage collector post has a new share picture, and so do the other painted blog covers. Their source is outside the repo.
- **Deploy Convex before the site** (ADR-020): one optional field on `contactMessages`, two optional arguments on `create`, `setSpam`, and `contactEmail`. The contact form fails if the site goes first.

## 2026-12-29 — Contact page: a question for people

- The contact form asks one short question before it sends, starting with some math about HomeGoods pillows. **Ask me something else** swaps in one of four others. Spelling is forgiving: capitals, apostrophes and punctuation don't count.
- It runs in the browser, so it stops bots that fill in the form, not ones that call Convex directly. The maintenance page forms are unchanged. Questions: `src/lib/human-check.ts`.
- No Convex changes.

## 2026-12-29 — Media Manager: Events

- The library has an **Events** shelf: every event with pictures, newest first, plus All Event Photos. It reads the photos saved on each event (`eventPhotos`), or the photo in `events.ts` when there are none, so it matches the event pages and needs no data migration.
- A picture an event uses that has no library row shows **Add to Library**. Pictures on an event no longer count as Unassigned.
- **Edit Event Photos** opens that event in the Events tab (`/admin?tab=events&event=<slug>`). Deleting a library picture says when an event page still uses it.
- Images are sorted newest first. The picture drawer shows upload errors and selects the picture just uploaded.
- **Convex:** `media:getOrganized` also returns `eventPhotos`. No schema change. The Events shelf stays hidden until this is deployed.

Validation: TypeScript, ESLint and all tests passed. Checked with sample data at 390 and 1440px, with and without the new Convex field.

## 2026-12-28 — Blog posts: buttons

- The post editor has **Add Button**: type the words and the link, and the post gets one of the site's silver keys on its own line, in Visual and HTML view. In HTML it is `<p><a class="radio-key" href="…">Words</a></p>`.
- The Like, Add Comment and other silver buttons keep their dark words in dark mode; on inner pages they turned light and were hard to read.
- No Convex changes.

Validation: TypeScript, ESLint and all tests passed. A stand-in post was checked in light and dark at 390 and 1280px, and the editor with sample data.

## 2026-12-28 — Admin: buttons that look like buttons, and SEO labels

- Trash cans are outlined red buttons at rest, not only on hover, on every tab (`variant="danger"`). Open and Edit icons beside them are outlined too.
- A primary button that is off, like Save All, is an outline with readable words instead of a faded fill. Outlined buttons have a visible border in dark mode.
- SEO & Title Manager: the list's colored dots are now words. **SEO 75** is the saved score out of 100, **No SEO** means nothing is saved yet, **Banner** means the page has its own banner text, and **Stale** means it isn't a page on the site. Every label is the same width.
- No Convex changes.

Validation: TypeScript, ESLint and all tests passed. Five tabs were measured in light and dark at 390, 1024 and 1440px with sample data.

## 2026-12-28 — Admin: pages, one set of parts, and phones

- **Pages:** Messages, Blog Posts, Comments and Likes show 10 at a time with the Holiday Cards pager. A search or filter starts again at page 1.
- **Toggles:** Comments | Likes and Grid | List are button groups like Events' Current quarter | Other quarters. The filters in Messages, Comments and Projects match.
- **One source:** panels, lists, detail headers, Edit/Save/Delete, search, toggles, pager, image slot and section cards come from `src/app/admin/components/panels.tsx`. New tabs should start there. Paging is `paging.ts`; drag to reorder is `useReorder.ts`.
- **Phones:** a tab shows its list, then the item you tap with a button back. The menu closes when you pick a tab. Where a mouse drags, touch gets up and down arrows (Clients, Career, Social) or an Add to… menu (Pages & Menu). A message is marked read only once it is on screen.
- The admin's accent colors show again. `bg-accent`, `text-accent` and similar are not classes in this project, so they did nothing; write `bg-(--color-accent)`.
- No Convex changes.

Validation: TypeScript, ESLint and all tests passed. Every tab was opened with sample data at 320, 390, 768 and 1440px, not against Convex.

## 2026-12-28 — Christmas Cards is now Holiday Cards

- The tab has two columns like Links Manager: Christmas Cards and Happy Holidays Cards on the left, the people on the right.
- The list shows 20 to a page, with a search by name or link code.
- **Merry Christmas, everyone** is pinned above the list: one public link for the blog, which search and pages don't move. Add to Projects page puts the card on /projects with that link.
- Needs a `convex deploy` before the site (ADR-020): two optional fields and one index (ADR-028).

Validation: TypeScript, ESLint and all tests passed. The tab was used with sample data at 1200 and 390px, not against Convex.

## 2026-12-28 — Projects: a separate order for each page

- One Display Order number drove the homepage, All work and the category tabs. Each project now has three labelled numbers: Homepage order (dimmed until Featured on home page is on), All work order, and App or Website projects order. Rules: `convex/projectOrder.ts`.
- Turning Featured on or off and then saving no longer switches it back. An empty order box means last; it used to save as 0, which meant first.
- Needs a `convex deploy` before the site, then one run of `projects:applyOrder20261228` to set the new order. Done on production on 12-28-2026, and the function is removed.

## 2026-12-23 — Christmas Cards says who opened theirs

- Each card in the admin's Christmas Cards tab says Opened or Not opened. Looking at one with the tab's own Open button doesn't count.
- Needs a `convex deploy` before the site and the card (ADR-020): one optional field and one route, `POST /christmas/opened`.

## 2026-12-18 — Event pages: the host joins the ticket

- **Hosted by** sits in the ticket with When and Where. Tags, the note and the RSVP button run along the ticket's bottom edge. It used to sit alone in a right-hand column, beside an empty space on events with no talking points or schedule.
- Talking points, speaker and schedule appear under the ticket only when an event has them, side by side when there's room.
- Schedules before noon say "The morning", and JITC's prices are under "Getting in" instead of "What to build".
- **Homepage:** "See you out there." is upright, with the next two events and then one past event (the last that wasn't canceled). With nothing ahead, it and /events say "No events scheduled right now."
- Gallery polaroids print only real captions. The long screen-reader descriptions were running behind the photo.

Validation: TypeScript, ESLint and all tests passed. Six events checked at 1280, 1020, 900 and 390px and in After dark, with no sideways scrolling.

## 2026-12-18 — Photos from the December No Pressure Coffee

Status: pushed to `main`, which deploys chrislanejones.com.

- Two photos from the CSCMP Jacksonville Roundtable's holiday coffee at Bitty & Beau's are on its event page: the counter first, then the view toward the front windows. 1080 px WebP, no EXIF.

## 2026-12-10 — Tech on Tap and DOS Coffee on /events

Status: pushed to `main`, which deploys chrislanejones.com.

- Two events for Thursday 12-10-2026, from their Meetup pages: Saint Augustine Cowork and Coffee at DOS Coffee (9 AM–noon, with the DOS photo) and Tech on Tap: Tech the Halls! (Robert Half's last one of the year, at Veterans United Craft Brewery, 5:30–7:30 PM, an ugly sweater night and toy drive with (FL)NUG for Dreams Come True).
- Follow-up: the last DOS Coffee cowork morning on the schedule, Thursday 12-17-2026, is on the calendar too.

Validation: TypeScript, ESLint and the tests passed.

## 2026-12-07 — Christmas on the beach

Status: pushed to `main`, which deploys chrislanejones.com.

- **The sand game.** The flags are red-and-white candy canes (five in the crate, a cane stamped on its front), and the shell is the Nativity: Mary in blue, Joseph with his staff, and the baby in the manger with a small gold halo. One Nativity per beach, and every Build it for me design sets it out front. On Clear beach a beam of light comes down on them, the three rise into it and fade, and the light goes before the wave gets there. The toolbar, the dial icons and the messages say Candy cane and Nativity. In code the pieces keep their names (`flag`, `shell`).
- **The lifeguard stand** on the homepage has a string of Christmas lights, lit After dark.
- **The beach girl and the surfer** wear Santa hats, in the sand game and the footer.
- **/contact:** lights around the phone guy's umbrella, and a speech bubble: "Merry Christmas unless you don't have my money then it is bah humbug!"
- 12-07 follow-up: the Santa hats' pom-poms are see-through, with the drawing cut away under them so no lines show inside, and the umbrella's lights hang along the canopy's scalloped front edge (eight bulbs, none over his head).
- None of it switches itself off after the season; it comes down by hand.

Validation: TypeScript, ESLint and all 152 tests passed. The light and the wave were checked frame by frame in slow motion in light and After dark, and the Nativity is gone before the water reaches it.

## 2026-12-05 — Guidance Counselor 2.0 on /events

Status: pushed to `main`, which deploys chrislanejones.com.

- The secret podcast slot on 12-08-2026 is now "Guidance Counselor 2.0 x Chris & Taylor" (Guidance Counselor 2.0 is Taylor Desseyn's live show for the Torc community), online on LinkedIn. The old secret link sends visitors to the new page.
- Events can be marked online (no Maps link, and search engines see an online event), and can set their own heading over the talking points and their own words on the link.

Validation: TypeScript, ESLint and all 152 tests passed. The page was checked at 1280px and 390px, and the old link redirects.

## 2026-12-03 — A canceled stamp for events, and DOS Coffee's photo on every cowork morning

Status: pushed to `main`, which deploys chrislanejones.com.

- The 12-03 Saint Augustine Cowork and Coffee is off. Its photo gets a crooked red rubber stamp that says CANCELED, the homepage and /events lists strike its name through with a small red tag, and search engines see it as canceled. Any event can be called off the same way with `canceled: true` in `events.ts`.
- All four DOS Coffee cowork mornings (10-29, 11-05, 11-12, 12-03) show the outside of DOS Coffee & Wine. A photo added in the admin still wins over it.
- The event pages' top row now reads "← ALL EVENTS / NORTHEAST FLORIDA". "FIELD NOTES" was a label that looked like a link and went nowhere.

Validation: TypeScript, ESLint and all 152 tests passed. The stamp was checked on the photo in light and After dark at 1280px and 390px, and all four cowork pages show the photo.

## 2026-12-03 — bckgrnd-msc replaces the Go web crawler on /projects

Status: pushed to `main`, which deploys chrislanejones.com.

- **bckgrnd-msc** takes the web crawler's spot: a stem machine with twenty tracks and eight stems each, running live at [bckgrnd-msc.netlify.app](https://bckgrnd-msc.netlify.app/), with GitHub and Codeberg links. Its card shows the main screen (library, eight stem faders, master knobs) as a 26 KB WebP. The crawler's old page, `/projects/web-crawler-golang`, now redirects to /projects. The live entry was swapped in production Convex (the same row, so its place in the list stayed put).
- The tilted polaroid in the page banner no longer has its top-right corner cut off on desktop. It leans 4° and was swinging 8–16px past the page edge on every page that has one: the main pages, blog posts, project and conference pages, and /events.
- **Single project pages** get the /projects banner: the kicker sits over the title and the polaroid fills the right column instead of sitting small at the end of the row.
- **The fake browser on project pages** now takes each screenshot's own shape, so it's narrower for most apps and the picture fills the screen. The rule for photos in articles was also catching the screenshot, capping it at 420px tall with a paper border, which left a gray band under every one.
- Saint Augustine Cowork and Coffee at DOS Coffee is on /events for 12-03-2026.

Validation: TypeScript, ESLint and all 152 tests passed. The banner polaroid was measured on 12 pages at 1024, 1280 and 390px and clears the page edge on all of them; the fake browser was checked on every project page.

## 2026-12-01 — The radio's panel lamps, PREV / NEXT, a clear cassette, and a castle that falls over

Status: pushed to `main`, which deploys chrislanejones.com. Work from 11-30-2026 to 12-02-2026.

- **Panel lamps.** One bulb at the 88 end lights the tuner dial, and the print fades out toward 108, so MHz and kHz sit in the dark at night. The station needle is a brighter, lit pointer. The VU meter glows amber from a bulb by its pivot and goes dark toward the top.
- **A bigger VU meter.** It's 150px wide on desktop, with bigger scale numbers, and the tuner window now lines up with it.
- **PREV and NEXT.** The four track keys and the tape position slider are gone. On TAPE, the ◀◀ and ▶▶ keys are PREV and NEXT and change the song, which a real deck wouldn't do. They're switched off on FM and AM. The transport labels are bigger and darker.
- **A clear cassette.** The tape is a clear shell with our own "coastal" label, behind the deck door's smoked-glass window and its metal ring. The tape pack winds from the left reel to the right across the four songs.
- The TAPE / FM / AM switch's thumb sits snug at the ends of its slot.
- The aerial has a chrome base plate, a hinge knuckle and rings at each telescope joint.
- **The deck.** A chrome drive spindle turns in each hub, and a strip of masking tape across the bottom of the cassette says "Mixtape #1" in marker. That marker font only loads once the radio is near the screen.
- **The radio on phones.** The VU meter fills the left column, the TAPE / FM / AM switch sits over treble and bass, and the tape counter sits over a bigger volume knob, so there's no dead space under the dial.
- **Clear beach.** The wave undercuts the castle: it leans away from the sea, clumps break off the top and tumble into the surf, darken as they soak, and melt into the wash before the water pulls back. Flags and shells go down with their sand.
- The CSS for the removed parts was cut from `beachmag.css` by hand. That sheet is generated, so `pnpm design:css` isn't safe to run until the design catches up ([parking lot](../PARKING_LOT.md)).

Validation: TypeScript and ESLint passed before each push, and all 152 tests pass. Screenshots checked in light and After dark at 1280px and 390px; the radio rendered pixel-identical before and after the CSS prune. The castle collapse was checked frame by frame in slow motion. Lighthouse on the live home page: phone 82–83, desktop 99, layout shift 0 (the same range as 10-14-2026).

## 2026-11-18 — The Beach City edition, and stills for every page banner

Status: pushed to `main`, which deploys chrislanejones.com.

- **The Beach City edition.** On 11-19-2026 (Eastern) the site turns Miami. After dark becomes BC nights, neon on a violet night, and Sunlit becomes BC days, pastel Ocean Drive deco. The beach figures get painted one solid color, the lifeguard stand gets a BC board, the sandbox flags say BC, and a sunset palm takes over the nav logo. Preview it any day with `?vice=on`. After the day it switches itself off. The postcards gallery follows it too. [How it works](chapters/04-design-and-scenes/README.md#the-beach-city-edition-11-19-2026).
- **New page banners.** Ten pages got new shots of the 3D town: About, Events, Browser Tabs, Site History, Design System, Career, Blog, Contact (now with a guy on a giant 80s phone), Projects and Conferences. Each is a Sunlit still and an After dark still at the /projects size. Only the homepage still plays video.
- Browser Tabs, Conferences and Contact use the same page header as /projects.
- The menus were reordered. The Work menus lead with Career, and the footer's third column is now Resources & Contact.
- The design system page replaced the old logo page (`/logo-page` redirects to `/design-system`).

Validation: TypeScript, ESLint, the CSS color check and all 150 tests passed. The Beach City edition was checked with axe (WCAG 2.2 AA) on eleven pages, desktop and phone, both editions, with no new findings.

## 2026-11-11 — Pages refresh once a day, and admin saves show up right away

- Public pages used to rebuild at most once a minute. Bots crawl every blog post, project and conference page, so the site was rebuilding itself all day. That used 150K of Vercel's 200K monthly ISR writes and most of the 4 hours of CPU.
- Pages now refresh once a day on their own. Saving anything in the admin refreshes the whole site as part of the save, so edits still go live right away, even if the tab closes straight after.
- If Convex can't be reached while a page rebuilds, the site keeps showing the last good version of that page. Before, it cached an empty "No articles yet" list or a 404, which was harmless for a minute and wouldn't be for a day.
- The refresh route (`POST /api/revalidate`) only answers the site owner. Marking a contact message read doesn't call it, since no public page shows messages.
- `llms.txt` and `llms-full.txt` still refresh every hour. [ADR-026](adr/026-daily-isr-with-admin-refresh.md) has the reasoning.

Validation: TypeScript, ESLint and all 141 tests passed (6 new ones for the refresh route and the build fallback). A production build against an unreachable Convex passed, and the same build fails once the build check is broken. Every page in the build output shows a 1-day refresh.

## 2026-11-03 — Latest resume revision

- Replaced both production resume downloads using the newly supplied PDF and a matching editable Word document, preserving the existing Word layout. Both include Craft CMS in Technical Skills and Independent Consulting.
- Updated the career page's resume label and CMS header to November 2026.
- Kept the resume files outside Git. Verified the complete Word text against the PDF, checked its three-page rendering, and downloaded both live files to confirm their checksums match the sources.

## 2026-11-03 — Resume refresh and coastal sketches

- Replaced the production Convex PDF and Word resumes with the supplied October 2026 DOCX and its three-page PDF conversion; verified both downloads against the source files and removed the two previous storage objects.
- Replaced the 404 Music Lounge and embedded video with “This one wiped out,” a broken-surfboard ink sketch, and links home and to the site map. Updated the footer label, including older CMS labels.
- Added the bald beach-shirt character with an oversized phone and rings below the contact page's “Elsewhere on the internet” social links. Both new illustrations follow the homepage sketches and use the current theme's ink.
- Updated the contact sketch to seat the same character in a folding beach chair under a striped umbrella, keeping the oversized phone, phone-print shirt, rings, and sandals. The wider scene retains the same sidebar height and fits mobile screens.
- Included the existing sandcastle-message apostrophe fix in this publication.

Validation: production build, TypeScript, ESLint, CSS checks, and all 120 tests passed. The 404 and contact pages passed desktop/mobile checks in light and dark themes, with no horizontal overflow or serious/critical automated accessibility findings. [Artwork sources and prompts](art/ink-sketches.md).

## 2026-10-24 — Live on chrislanejones.com

Status: pushed to `main`, which deploys chrislanejones.com.

- This repo became the live site, with the production Convex functions. The admin drives the nav, footer columns, social links, clients, projects, conferences, career timeline, résumés, SEO and blog posts.
- Résumés (PDF and Word) and one MP3 per blog post upload through UploadThing; posts play their narration in a ported Image Horse player.
- Security pass: admin-only writes and lists, an UploadThing-only allowlist for stored URLs, HSTS, and `media-src` for blog audio.
- New day and night homepage stills from the 3D town, WebP images across the site, site-wide reduced motion, a skip link and larger touch targets.
- Phones and tablets: the radio's tuner gets its own row, the three tool groups sit above the icons, and the ramblings stack above the postcards.
- "Past & present." and the About page's conference trail share one paged logo board (`logo-board.tsx`); its page dots follow the screen width. Conference logos on /conferences are larger.
- The footer's beach umbrella is redrawn with domed panels and a scalloped edge.
- Sand game: any dry sand on screen is buildable (up to 17 by 13 spots, not just the 9 by 7 middle). The flag box sits on a low rise near the frame's left edge, and the wash stops along the rise's curved edge (`sandbox/ledge.ts`).
- /conferences and the blog: the search field takes the full width on phones.
- Radio: the silver body uses a soft brushed grain instead of 1px stripes that banded on phones; volume runs through a gain node (iOS ignores an audio element's volume) and starts at 70 on touch screens; on phones the knobs spread across their row with FM / AM and a lit TAPE lamp just above them.
- Homepage: "My ramblings." sits above its paper like "Wish you were here.", with the quote at the top of the card.
- Large screens (1280px and up): the radio becomes a stereo boombox with a speaker either side of the deck ("COASTAL" and "STEREO"). The tuner's FM numbers span the whole display. The ramblings card is shorter on desktop.
- Sand game: the loading bucket from the beach site is back, counting 1% to 100% and filling for at least 400ms.
- Blog: the beach-town post shows the radio on desktop, tablet and phone.

Validation: TypeScript, ESLint and the CSS drift check (`pnpm check:css`) passed; layouts checked at 344, 390, 768 and 1280px.

## 2026-10-21 — Documentation and portfolio maintenance

Status: committed on `design/beach-homepage`; this entry does not assert a production release.

- Replaced the long project README with a chapter index, nine handbook chapters and an architecture-decisions chapter. Added ADR-010 through ADR-020 as retrospective draft records.
- Preloaded Browser Tabs links on the server, retained live updates, and added category navigation and grouping.
- Removed generated modification dates from sitemap entries without tracked content-update dates.
- Updated dependencies and the pnpm lockfile, retaining TypeScript 6 and a compatible Effect 3 override for UploadThing.
- Refreshed About media and changed Site History to updated still images.
- Incorporated PR #47 from `beach/main`, retaining its hero, other page banners and résumé framing while preserving the local About and Site History changes.

Validation: frozen-lockfile installation, TypeScript, ESLint, all 69 tests across six files, and the production build passed. The production dependency audit reported no known vulnerabilities.

The full dependency audit reports one high-severity development dependency finding in `braces`, reached through the Next.js ESLint plugin and `fast-glob` ([GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm)); pnpm reports no patched version. Installation also reports ignored build scripts for `@clerk/shared` and `core-js`. The build reports the existing `middleware` convention's deprecation in favor of `proxy`.
