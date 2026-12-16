// Draws the Wrapped summary card (1080x1920) for sharing, in the Wrapped
// look. Text and shapes only, so third-party posters never taint the canvas.
import { WRAPPED_COLORS, WRAPPED_FONTS } from '../../utils/wrapped'

export interface WrappedCardRow { label: string, value: string }

export interface WrappedCardContent {
  year: number
  kicker: string
  name: string
  rows: WrappedCardRow[]
  persona: string
  personaLabel: string
  footer: string
}

const font = (family: string, size: number) => `${size}px "${family}", sans-serif`

const fitText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number, family: string, size: number, min = 40) => {
  let current = size
  ctx.font = font(family, current)
  while (current > min && ctx.measureText(text).width > maxWidth) {
    current -= 4
    ctx.font = font(family, current)
  }
  if (ctx.measureText(text).width <= maxWidth) return text
  let clipped = text
  while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) clipped = clipped.slice(0, -1)
  return `${clipped}…`
}

export const drawWrappedCard = async (content: WrappedCardContent): Promise<HTMLCanvasElement> => {
  // The canvas only uses fonts that have finished loading.
  await Promise.all(Object.values(WRAPPED_FONTS).map(family => document.fonts.load(`40px "${family}"`).catch(() => undefined)))
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1920
  const ctx = canvas.getContext('2d')!
  const c = WRAPPED_COLORS
  ctx.fillStyle = c.void
  ctx.fillRect(0, 0, 1080, 1920)

  // Editor grid.
  ctx.fillStyle = 'rgba(244, 244, 246, 0.06)'
  for (let x = 90; x < 1080; x += 90) ctx.fillRect(x, 0, 2, 1920)
  for (let y = 90; y < 1920; y += 90) ctx.fillRect(0, y, 1080, 2)

  // Play triangle, top right, with a faint offset copy.
  const tri = (x: number, y: number, w: number, h: number) => {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + w, y + h / 2)
    ctx.lineTo(x, y + h)
    ctx.closePath()
    ctx.fill()
  }
  ctx.fillStyle = 'rgba(244, 244, 246, 0.14)'
  tri(818, 250, 170, 196)
  ctx.fillStyle = c.red
  tri(836, 268, 170, 196)

  const left = 96
  const width = 1080 - left * 2
  ctx.textBaseline = 'alphabetic'

  // Header: logo block + mono wordmark.
  ctx.fillStyle = c.red
  ctx.fillRect(left, 110, 84, 84)
  ctx.fillStyle = c.paper
  ctx.font = font(WRAPPED_FONTS.display, 80)
  ctx.textAlign = 'center'
  ctx.fillText('G', left + 42, 182)
  ctx.textAlign = 'left'
  ctx.font = font(WRAPPED_FONTS.monoBold, 36)
  ctx.fillText('GILTUBE', left + 112, 166)
  const giltubeWidth = ctx.measureText('GILTUBE').width
  ctx.fillStyle = c.red
  ctx.fillText('//', left + 112 + giltubeWidth, 166)
  ctx.fillStyle = c.paper
  ctx.fillText(`WRAPPED ${content.year}`, left + 112 + giltubeWidth + ctx.measureText('//').width, 166)

  // Title and name.
  ctx.fillStyle = c.paper
  ctx.fillText(fitText(ctx, content.kicker.toUpperCase(), 620, WRAPPED_FONTS.monoBold, 36, 26), left, 330)
  ctx.fillText(fitText(ctx, content.name.toUpperCase(), 700, WRAPPED_FONTS.display, 120, 60), left, 460)

  // Stats, with the red rule down the left like the summary slide.
  let y = 620
  const top = y - 50
  for (const row of content.rows.slice(0, 4)) {
    ctx.fillStyle = c.steel
    ctx.font = font(WRAPPED_FONTS.monoBold, 30)
    ctx.fillText(row.label.toUpperCase(), left + 44, y)
    ctx.fillStyle = c.paper
    ctx.fillText(fitText(ctx, row.value.toUpperCase(), width - 44, WRAPPED_FONTS.display, 104), left + 44, y + 100)
    y += 190
  }
  ctx.fillStyle = c.red
  ctx.font = font(WRAPPED_FONTS.monoBold, 30)
  ctx.fillText(content.personaLabel.toUpperCase(), left + 44, y)
  ctx.fillText(fitText(ctx, content.persona.toUpperCase(), width - 44, WRAPPED_FONTS.display, 120), left + 44, y + 112)
  ctx.fillRect(left, top, 12, y + 130 - top)

  // Footer: a timeline bar and the link.
  ctx.fillStyle = 'rgba(244, 244, 246, 0.2)'
  ctx.fillRect(left, 1760, width, 8)
  ctx.fillStyle = c.red
  ctx.fillRect(left, 1760, width * 0.72, 8)
  ctx.fillRect(left + width * 0.72 - 12, 1752, 24, 24)
  ctx.fillStyle = c.paper
  ctx.font = font(WRAPPED_FONTS.mono, 32)
  ctx.fillText(content.footer, left, 1840)
  return canvas
}

export const canvasToBlob = (canvas: HTMLCanvasElement) => new Promise<Blob>((resolve, reject) => {
  canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('empty card'))), 'image/png')
})
