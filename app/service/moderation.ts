import api from './client'

export type ModerationCategory = 'sexual' | 'gore' | 'violence'
export type ModerationKind = 'warning' | 'music_notice'
export type ModerationState = 'under_review' | 'active' | 'expired' | 'dismissed' | 'reversed'
export type ModerationAction = 'none' | 'held' | 'removed' | 'deleted' | 'age_restricted'

export interface ModerationSegment {
  start: number
  end: number
  score: number
}

export interface ContentDetection {
  category: ModerationCategory
  decision: string
  max_score: number
  flagged_frames: number
  whole_video: boolean
  segments: ModerationSegment[]
}

export interface MusicDetection {
  track_id: string
  title: string
  artist: string
  artist_id: string
  release_id: string
  cover_url: string
  published: boolean
  start: number
  end: number
  track_start: number
  confidence: number
}

export interface ModerationCase {
  id: string
  kind: ModerationKind
  status: string
  state: ModerationState
  channel_id: string
  channel_name: string
  video_id?: string
  video_title: string
  video_thumbnail: string
  video_duration: number
  video_available: boolean
  categories: ModerationCategory[]
  detections: ContentDetection[] | MusicDetection[]
  confidence: number
  origin: 'automatic' | 'review' | 'admin'
  action: ModerationAction
  note: string
  issued_at?: string
  expires_at?: string
  reviewed_at?: string
  appeal_status: 'none' | 'pending' | 'approved' | 'denied'
  appeal_text: string
  appeal_at?: string
  appeal_response: string
  can_appeal: boolean
  created_at: string
  owner_user_id?: string
}

export interface ModerationChannelSummary {
  id: string
  name: string
  status: string
  strike_banned: boolean
  active_strikes: number
}

export interface ModerationOverview {
  channels: ModerationChannelSummary[]
  cases: ModerationCase[]
  strikes_to_ban: number
  strike_days: number
}

export interface ModerationCaseResponse {
  case: ModerationCase
  active_strikes: number
  strikes_to_ban: number
  strike_days: number
}

export interface VideoModerationLabel {
  case_id: string
  kind: ModerationKind
  state: ModerationState
}

export interface MusicCredit {
  track_id: string
  title: string
  artist: string
  artist_id: string
  release_id: string
  cover_url: string
  published: boolean
  start: number
}

export const getModerationOverview = async (): Promise<ModerationOverview> =>
  (await api.get('/moderation/overview')).data

export const getModerationCase = async (id: string): Promise<ModerationCaseResponse> =>
  (await api.get(`/moderation/cases/${encodeURIComponent(id)}`)).data

export const appealModerationCase = async (id: string, text: string): Promise<{ case: ModerationCase }> =>
  (await api.post(`/moderation/cases/${encodeURIComponent(id)}/appeal`, { text })).data

// ---- Admin ----

export interface ModerationThresholds {
  review: number
  auto: number
  min_review_frames: number
  min_auto_frames: number
  auto_fraction: number
}

export interface ModerationSettings {
  enabled: boolean
  music_enabled: boolean
  categories: Record<ModerationCategory, ModerationThresholds>
  sexual_clip_agreement: number
  whole_video_fraction: number
  auto_action: ModerationAction
  strike_days: number
  strikes_to_ban: number
  music_min_seconds: number
}

export interface AdminModerationOverview {
  scans: Record<string, number>
  pending_review: number
  pending_appeals: number
  active_warnings: number
  music_notices: number
  sidecar: { configured: boolean, healthy: boolean }
  catalog: { fingerprinted: number, tracks: number }
  unscanned_videos: number
  settings: ModerationSettings
}

export interface AdminModerationScan {
  video_id: string
  title: string
  channel_name: string
  status: string
  source: string
  attempts: number
  error: string
  skip_reason: string
  frames: number
  decision: string
  music_matches: number
  created_at?: string
  finished_at?: string
}

export type AdminCaseFilter = 'review' | 'appeals' | 'warnings' | 'music' | 'all'

export const getAdminModerationOverview = async (): Promise<AdminModerationOverview> =>
  (await api.get('/admin/moderation/overview')).data

export const listAdminModerationCases = async (filter: AdminCaseFilter, offset = 0): Promise<ModerationCase[]> =>
  (await api.get('/admin/moderation/cases', { params: { filter, offset, limit: 50 } })).data.items || []

export const listAdminModerationScans = async (status = ''): Promise<AdminModerationScan[]> =>
  (await api.get('/admin/moderation/scans', { params: { status } })).data.items || []

const caseAction = async (id: string, verb: string, body: Record<string, unknown> = {}): Promise<ModerationCase> =>
  (await api.post(`/admin/moderation/cases/${encodeURIComponent(id)}/${verb}`, body)).data.case

export const confirmModerationCase = (id: string, action: ModerationAction, categories: ModerationCategory[], note: string) =>
  caseAction(id, 'confirm', { action, categories, note })
export const dismissModerationCase = (id: string, note = '') => caseAction(id, 'dismiss', { note })
export const reverseModerationCase = (id: string, note = '') => caseAction(id, 'reverse', { note })
export const setModerationCaseAction = (id: string, action: ModerationAction) => caseAction(id, 'action', { action })
export const resolveModerationAppeal = (id: string, decision: 'approve' | 'deny', response: string) =>
  caseAction(id, 'appeal', { decision, response })

export const issueManualWarning = async (videoId: string, categories: ModerationCategory[], action: ModerationAction, note: string): Promise<ModerationCase> =>
  (await api.post(`/admin/moderation/videos/${encodeURIComponent(videoId)}/warn`, { categories, action, note })).data.case

export const rescanModerationVideo = async (videoId: string) =>
  (await api.post(`/admin/moderation/videos/${encodeURIComponent(videoId)}/scan`)).data

export const backfillModerationScans = async (): Promise<{ queued: number }> =>
  (await api.post('/admin/moderation/backfill')).data

export const updateModerationSettings = async (settings: ModerationSettings): Promise<ModerationSettings> =>
  (await api.put('/admin/moderation/settings', settings)).data.settings
