// Timestamps in comments and descriptions ("1:23", "12:05", "1:02:03") that
// seek the video when clicked, like on other video sites.

// m:ss, mm:ss or h:mm:ss, not part of a longer number, time range or ratio
// such as "16:9" (seconds must be two digits) or "10:30:00:00".
const TIMESTAMP_SOURCE = String.raw`(?<![\w:.])(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?![\w:])`

/** Seconds for a timestamp's parts, or null when it is not a valid time. */
const timestampSeconds = (hours: string | undefined, minutes: string, seconds: string) => {
  const h = hours === undefined ? 0 : Number(hours)
  const m = Number(minutes)
  const s = Number(seconds)
  if (s > 59 || (hours !== undefined && m > 59)) return null
  return h * 3600 + m * 60 + s
}

export type TimestampPart = { text: string, seconds?: number }

/**
 * Splits text into plain parts and timestamp parts. Timestamps past the end
 * of the video (when its duration is known) stay plain text.
 */
export const splitTimestamps = (text: string, durationSeconds = 0): TimestampPart[] => {
  const parts: TimestampPart[] = []
  const pattern = new RegExp(TIMESTAMP_SOURCE, 'g')
  let lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(text)) !== null) {
    const seconds = timestampSeconds(match[1], match[2]!, match[3]!)
    if (seconds === null || (durationSeconds > 0 && seconds > durationSeconds)) continue
    if (match.index > lastIndex) parts.push({ text: text.slice(lastIndex, match.index) })
    parts.push({ text: match[0], seconds })
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < text.length) parts.push({ text: text.slice(lastIndex) })
  return parts.length ? parts : [{ text }]
}

/** Injection key for the watch page's "seek to this timestamp" handler. */
export const TIMESTAMP_SEEK_KEY = 'giltube:timestamp-seek'
