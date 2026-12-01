// Styled (ASS/SSA) subtitles rendered with libass (JASSUB), the way a desktop
// player shows them: karaoke effects, typesetting and the file's own fonts.
//
// The worker keeps each ASS track's original next to its WebVTT
// (captions/<n>/captions.source.ass) and the video's embedded fonts in the
// shared /videos/fonts/ directory, listed by <video>/fonts.json. The text track
// stays "showing" so menus, preferences and picture-in-picture keep working;
// only its native rendering is hidden while libass draws the track.

const STORAGE_KEY = 'giltube_styled_subtitles'
const ACTIVE_CLASS = 'giltube-styled-subtitles-active'
const DELAY_TAG = '#EXT-X-GILTUBE-SUBTITLE-DELAY-MS:'
const STYLED_FILE = 'captions.source.ass'
const READY_TIMEOUT_MS = 20000

type FontEntry = { file: string, names: string[] }
type StyledTrack = { content: string, delayMs: number }

export type StyledSubtitlesController = {
  /** Re-evaluate the showing track; call on track, source and toggle changes. */
  sync: () => void
  /** Whether the showing track has a styled version (drives the menu toggle). */
  available: () => boolean
  enabled: () => boolean
  setEnabled: (enabled: boolean) => void
  dispose: () => void
}

export const readStyledSubtitlesEnabled = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) !== '0'
  } catch {
    return true
  }
}

// Text the default (Latin) fallback font cannot draw. A track that needs a
// font the file does not embed falls back to plain subtitles when it has such
// text: VLC would use system fonts there, which a browser renderer cannot.
const NEEDS_SYSTEM_FONT = /[֐-ࣿऀ-෿฀-࿿ᄀ-ᇿ⺀-鿿가-힯豈-﫿︰-﹏＀-￯]/

const normalizeFontName = (name: string) => name.trim().replace(/^@/, '').toLowerCase()

// Fonts an ASS script asks for: style fonts and inline \fn overrides.
export const scriptFontNames = (content: string) => {
  const names = new Set<string>()
  const formatMatch = content.match(/^\[V4\+? Styles\][\s\S]*?^Format:\s*(.+)$/m)
  const fields = formatMatch?.[1]?.split(',').map(field => field.trim().toLowerCase()) || []
  const fontIndex = Math.max(fields.indexOf('fontname'), 0) || 1
  for (const match of content.matchAll(/^Style:\s*(.+)$/gm)) {
    const name = match[1]?.split(',')[fontIndex]
    if (name) names.add(normalizeFontName(name))
  }
  for (const match of content.matchAll(/\\fn([^\\}]+)/g)) {
    if (match[1]) names.add(normalizeFontName(match[1]))
  }
  names.delete('')
  return names
}

const dialogueText = (content: string) => {
  let text = ''
  for (const match of content.matchAll(/^Dialogue:[^,]*(?:,[^,]*){8},(.*)$/gm)) {
    text += (match[1] || '').replace(/\{[^}]*\}/g, '')
  }
  return text
}

const parseDelayMs = (playlist: string) => {
  for (const line of playlist.split('\n')) {
    const trimmed = line.trim()
    if (trimmed.startsWith(DELAY_TAG)) {
      const value = Number.parseInt(trimmed.slice(DELAY_TAG.length), 10)
      return Number.isFinite(value) ? value : 0
    }
  }
  return 0
}

const fetchText = async (url: string) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.text()
}

