// Shared helpers for moderation warnings and music notices (notifications,
// the warnings pages, the dashboard and the watch page).

type Translate = (key: string, params?: Record<string, unknown>) => string

export const MODERATION_NOTIFICATION_TYPES = ['moderation_warning', 'moderation_review', 'moderation_update', 'music_notice'] as const

export const isModerationNotification = (type: unknown) =>
  typeof type === 'string' && (MODERATION_NOTIFICATION_TYPES as readonly string[]).includes(type)

/** One-line summary of a moderation notification, or '' for other types. */
export const moderationNotificationSummary = (
  item: { type?: string, metadata?: Record<string, unknown> | null } | null | undefined,
  t: Translate,
): string => {
  if (!item || !isModerationNotification(item.type)) return ''
  const event = typeof item.metadata?.event === 'string' ? item.metadata.event : ''
  switch (item.type) {
    case 'moderation_warning':
      return t('moderation.notifications.warning')
    case 'moderation_review':
      return t('moderation.notifications.review')
    case 'music_notice':
      return t('moderation.notifications.music')
  }
  const known = ['channel_banned', 'channel_restored', 'warning_reversed', 'appeal_approved', 'appeal_denied', 'review_cleared',
    'account_suspended', 'account_banned', 'account_restored', 'channel_suspended', 'channel_banned_by_moderator', 'channel_reactivated']
  return known.includes(event) ? t(`moderation.notifications.${event}`) : t('moderation.notifications.update')
}

/** "1:05" / "1:02:03" */
export const formatTimestamp = (seconds: number): string => {
  const total = Math.max(0, Math.floor(seconds || 0))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

/** Tailwind classes for a case state chip. */
export const moderationStateClass = (state: string, kind?: string): string => {
  if (kind === 'music_notice') return 'border-sky-400/40 bg-sky-500/10 text-sky-200'
  switch (state) {
    case 'active':
      return 'border-red-400/40 bg-red-500/15 text-red-200'
    case 'under_review':
      return 'border-amber-400/40 bg-amber-500/15 text-amber-200'
    default:
      return 'border-white/10 bg-white/5 text-zinc-400'
  }
}
