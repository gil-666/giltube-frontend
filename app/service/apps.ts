import api from './client'

export interface DesktopRelease {
  version: string
  url: string
  size?: number
  published_at?: string
}

// GilTube for Android (phones and TVs) on Google Play.
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.gilservers.giltube'

export const getDesktopRelease = async (platform = 'win'): Promise<DesktopRelease | null> => {
  try {
    const { data } = await api.get<DesktopRelease>(`/desktop-releases/${platform}`)
    return data?.version ? data : null
  } catch {
    return null
  }
}
