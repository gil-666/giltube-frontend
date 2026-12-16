import api from './client'

export interface WrappedStatus {
  year: number
  open: boolean
  preview: boolean
  starts_at: string
  ends_at: string
}

export interface WrappedMedia {
  id: string
  video_id?: string
  title: string
  image_url: string
  subtitle?: string
  minutes: number
  count: number
  finished?: boolean
  release_year?: number
}

export interface WrappedData {
  year: number
  open: boolean
  preview: boolean
  starts_at: string
  ends_at: string
  user: { name: string, avatar_url: string, joined_at: string, new_this_year: boolean }
  enough_data: boolean
  persona: WrappedPersona
  watch: {
    minutes: number
    titles_started: number
    titles_finished: number
    by_kind: Record<string, { titles: number, minutes: number }>
    estimated: boolean
  }
  top_movies: WrappedMedia[]
  top_series: WrappedMedia[]
  top_channels: WrappedMedia[]
  top_genres: WrappedMedia[]
  active_month: { month: number, titles: number } | null
  geels: { watched: number, rewatches: number, top: WrappedMedia | null }
  community: { likes: number, comments: number, subscriptions: number }
  music: { listens: number, minutes: number, top_tracks: WrappedMedia[], top_artists: WrappedMedia[] } | null
}

export type WrappedPersona = 'newcomer' | 'scroller' | 'binger' | 'cinephile' | 'music_lover' | 'finisher' | 'explorer'

export const getWrappedStatus = async (): Promise<WrappedStatus | null> => {
  const { data } = await api.get<{ wrapped: WrappedStatus | null }>('/wrapped')
  return data.wrapped
}

export const getWrapped = async (year: number, options: { lang?: string, user?: string } = {}): Promise<WrappedData> => {
  const params: Record<string, string> = {}
  if (options.lang) params.lang = options.lang
  if (options.user) params.user = options.user
  const { data } = await api.get<WrappedData>(`/wrapped/${year}`, { params })
  return data
}

export const recordMusicListen = async (trackId: string, seconds: number) => {
  await api.post('/music/listens', { track_id: trackId, seconds })
}

// Counts the seconds a track actually plays (seeks don't count) and reports a
// listen once per play: after 30 seconds, or 80% of a shorter track.
export const createListenTracker = (report: (trackId: string, seconds: number) => void) => {
  let trackId = ''
  let lastPosition = 0
  let heard = 0
  let reported = false
  return {
    update(currentTrackId: string | undefined, position: number, duration: number) {
      if (!currentTrackId) return
      if (currentTrackId !== trackId || (reported && position < 1 && lastPosition > 5)) {
        trackId = currentTrackId
        heard = 0
        reported = false
        lastPosition = position
        return
      }
      const delta = position - lastPosition
      lastPosition = position
      if (delta > 0 && delta < 2) heard += delta
      const threshold = duration > 0 && duration < 37.5 ? duration * 0.8 : 30
      if (!reported && heard >= threshold) {
        reported = true
        report(trackId, heard)
      }
    },
    // A repeat of the same track counts again.
    ended() {
      lastPosition = 0
      heard = 0
      reported = false
    },
  }
}

// Admin: the Wrapped switch, window and launch kit (news + push, home banner).
export interface WrappedLaunch {
  year: number
  enabled: boolean
  starts_at: string
  ends_at: string
  announce: boolean
  banner: boolean
  news: { id: string, title: string, body: string, enabled: boolean, notified_at: string | null } | null
  promotion: { id: string, title: string, enabled: boolean, impressions: number, clicks: number } | null
  now: string
}

export type WrappedLaunchInput = Pick<WrappedLaunch, 'year' | 'enabled' | 'starts_at' | 'ends_at' | 'announce' | 'banner'>

export const getWrappedLaunch = async (): Promise<WrappedLaunch> => (await api.get<{ launch: WrappedLaunch }>('/admin/wrapped')).data.launch
export const saveWrappedLaunch = async (input: WrappedLaunchInput): Promise<WrappedLaunch> => (await api.put<{ launch: WrappedLaunch }>('/admin/wrapped', input)).data.launch
