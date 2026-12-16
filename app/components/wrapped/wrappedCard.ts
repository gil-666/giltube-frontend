// Draws the Wrapped summary card (1080x1920) for sharing. Text only, so
// third-party posters never taint the canvas.
import { WRAPPED_COLORS, WRAPPED_FONT } from '../../utils/wrapped'

export interface WrappedCardRow { label: string, value: string }

export interface WrappedCardContent {
  kicker: string
  name: string
  rows: WrappedCardRow[]
  persona: string
  personaLabel: string
  personaColor: string
  footer: string
}

const font = (weight: number, size: number) => `${weight} ${size}px ${WRAPPED_FONT.family}`

const fitText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number, weight: number, size: number, min = 36) => {
  let current = size
  ctx.font = font(weight, current)
  while (current > min && ctx.measureText(text).width > maxWidth) {
    current -= 4
    ctx.font = font(weight, current)
  }
  if (ctx.measureText(text).width <= maxWidth) return text
  let clipped = text
  while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) clipped = clipped.slice(0, -1)
  return `${clipped}…`
}

export const drawWrappedCard = (content: WrappedCardContent): HTMLCanvasElement => {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1920
  const ctx = canvas.getContext('2d')!
  const c = WRAPPED_COLORS
  ctx.fillStyle = c.ink
  ctx.fillRect(0, 0, 1080, 1920)

  // Stripes, matching the summary slide's decoration.
  ctx.save()
  ctx.translate(540, 1830)
  ctx.rotate((-12 * Math.PI) / 180)
  const stripes = [c.pink, c.lemon, c.sky, c.mint]
  stripes.forEach((color, index) => {
    ctx.fillStyle = color
    ctx.fillRect(-900, 120 - index * 100, 1800, 54)
  })
  ctx.restore()

  const left = 96
  const width = 1080 - left * 2
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = c.pink
  ctx.font = font(WRAPPED_FONT.heading, 40)
  ctx.fillText('GILTUBE WRAPPED', left, 190)

  ctx.fillStyle = c.paper
  ctx.fillText(fitText(ctx, content.kicker, width, WRAPPED_FONT.display, 84), left, 300)
  ctx.globalAlpha = 0.75
  ctx.fillText(fitText(ctx, content.name, width, WRAPPED_FONT.heading, 52), left, 380)
  ctx.globalAlpha = 1

  let y = 540
  for (const row of content.rows.slice(0, 4)) {
    ctx.fillStyle = c.paper
    ctx.globalAlpha = 0.7
    ctx.font = font(WRAPPED_FONT.heading, 36)
    ctx.fillText(row.label.toUpperCase(), left, y)
    ctx.globalAlpha = 1
    ctx.fillText(fitText(ctx, row.value, width, WRAPPED_FONT.display, 76), left, y + 84)
    y += 200
  }

  ctx.fillStyle = content.personaColor
  ctx.font = font(WRAPPED_FONT.heading, 36)
  ctx.fillText(content.personaLabel.toUpperCase(), left, y + 10)
  ctx.fillText(fitText(ctx, content.persona, width, WRAPPED_FONT.display, 92), left, y + 110)

  ctx.fillStyle = c.paper
  ctx.globalAlpha = 0.8
  ctx.font = font(WRAPPED_FONT.heading, 34)
  ctx.fillText(content.footer, left, y + 220)
  ctx.globalAlpha = 1
  return canvas
}

export const canvasToBlob = (canvas: HTMLCanvasElement) => new Promise<Blob>((resolve, reject) => {
  canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('empty card'))), 'image/png')
})