export const createStyledSubtitles = (options: {
  getPlayer: () => any
  onAvailabilityChange?: (available: boolean) => void
}): StyledSubtitlesController => {
  let enabled = readStyledSubtitlesEnabled()
  let available = false
  let renderer: any = null
  let rendererKey = ''
  let token = 0
  let disposed = false
  // The renderer could not start in this browser: plain captions from now on.
  let failed = false
  const trackCache = new Map<string, Promise<StyledTrack | null>>()
  const fontCache = new Map<string, Promise<FontEntry[]>>()

  const setAvailable = (value: boolean) => {
    if (available === value) return
    available = value
    options.onAvailabilityChange?.(value)
  }

  const setActive = (active: boolean) => {
    options.getPlayer()?.el?.()?.classList.toggle(ACTIVE_CLASS, active)
  }

  const destroyRenderer = () => {
    const current = renderer
    renderer = null
    rendererKey = ''
    setActive(false)
    if (current) void current.destroy().catch(() => {})
  }

  // The playlist URI VHS resolved for the showing subtitle track.
  const showingTrackPlaylist = (): string => {
    const player = options.getPlayer()
    const tracks = player?.textTracks?.()
    let showing: any = null
    for (let i = 0; i < (tracks?.length || 0); i++) {
      const track = tracks[i]
      if ((track?.kind === 'subtitles' || track?.kind === 'captions') && track.mode === 'showing') {
        showing = track
        break
      }
    }
    if (!showing) return ''
    const vhs = player?.tech?.({ IWillNotUseThisInPlugins: true })?.vhs
    const groups = vhs?.playlistController_?.main?.()?.mediaGroups?.SUBTITLES || {}
    for (const group of Object.values<any>(groups)) {
      const entry = group?.[showing.label]
      const uri = entry?.resolvedUri || entry?.playlists?.[0]?.resolvedUri
      if (uri) return uri
    }
    return ''
  }

  const loadTrack = (playlistUrl: string) => {
    let pending = trackCache.get(playlistUrl)
    if (!pending) {
      const styledUrl = playlistUrl.replace(/playlist\.m3u8(?:[?#].*)?$/, STYLED_FILE)
      pending = Promise.all([fetchText(styledUrl), fetchText(playlistUrl).catch(() => '')])
        .then(([content, playlist]) => (/^\[Script Info\]/im.test(content) ? { content, delayMs: parseDelayMs(playlist) } : null))
        .catch(() => null)
      trackCache.set(playlistUrl, pending)
    }
    return pending
  }

  const loadFonts = (videoBase: string) => {
    let pending = fontCache.get(videoBase)
    if (!pending) {
      pending = fetchText(new URL('fonts.json', videoBase).href)
        .then(text => (JSON.parse(text)?.fonts || []) as FontEntry[])
        .catch(() => [])
      fontCache.set(videoBase, pending)
    }
    return pending
  }

  const sync = async () => {
    const current = ++token
    const player = options.getPlayer()
    const video: HTMLVideoElement | null = player?.tech?.({ IWillNotUseThisInPlugins: true })?.el?.() || null
    const playlistUrl = showingTrackPlaylist()
    if (!player || !video || !playlistUrl || disposed || failed) {
      setAvailable(false)
      destroyRenderer()
      return
    }

    const track = await loadTrack(playlistUrl)
    if (current !== token || disposed) return
    const videoBase = playlistUrl.replace(/captions\/[^/]+\/[^/]*$/, '')
    const fonts = track ? await loadFonts(videoBase) : []
    if (current !== token || disposed) return

    let usable = Boolean(track)
    const fontFiles: string[] = []
    const availableFonts: Record<string, string> = {}
    if (track) {
      const fontsBase = new URL('../fonts/', videoBase)
      const known = new Map<string, string[]>()
      for (const font of fonts) {
        const url = new URL(font.file, fontsBase).href
        for (const name of font.names) {
          known.set(name, [...(known.get(name) || []), url])
          availableFonts[name] ??= url
        }
      }
      const wanted = scriptFontNames(track.content)
      let missing = false
      for (const name of wanted) {
        const urls = known.get(name)
        if (urls) fontFiles.push(...urls)
        else missing = true
      }
      if (missing && NEEDS_SYSTEM_FONT.test(dialogueText(track.content))) usable = false
    }

    setAvailable(usable)
    if (!usable || !enabled || document.pictureInPictureElement === video) {
      destroyRenderer()
      return
    }

    const key = `${playlistUrl}|${track!.delayMs}`
    if (renderer && rendererKey === key) {
      setActive(true)
      return
    }
    destroyRenderer()
    let instance: any = null
    try {
      const { default: JASSUB } = await import('jassub')
      if (current !== token || disposed) return
      instance = new JASSUB({
        video,
        subContent: track!.content,
        fonts: [...new Set(fontFiles)],
        availableFonts,
        // Never prompt for local font access or fetch fonts from the web.
        queryFonts: false,
        // The WebVTT copy is shifted by the track delay; libass gets the
        // original timings, so render at (time - delay).
        timeOffset: -track!.delayMs / 1000
      })
      renderer = instance
      rendererKey = key
      // Native captions stay visible until libass is actually running: a
      // worker or WebAssembly failure must never leave the viewer with none.
      let readyTimer: ReturnType<typeof setTimeout> | undefined
      const workerFailed = new Promise<never>((_, reject) => {
        instance._worker?.addEventListener?.('error', (event: any) => reject(event?.error || new Error(event?.message || 'worker failed')))
        readyTimer = setTimeout(() => reject(new Error('renderer start timed out')), READY_TIMEOUT_MS)
      })
      workerFailed.catch(() => {})
      try {
        await Promise.race([instance.ready, workerFailed])
      } finally {
        clearTimeout(readyTimer)
      }
      if (renderer !== instance) return
      setActive(true)
    } catch (error) {
      console.warn('Styled subtitles unavailable, using plain captions:', error)
      if (instance && renderer === instance) {
        destroyRenderer()
        failed = true
        setAvailable(false)
      } else if (instance) {
        void instance.destroy?.().catch?.(() => {})
      }
    }
  }

  return {
    sync: () => { void sync() },
    available: () => available,
    enabled: () => enabled,
    setEnabled: (value: boolean) => {
      enabled = value
      try {
        localStorage.setItem(STORAGE_KEY, value ? '1' : '0')
      } catch {}
      void sync()
    },
    dispose: () => {
      disposed = true
      token++
      destroyRenderer()
      trackCache.clear()
      fontCache.clear()
    }
  }
}
