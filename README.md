<p align="center">
  <img src="./assets/logowhlarge.png" alt="GilTube" width="430">
</p>

<p align="center">
  A self-hosted video, short-form, movie, series, live-streaming, and high-resolution music platform.<br>
  Built as a full-stack portfolio project and operated as a real multi-service deployment.
</p>

<p align="center">
  <a href="https://giltube.gilservers.com"><strong>Open GilTube</strong></a>
  ·
  <a href="https://github.com/gil-666">Developer profile</a>
</p>

<p align="center">
  <img alt="Nuxt 4" src="https://img.shields.io/badge/Nuxt-4-00DC82?logo=nuxtdotjs&logoColor=white">
  <img alt="Vue 3" src="https://img.shields.io/badge/Vue-3-4FC08D?logo=vuedotjs&logoColor=white">
  <img alt="Go" src="https://img.shields.io/badge/API-Go-00ADD8?logo=go&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white">
  <img alt="Redis" src="https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-installable-5A0FC8?logo=pwa&logoColor=white">
</p>

## Live application

**Public URL:** [https://giltube.gilservers.com](https://giltube.gilservers.com)

**API documentation:** [English](./API.md) · [Español](./API-es.md)

The public instance is the working product, not a static design mockup. It runs the Nuxt SSR application, Go API, PostgreSQL, Redis-backed jobs and presence, FFmpeg media workers, persistent media storage, and an Nginx gateway behind the production edge.

<p align="center"><strong>Desktop</strong></p>

<p align="center">
  <img src="./public/giltube-desktop.png" alt="GilTube desktop home screen" width="100%">
</p>

<p align="center"><strong>Mobile</strong></p>

<p align="center">
  <img src="./public/giltube-mobile.png" alt="GilTube mobile home screen" width="380">
</p>

## What GilTube is

GilTube began as a video-sharing application and grew into a broader media platform. One account can own multiple channels, upload videos, post vertical Geels, broadcast live, organize a movie or episodic catalog (GilFlix), publish music releases, and participate socially without splitting those identities across separate products.

The project is designed around the entire media lifecycle:

1. Ingest a large source file without depending on one oversized HTTP request.
2. Inspect its streams and metadata with FFprobe.
3. Queue durable background work through Redis.
4. Produce adaptive playback formats with FFmpeg.
5. Preserve language, ownership, rights, and catalog relationships in PostgreSQL.
6. Deliver responsive SSR pages, installable PWA behavior, and rich link previews.
7. Recover interrupted work and distribute encoding across more than one machine.

## Product capabilities

### Video platform

- Chunked uploads suitable for large files and Cloudflare request limits. Interrupted uploads resume: the browser asks the API for an unfinished session of the same file and sends only the missing chunks, and each chunk retries with backoff through network outages.
- Adaptive HLS playback with source-aware renditions from SD through 4K/8K when available.
- Video.js controls, manual quality selection, Picture-in-Picture, keyboard controls, and remembered language preferences.
- One Audio & subtitles panel on desktop widths: audio tracks and subtitle tracks side by side, with the styled-subtitles switch at the bottom. Phone widths keep the settings sheet.
- Styled subtitles: tracks that came from ASS files are drawn with libass (JASSUB) using the video's embedded fonts, with a per-browser on/off switch and fallback to the WebVTT track in Picture-in-Picture or when fonts or the renderer are missing.
- HDR playback: when a title has an HDR ladder, HDR-capable displays with HEVC decoding get an HDR toggle in the quality menu, with automatic fallback to SDR if the HDR stream fails.
- HEVC above 1080p: SDR titles can also publish `master-hevc.m3u8` (HEVC qualities above 1080p, H.264 below). The player uses it when the browser decodes HEVC Main10 and falls back to `master.m3u8` for the session if it fails.
- A stats overlay with resolution, rendition bitrate, codecs, buffer health, dropped frames, stalls, network activity, and live latency.
- Source-aspect-aware encoding and quality badges for landscape, portrait, square, and non-standard resolutions.
- Upload progress, durable transcode status, resumable encoding, custom thumbnails, generated thumbnails, and downloadable qualities.
- Mature-content interstitials that stop playback until acknowledged.
- A timeline clip editor with zoom, trimming handles, preview, and publishing of clips up to 30 seconds.
- Clips, threaded comments, comment likes, GIF replies, video likes and public dislikes, watch history, and recommendations.
- Timestamps such as `1:23` or `1:02:03` in descriptions and comments become links that play the video from that point.
- Public, unlisted, and private playlists with ordering and continuous queue playback.
- Accent-insensitive search across videos, channels, movies, and series, including Spanish movie and series titles.
- Related videos on the watch page and channel subscriptions with a dedicated subscriptions feed.
- A rotating featured-content hero on the home page for videos, live streams, movies, and series.
- A dedicated not-found state for missing or unavailable videos.

### Geels

- Geels are vertical shorts: portrait or square videos up to 3 minutes are treated as Geels automatically.
- `/geels` is a snap-scrolling vertical feed (wheel, keys, buttons) that preloads the next Geel, loops, and keeps the address bar on the current Geel. The ranked feed remembers what each viewer watched and boosts new Geels.
- Likes with animations and double-tap hearts, public dislikes, a comments drawer with GIFs, share, and subscribe.
- Clips of regular videos also play in the feed as a looped range with a "clipped by" line; landscape sources start cropped to 9:16 with a full-frame toggle.
- Sounds: published GilTube Music tracks can be used as Geel sounds (per-release "Allow in Geels" flag), and `/geels/sound/:id` lists the Geels that use a sound.
- A web creator at `/geels/create`: record clips with the browser camera (15 s, 60 s, or 3 min, with speed, countdown, and front/back flip) or upload a file, add a sound, then pick the sound start, volume mix, cover frame, caption, channel, visibility, and 18+ flag. The server composes the clips and mixes the sound before the normal encode.
- Geels appear in their own Home shelf, in recommendations and related videos with a Geels mark, and in a Geels tab on channel pages (Geels and clips in a 9:16 grid). Opening a Geel at `/video/:id` redirects to the Geels player.

### Channels and accounts

- Multiple channels under one account with a database-synced default channel.
- Fast channel switching from desktop and mobile account panels.
- Channel avatars, backdrops, generated responsive image variants, verification, analytics, and custom HTML/CSS themes for the header and content background. Ready-made theme presets live in `docs/channel-theme-presets/`.
- Subscribe and unsubscribe as the active channel.
- Separate account and channel identity: switching a channel does not require a second login.
- Email/password authentication, GilID OAuth integration, and WebAuthn passkeys.
- Account-level playback-language and music-quality preferences synchronized across devices.

### GilFlix: movies and series

- GilFlix (`/gilflix`) is one section for movies and series: a combined hero and rows (continue watching, movies, series, then genre rows mixing both), with Movies and Series tabs at `/gilflix/movies` and `/gilflix/series`. Old `/category/movies` and `/category/series` links redirect there.
- Posters, backdrops, cast, directors, synopsis, runtime, and watch progress, with `?movie_id=` / `?series_id=` deep links into detail panels.
- Members-only playback: guests can browse GilFlix and see titles, artwork, and metadata, but playing a movie or episode requires an account. The watch page shows a sign-in panel instead of the player.
- Title logos from TMDB replace the text title on the watch page, catalog hero, and detail panel (episodes add season, episode, and episode title underneath). Logos follow the viewer's language with an English fallback.
- Spanish metadata: Spanish titles, synopses, and genres for movies, series, and episodes come from TMDB translations and are served on Spanish pages (`?lang=es`), including Continue watching.
- IMAX versions: a movie can have an alternate IMAX picture that plays with the main version's audio and subtitles. The player offers a 16:9 / IMAX switch next to the HDR toggle, switches at the current position, and remembers the choice; IMAX badges show on the watch page and detail panel.
- Fluid detail windows with sticky artwork/title/quality headers and scrollable metadata.
- Expandable long synopses and media capability summaries for maximum quality, audio languages, and caption languages.
- Episode grouping by season, episode reordering, original filename visibility, trailers, intro timing, and community intro-skip suggestions.
- Automatic intro detection that matches audio across a season's episodes, applies timings anchored to a manually timed episode, and sends the rest to Intro suggestions for review.
- An optional platform playback intro clip that plays before movies and episodes, with admin-controlled skipping, and is skipped when a viewer clicks through to the next episode.
- HDR and 5.1 surround badges next to the maximum-quality badge in catalog detail windows.
- Content ratings with descriptors, resolved automatically from TMDB or set manually by an administrator.
- Existing user uploads can be linked into the catalog without transferring video ownership.
- Catalog-linked videos are protected from accidental deletion until the registry relationship is removed.
- Alternate audio and subtitle tracks can be attached, labeled, made default, downloaded, replaced, delayed, trimmed, and synchronized.
- Track labels: duplicate copies of one audio mix publish once, remaining tracks are labeled by what tells them apart (title words, source format, bitrate, forced or regional subtitles), and audio and subtitle names are shown in the site language.
- Dolby Atmos (E-AC-3 JOC) tracks are copied bit for bit into separate Atmos master playlists for Atmos-capable players; browsers keep the AAC masters.
- Online subtitles: each movie or episode is matched through TMDB and searched on OpenSubtitles and SubDL, with English and Latin American Spanish listed first. Results are ranked by release match, frame rate, trusted uploaders, and downloads; machine translations come last. New titles get the best English and Latin American Spanish subtitles automatically.
- Automatic subtitle sync: a subtitle is lined up with the speech in the video's soundtrack, correcting a constant offset (such as extra studio logos) and 24/23.976/25 fps mismatches. It changes nothing unless the match is unambiguous and every part of the film agrees, so a release with a different cut is refused rather than half-fixed.
- Every subtitle carries an `X-TIMESTAMP-MAP` for its video's real start time, so cues are timed correctly in every player without manual delays.
- Saved audio and caption language preferences fall back gracefully when a requested language is unavailable.

### Live streaming and watch parties

- RTMP and browser-based WHIP publishing through MediaMTX.
- HLS live playback, live presence, viewer counts, channel chat, detachable chat windows, and stream-key rotation.
- Scheduled streams with a countdown on the channel's live page, custom stream thumbnails, and optional adaptive live transcoding.
- Live polls in the chat panel: the streamer creates and ends them, and viewers vote.
- Optional DVR recording that becomes a normal GilTube VOD after a stream ends.
- Redis-backed recording leases prevent multiple workers from recording the same live stream.
- Synchronized watch parties with host controls, shared queues, chat, invitations, visibility settings, and saved progress.

### GilTube Music

<p>
  <img src="./assets/giltube-music-logo-full.png" alt="GilTube Music" width="360">
</p>

- A distinct music experience with home, search, library, artist, release, and track pages.
- Albums, EPs, and singles with release-level copyright, phonogram, territory, and publishing-rights confirmation.
- Music-only artists are supported; an artist may optionally map to one primary GilTube channel.
- FLAC, WAV, ALAC, MP3, AAC, M4A, OGG, and Opus ingestion.
- Original lossless masters are retained while 128, 256, and 320 kbps AAC versions are generated for constrained bandwidth.
- Auto, Low, Medium, High, and Maximum playback preferences; Maximum can serve the original lossless master.
- Hi-Res Audio presentation includes detected bit depth and sample rate.
- Persistent queue, shuffle, repeat, volume, full player, mini-player, cover-art motion, and mobile swipe navigation.
- Members-only listening: guests can browse releases and artists, but playback requires an account. The player asks guests to sign in, and the lossless stream URL carries the session token because `<audio>` cannot send headers.
- Featured artists read from the masters' tags, editable in admin, and shown on tracks; multi-disc releases get disc separators in track lists.
- Synced and plain lyrics, LRCLIB lookup by every credited artist plus a scored title search, active-line scrolling, and click-to-seek karaoke interaction.
- Official music videos can link a track to an existing GilTube video without duplicating the media.
- Quick Upload accepts multiple tracks, reads file metadata, extracts embedded artwork, resolves conflicting tag sources, and creates ordered releases in one workflow.
- Release and track pages render SSR metadata for title, artist, description, and social cover previews.

### Administration and media operations

- The admin page groups its sections in a sidebar (Community, Catalog, Media pipeline, Site; a grouped dropdown on small screens), and the open section is kept in `?tab=` so reloads, links, and back/forward keep it.
- User and channel moderation, admin promotion, suspension, bans, giving or removing a channel's verified check, and catalog management.
- Video, movie, series, artist, release, and track editors. Series can attach an existing video as an episode.
- Durable transcode jobs split into tasks (preparation, each SDR quality, each HDR quality) that run on different workers at once, with progress per task, pause/cancel controls, retries, recovery after restart, and completed-rendition detection. Videos become playable as soon as the 1080p rendition is published.
- HDR sources get an SDR master task: the source is decoded and tone-mapped once, and the lower SDR qualities are encoded from that master instead of each tone-mapping the HDR source. If the master task cannot run, its qualities fall back to plain SDR tasks.
- A scheduler that gives each task to the worker that would finish it soonest, from each worker's measured encode, decode, and tone-mapping speed, its current load, and the time to download the source.
- Worker management: enrollment codes, downloadable worker releases for Linux, Windows, and macOS with automatic updates, per-worker roles (video transcoding, adaptive live encoding), detected encoders and measured speeds, per-worker SDR/HDR quality limits, scheduling toggles, and revocation.
- Featured-content curation with ordering, custom copy, and optional notifications.
- Home-page promotions (house ads such as GilServers Games titles): a row as tall as a poster row with a logo, a partner logo on a Polaroid card, optional flying-sprite and coast-and-lighthouse effects, a custom Persona 3 Reload soundtrack banner with Listen and Apply theme buttons, theme colors, Spanish text, placement between the catalog rows, scheduling, and view/click stats.
- Playback-intro upload and settings, plus intro-detection runs and intro-suggestion review for series.
- Authorized torrent ingest through qBittorrent plus direct single-file and multi-file local ingest, with resumable local uploads.
- An IMAX import wizard in Media Ingest: imports a movie and its IMAX version, measures the offset between them, and can add extra audio and subtitle tracks from the IMAX source.
- Automatic episode inference from filenames, manual mapping, exclusions, bulk attachment, and post-ingest episode reordering.
- Audio and subtitle extraction from ingested files, bulk episode linking, timing adjustment, and cross-source synchronization.
- Online subtitle search, automatic fetching, and Sync to audio for every movie and episode subtitle track.
- Completed source files can be deleted to reclaim storage while retaining ingest history.
- YouTube mirror administration through yt-dlp, including access control for the public Import from YouTube page (everyone, allow-list, or off; per-user allow or revoke; daily limit, maximum length, and maximum quality).
- GilAds banner/video placements and event reporting.
- Responsive image generation and backfill tools for previously uploaded avatars, backdrops, thumbnails, artist images, and cover art.

### Platform experience

- Nuxt server-side rendering for public pages and social metadata.
- Installable PWA with a custom Workbox service worker, push notifications, and controlled media caching.
- English and Spanish localization, including admin and media workflows. English is served without a prefix and Spanish under `/es`.
- Spanish pages also request Spanish catalog metadata (`?lang=es`), and the cached catalog is dropped when the site language changes.
- Digital Asset Links (`/.well-known/assetlinks.json`) for the GilTube Android app. The API also serves the app's self-hosted over-the-air updates (Expo Updates protocol).
- A `/download` page with the GilTube for Windows desktop app (version, size, download) and GilTube for Android early access: visitors join closed testing with a Google account email and follow live progress until the app is installed. "Get the app" appears in the sidebar and mobile menu, and is hidden inside the desktop app.
- GilTube for Windows integration: when the site runs inside the desktop app, the watch page gets a Save offline panel (quality tiles and audio-language chips, with live progress), the sidebar gets a Downloads entry for the app's offline library, and a banner offers to restart when an app update is ready. Nothing changes in a normal browser.
- A public Import from YouTube page (`/import-youtube`) where allowed users import a YouTube video into one of their own channels after confirming they have the rights, within the limits set by an administrator.
- News panels: admins publish Markdown announcements with an optional call to action that show as a panel on startup, send a silent (in-app only) or loud (push) notification, or both; scheduled start/end, per-user dismissal, and a News admin tab with live preview. Shared with the mobile app.
- Personal site themes: GilTube ships built-in themes (GilTube Crimson, Midnight Aurora, Synthwave, Paper & Ink, Persona 3 Reload) next to the default look, and each account can also pick primary, accent, and background colors, and the whole UI (surfaces, text, brand buttons, selection states) is derived from them, including light backgrounds. Themes can also carry a background image (shown at 40% behind the page color, with blur and cover/tile options), a gradient, a corner style, one of six fonts, and an ambient effect: CSS particles (snow, sparkles, bubbles, starfield) or one of twelve animated backgrounds adapted from [Vue Bits](https://vue-bits.dev) (Aurora, Silk, Plasma, Balatro and more, MIT + Commons Clause; see `app/components/themes/backgrounds/vendor/`). Effects are tinted with the theme colors, have an adjustable strength, load only when used, and turn off for reduced motion. A menus style option can switch the sidebar, dropdowns, list rows, section titles, and page changes to Persona menus styled after Persona 3 Reload, which the Persona 3 Reload built-in uses together with its background image. Themes can be shared by link (installs stay linked, so the creator's edits reach everyone using them) and exported or imported as `.giltheme.json` files. The active theme is cached in a cookie so pages render in it on the server without a flash.
- User-agent-aware mobile navigation with music-specific navigation inside GilTube Music.
- Desktop, phone, and tablet layouts built as operating interfaces rather than separate demo pages.
- Accessible labels, focus states, semantic controls, and reduced accidental interaction during swipe gestures.

## Architecture

```mermaid
flowchart LR
    Browser[Browser / installed PWA] --> Edge[Cloudflare / TLS edge]
    Edge --> Gateway[Nginx gateway]
    Gateway --> Nuxt[Nuxt 4 SSR frontend]
    Gateway --> API[Go + Gin API]
    Gateway --> Media[(Shared media storage)]
    Gateway --> MediaMTX[MediaMTX live HLS / WHIP]

    Nuxt -->|internal SSR requests| API
    API --> Postgres[(PostgreSQL)]
    API --> Redis[(Redis queues, presence, leases)]
    API --> QB[qBittorrent]
    API --> MediaMTX
    API --> GilID[GilID OAuth]
    API --> GilAds[GilAds]

    Postgres -->|transcode tasks| Worker1[Primary FFmpeg worker]
    Postgres -->|transcode tasks| Worker2[Secondary FFmpeg worker]
    Redis --> Worker1
    Redis --> Worker2
    API -->|HTTPS worker API| Worker3[Enrolled PC workers<br/>Windows / macOS / Linux]
    API --> Subs[OpenSubtitles / SubDL]
    Worker1 --> Media
    Worker2 -->|NFS| Media
```

### Request model

- Browser API calls use the same-origin `/api/v1` path through Nginx.
- Nuxt SSR requests use `NUXT_API_INTERNAL_URL` to reach the API directly over the container network.
- Static video renditions are served from shared storage under `/videos/`.
- Protected music masters and generated audio variants are served through `/music-assets/` and API-controlled master endpoints.
- Live WHIP and HLS paths are routed to MediaMTX, while `/live/:channelId` remains a Nuxt page route.

### Media storage

The production layout separates small service state from large media:

```text
/srv/giltube/
  postgres/                 PostgreSQL data
  redis/                    Redis append-only data

/mnt/storage/giltube/data/
  output/                   HLS video, music masters, and generated renditions
  downloads/                Prepared downloads
  uploads/                  Chunked upload sessions
  staging/                  Temporary ingest and transcode work
  avatars/                  Avatar image sets
  channel-backgrounds/      Channel backdrop image sets
```

Secondary workers mount the media root over NFS and take tasks from the same PostgreSQL queue. Enrolled PC workers need no shared storage: they download each source once over the authenticated worker API and upload their renditions back. This keeps one authoritative media copy while allowing encoding capacity to scale horizontally.

## Media pipelines

### Video upload and transcode

```text
Browser chunks
  -> upload session
  -> finalized source file
  -> PostgreSQL video record
  -> transcode job
  -> FFprobe stream inspection and a task plan (prep + one task per quality)
  -> tasks encoded in parallel on the workers the scheduler picks
  -> FFmpeg HLS renditions + audio/subtitle metadata + thumbnails
  -> master playlists rebuilt as each task publishes
  -> playable at 1080p, complete when every task has finished
```

The worker does not upscale merely to fill a standard ladder. It determines available outputs from both source dimensions, which lets non-standard 4K media retain the correct quality classification. HDR sources can be tone-mapped to BT.709 for the standard `master.m3u8`. HDR titles also publish a `master-hdr.m3u8` (HEVC Main10, fMP4), which the player only requests on HDR displays whose browser can decode HEVC. Instead of each SDR quality tone-mapping the HDR source on its own, an SDR master task tone-maps it once and the lower SDR qualities are encoded from that master. SDR sources above 1080p can also get HEVC Main10 renditions, listed in `master-hevc.m3u8`, while `master.m3u8` stays unchanged.

Hardware encoders use per-title bitrates: the worker probes each source and aims at the bitrate a constant-quality software encode would need, never above the ladder. Master playlists advertise each rendition's measured bitrate instead of the nominal ladder figure. ASS subtitle tracks keep their original file next to the WebVTT, and the source's embedded fonts are stored once by content hash with a per-video `fonts.json` for the styled-subtitle renderer. Interrupted work is resumable: completed variants with valid playlists and segments are skipped on retry.

### Music ingest

```text
Chunked audio upload
  -> master retained in its original format
  -> FFprobe codec / container / sample rate / bit-depth detection
  -> AAC 128k + 256k + 320k encodes
  -> optional embedded cover extraction
  -> release publication
```

The player selects a stream from the user's saved preference and network conditions. Lossless delivery goes through an API endpoint that supports range requests rather than exposing the master directory directly.

### Online subtitles

```text
Movie or episode
  -> TMDB match (movie by title and year; episode by series, season, and number)
  -> OpenSubtitles + SubDL search, ranked by language, release, frame rate, and downloads
  -> download, season-pack unzip, UTF-8 conversion, WebVTT
  -> speech profile of the soundtrack (cached per video) and offset / frame-rate fit
  -> X-TIMESTAMP-MAP for the video's start time
  -> HLS subtitle rendition in master.m3u8
```

Spanish uploads are told apart as Latin American or Spain from each provider's language codes and, for the many that only say "Spanish", from release names and uploader notes. The automatic fetch records each attempt, so a subtitle an administrator deletes is not added back.

### Alternate language ingest

Media Ingest can inspect a second source, list its audio and subtitle streams, infer episode matches from filenames, and append selected tracks to existing movies or episodes. The synchronization editor compares original and added audio and applies delay or start trimming without replacing existing tracks.

## Technology stack

| Layer | Technology |
| --- | --- |
| Web application | Nuxt 4, Vue 3, TypeScript |
| Styling | Tailwind CSS with a shared zinc neutral scale and the Inter typeface, plus scoped component CSS |
| Video playback | Video.js, HLS.js, videojs-contrib-quality-levels, JASSUB (libass) for styled subtitles |
| Music playback | Native audio element with a global Vue player state |
| Charts | Chart.js and vue-chartjs |
| Localization | `@nuxtjs/i18n` with `en-US` and `es-MX` catalogs |
| PWA | `@vite-pwa/nuxt`, Workbox inject-manifest service worker, Web Push |
| API | Go 1.25, Gin |
| Database | PostgreSQL 16 |
| Queue and realtime state | Redis 7 |
| Media processing | FFmpeg and FFprobe, optional VA-API hardware acceleration |
| Live media | MediaMTX, RTMP, WHIP/WebRTC ingest, HLS playback |
| External ingest | qBittorrent and yt-dlp |
| Authentication | Password auth, GilID OAuth, WebAuthn/passkeys |
| Deployment | Multi-stage Docker builds, Docker Compose, Nginx, NFS |

## Frontend repository

This repository contains the Nuxt application. The API and media-worker services are maintained separately.

```text
giltube-frontend/
  app.vue                   Application shell: desktop/mobile navigation and global players
  app/
    components/             Shared UI, players, clip editor, Geels, GilFlix catalog, live, promotions, desktop app, ads, and admin tools
    composables/            Music player, metadata, site theme, desktop app, Android access, app install, easter eggs
    service/                Typed API clients grouped by product domain
    utils/                  Media URLs, auth session, playback intro, content ratings, title logos, track labels, timestamps, formatting
  assets/                   GilTube, GilTube Music, and Hi-Res branding
  components/               Locale picker
  docs/                     Channel theme presets (copy-paste header and content HTML/CSS)
  i18n/locales/             English and Spanish message catalogs
  layouts/                  Minimal blank layout
  middleware/               Locale-prefix redirects and the Geels redirect from /video/:id
  pages/                    File-based Nuxt routes
  plugins/                  Client plugins: playback-intro audio unlock, catalog content language
  public/                   PWA icons, screenshots, Android asset links, and static assets
  service-worker/sw.ts      Runtime caching and push-notification behavior
  nuxt.config.ts            SSR, i18n, PWA, Tailwind theme, and runtime configuration
  Dockerfile                Node 22 production image
```

### Important routes

| Route | Purpose |
| --- | --- |
| `/` | Personalized and catalog home |
| `/video/:id` | Video, movie, or episode playback (Geels redirect to `/geels/:id`) |
| `/geels`, `/geels/:id` | Vertical Geels feed |
| `/geels/create` | Geels creator (camera recording or upload, sound, review, post) |
| `/geels/sound/:id` | A sound and the Geels that use it |
| `/gilflix` | GilFlix home for movies and series |
| `/gilflix/movies`, `/gilflix/series` | GilFlix Movies and Series tabs |
| `/channel/:id` | Channel videos, Geels and clips, and linked music |
| `/music` | GilTube Music home |
| `/music/releases/:slug` | Album, EP, or single details |
| `/music/artists/:slug` | Artist catalog |
| `/live/:channelId` | Live playback, chat, polls, and scheduled-stream countdown |
| `/go-live` | Stream setup, scheduling, thumbnails, and stream keys |
| `/watch-party/:id` | Synchronized room and queue |
| `/subscriptions` | Subscribed channels and their latest videos |
| `/account-settings` | Account, music quality, themes, passkeys, and sign-in settings |
| `/themes/:code` | Shared theme preview and install |
| `/news/:id` | News item page (startup panels and news notifications link here) |
| `/import-youtube` | Import a YouTube video into one of your channels |
| `/download` | GilTube for Windows download and Android early access |
| `/dashboard` | Channel video management and analytics |
| `/my-channels` | Channel switching and editing |
| `/admin` | Grouped sections selected with `?tab=`: users, channels, videos, movies, series, intro suggestions, media ingest, YouTube mirrors, transcode jobs, workers, featured content, news, promotions, and playback intro |
| `/admin/music` | Music rights and catalog administration |

## Local development

### Requirements

- Node.js 22 and npm
- A running GilTube API
- PostgreSQL and Redis for the backend
- FFmpeg/FFprobe for uploads and playback assets
- MediaMTX only when testing live streaming
- qBittorrent only when testing torrent-based Media Ingest

### Install and start the frontend

```bash
git clone https://github.com/gil-666/giltube-frontend.git
cd giltube-frontend
npm ci

NUXT_API_INTERNAL_URL=http://localhost:8080/api/v1 \
NUXT_PUBLIC_SITE_URL=http://localhost:3000 \
NUXT_PUBLIC_LOCAL_UPLOAD_BASE_URL=http://localhost:8080/api/v1 \
npm run dev
```

Nuxt starts on `http://localhost:3000`. Browser-side requests intentionally use `/api/v1`, so a complete local environment must route that same-origin path to the Go API. The production Docker stack handles this through Nginx. When running services manually, use an equivalent local reverse proxy.

### Available commands

```bash
npm run dev       # Nuxt development server
npm run build     # Production SSR build
npm run preview   # Run the production build locally
npm run generate  # Generate supported static output
```

`npm ci` also runs `nuxt prepare` through the `postinstall` script.

There is currently no frontend unit-test or lint script in `package.json`. Backend route and media-capability tests live with the Go service.

## Runtime configuration

### Frontend

| Variable | Purpose |
| --- | --- |
| `NUXT_API_INTERNAL_URL` | API URL used by server-side rendering, normally `http://api:8080/api/v1` in Compose |
| `NUXT_PUBLIC_SITE_URL` | Canonical public origin used for metadata and share previews |
| `NUXT_PUBLIC_LOCAL_UPLOAD_BASE_URL` | Browser-reachable direct API used by the admin Local Upload option |
| `VITE_API_BASE_URL` | Build argument (Docker default `/api/v1`) baked in at build time and used as a prefix for some media and upload URLs; normal browser API traffic is same-origin `/api/v1` |

### Backend service groups

The backend requires environment values for these groups. Secrets belong in untracked environment files or a secret manager.

| Group | Representative variables |
| --- | --- |
| Core | `PORT`, `SITE_URL`, `DATABASE_URL`, `REDIS_URL` |
| Media paths | `GILTUBE_DATA_DIR`, `GILTUBE_OUTPUT_DIR`, `GILTUBE_DOWNLOADS_DIR`, `GILTUBE_UPLOAD_DIR`, `GILTUBE_STAGING_DIR` |
| Live | `MEDIAMTX_RTMP_URL`, `MEDIAMTX_HLS_BASE_URL`, `MEDIAMTX_API_URL`, `MEDIAMTX_WEBRTC_URL` |
| Passkeys | `WEBAUTHN_RP_ID`, `WEBAUTHN_RP_ORIGINS`, `WEBAUTHN_RP_DISPLAY_NAME` |
| OAuth | `GILID_CLIENT_ID`, `GILID_CLIENT_SECRET`, redirect and provider URLs |
| Push | `PUSH_ENABLED`, `PUSH_SEND_ENABLED`, VAPID public/private keys and subject |
| Media Ingest | qBittorrent URL, username, password/API key, and save path |
| Metadata and subtitles | `TMDB_API_KEY`, `OPENSUBTITLES_API_KEY` (plus optional `OPENSUBTITLES_USERNAME`/`OPENSUBTITLES_PASSWORD`), `SUBDL_API_KEY`, `SUBTITLE_AUTO_LANGUAGES` |
| Encoding | `GILTUBE_PER_TITLE` (`off` restores the fixed ladder bitrates for hardware encoders) |
| Apps | `GILTUBE_DESKTOP_RELEASE_DIR`, `GILTUBE_MOBILE_UPDATES_DIR`, `ANDROID_PACKAGE`, and `APP_TESTERS_GROUP` / `APP_TESTERS_ADMIN` / `APP_TESTERS_CREDENTIALS_FILE` for Android closed-testing sign-ups |
| Advertising | GilAds base URL, serving path, and events path |

Never use development credentials in a public deployment. Passkeys and browser push require a secure origin, except for browser-supported localhost development cases.

## Production deployment

The production frontend uses a two-stage Node 22 Docker image: the first stage runs `nuxt build`; the second contains only Nitro's `.output` server. The full stack is deployed with Compose:

- **PostgreSQL** and **Redis** persist on the primary machine's SSD.
- **API**, **worker**, **frontend**, and **Nginx gateway** run as separate containers.
- Large media lives on an HDD pool and is mounted read/write by workers.
- Secondary workers mount the same media over NFS and share the database and Redis.
- Enrolled Windows, macOS, and Linux PCs encode over the HTTPS worker API and update themselves when a new release is deployed.
- `/dev/dri` can be passed to Linux workers for VA-API acceleration.
- Nginx serves generated video files directly and proxies API, music-master, SSR, and live traffic to the responsible service.
- Cloudflare fronts [giltube.gilservers.com](https://giltube.gilservers.com); uploads remain chunked so large files do not depend on one proxy request.

Only expose HTTP/HTTPS publicly. PostgreSQL, Redis, and NFS must remain restricted to trusted hosts or the private LAN.

## Rights and ownership model

GilTube does not treat ingest as permission to publish. Music releases require explicit confirmation that GilTube has publishing rights, and rights/copyright metadata belongs to the release so every track inherits the same source of truth.

Movie and series registries may reference videos uploaded by ordinary users, but that relationship does not transfer ownership. The original channel remains the owner. While referenced by a catalog registry, destructive video deletion is blocked; deleting the registry lets an administrator choose whether the original upload should remain available.

Media Ingest is intended only for content the operator is authorized to process and publish.

## Engineering decisions worth noting

- **Same-origin media delivery:** public paths stay stable while SSR uses a private service URL.
- **Durable work instead of request-bound encoding:** uploads finish before heavy FFmpeg jobs run.
- **Idempotent recovery:** completed HLS variants are detected and reused after worker interruption.
- **Measured, not guessed, placement:** workers benchmark their own encoders, and each task goes to the worker that would finish it first, so a 4K HDR encode lands on the strong GPU while a smaller machine takes the lower qualities.
- **Expensive work done once:** HDR sources are tone-mapped once into an SDR master that feeds the lower SDR qualities, and alternate movie versions reuse the main version's audio and subtitles.
- **Timing fixed at the source:** subtitles carry the video's real start time, and fetched subtitles are aligned to the audio, instead of relying on per-track manual delays.
- **One source of ownership truth:** catalogs link to videos instead of silently reassigning them.
- **One master, several delivery formats:** music preserves archival quality while adapting to bandwidth.
- **Shared storage, independent compute:** workers scale without maintaining divergent media copies.
- **Mobile behavior based on device context:** compact navigation is selected from the mobile user agent, not merely a narrow desktop viewport.
- **Image sets by display role:** uploaded artwork is normalized into multiple JPEG variants and the client requests the appropriate size.

## Project status

GilTube is an actively developed personal platform and portfolio project. The public deployment may contain experimental features, private catalog entries, or operational tools that require an authenticated/admin account. The screenshots in this repository are representative and may trail the current interface.

No open-source license is currently included. The repository is publicly viewable for portfolio and review purposes; that does not grant permission to redistribute the code or hosted media.

---

Built and operated by [gil-666](https://github.com/gil-666).
