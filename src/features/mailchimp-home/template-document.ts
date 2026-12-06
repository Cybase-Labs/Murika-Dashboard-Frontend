import type { EmailTemplateBlock, EmailTextStyle } from './types'

export const FONT_FAMILIES = [
  { label: 'Helvetica', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Georgia', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Times', value: '"Times New Roman", Times, serif' },
  { label: 'Courier', value: '"Courier New", Courier, monospace' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Trebuchet', value: '"Trebuchet MS", Helvetica, sans-serif' },
] as const

const DEFAULT_FONT = FONT_FAMILIES[0].value
const FONT_VALUES = new Set<string>(FONT_FAMILIES.map((font) => font.value))

const ALIGNMENTS = new Set(['left', 'center', 'right'])
const DEFAULT_FOOTER_CONTENT = `Murika
Kigali, Rwanda
contact@murika.rw

You are receiving this email because you subscribed to Murika updates.
Unsubscribe or update your email preferences.`
const BLOCK_TYPES = new Set([
  'heading',
  'paragraph',
  'image',
  'button',
  'divider',
  'spacer',
  'footer',
])

function text(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback
}

function alignment(value: unknown): 'left' | 'center' | 'right' {
  return typeof value === 'string' && ALIGNMENTS.has(value)
    ? (value as 'left' | 'center' | 'right')
    : 'left'
}

function fontFamily(value: unknown) {
  return typeof value === 'string' && FONT_VALUES.has(value) ? value : undefined
}

function fontSize(value: unknown) {
  const size = Number(value)
  return Number.isFinite(size)
    ? Math.min(60, Math.max(10, Math.round(size)))
    : undefined
}

function textColor(value: unknown) {
  return typeof value === 'string' && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(value)
    ? value
    : undefined
}

function textStyle(record: Record<string, unknown>): EmailTextStyle {
  return {
    fontFamily: fontFamily(record.fontFamily),
    fontSize: fontSize(record.fontSize),
    color: textColor(record.color),
    highlight: textColor(record.highlight),
    bold: typeof record.bold === 'boolean' ? record.bold : undefined,
    italic: typeof record.italic === 'boolean' ? record.italic : undefined,
    underline:
      typeof record.underline === 'boolean' ? record.underline : undefined,
    strikethrough:
      typeof record.strikethrough === 'boolean'
        ? record.strikethrough
        : undefined,
  }
}

function textCss(
  style: EmailTextStyle,
  defaults: { size: number; color: string; weight: number }
) {
  const decoration = [
    style.underline ? 'underline' : '',
    style.strikethrough ? 'line-through' : '',
  ]
    .filter(Boolean)
    .join(' ')
  const weight =
    style.bold === undefined ? defaults.weight : style.bold ? 700 : 400
  const background = style.highlight
    ? `background-color:${style.highlight};`
    : ''
  return `font-family:${style.fontFamily ?? DEFAULT_FONT};font-size:${style.fontSize ?? defaults.size}px;color:${style.color ?? defaults.color};font-weight:${weight};font-style:${style.italic ? 'italic' : 'normal'};text-decoration:${decoration || 'none'};${background}`
}

function imageSizeMode(value: unknown): 'original' | 'fill' | 'scale' {
  return value === 'original' || value === 'fill' || value === 'scale'
    ? value
    : 'scale'
}

export function createTemplateBlockId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }

  return `block-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function createTemplateBlock(
  type: EmailTemplateBlock['type']
): EmailTemplateBlock {
  const id = createTemplateBlockId()

  if (type === 'heading')
    return { id, type, content: '', level: 1, align: 'left' }
  if (type === 'paragraph')
    return {
      id,
      type,
      content: '',
      align: 'left',
    }
  if (type === 'image')
    return {
      id,
      type,
      src: '',
      alt: '',
      href: '',
      width: 100,
      sizeMode: 'scale',
      openInNewTab: true,
    }
  if (type === 'button') return { id, type, label: '', url: '', align: 'left' }
  if (type === 'spacer') return { id, type, height: 32 }
  if (type === 'footer')
    return {
      id,
      type,
      content: DEFAULT_FOOTER_CONTENT,
      align: 'center',
    }
  return { id, type: 'divider' }
}

export function normalizeTemplateBlocks(
  value: unknown,
  fallbackHeadline: string,
  fallbackBody: string
): EmailTemplateBlock[] {
  if (!Array.isArray(value)) {
    return legacyTemplateBlocks(fallbackHeadline, fallbackBody)
  }

  const blocks = value.flatMap((item): EmailTemplateBlock[] => {
    if (!item || typeof item !== 'object') return []
    const record = item as Record<string, unknown>
    const type = text(record.type).toLowerCase()
    if (!BLOCK_TYPES.has(type)) return []

    const id = text(record.id) || createTemplateBlockId()
    if (type === 'heading') {
      const level = Number(record.level)
      return [
        {
          id,
          type,
          content: text(record.content),
          level: level === 2 || level === 3 ? level : 1,
          align: alignment(record.align),
          ...textStyle(record),
        },
      ]
    }
    if (type === 'paragraph') {
      return [
        {
          id,
          type,
          content: text(record.content),
          align: alignment(record.align),
          ...textStyle(record),
        },
      ]
    }
    if (type === 'image') {
      const width = Number(record.width)
      return [
        {
          id,
          type,
          src: text(record.src),
          alt: text(record.alt),
          href: text(record.href),
          width: Number.isFinite(width)
            ? Math.min(100, Math.max(10, Math.round(width)))
            : 100,
          sizeMode: imageSizeMode(record.sizeMode),
          openInNewTab: record.openInNewTab !== false,
        },
      ]
    }
    if (type === 'button') {
      return [
        {
          id,
          type,
          label: text(record.label),
          url: text(record.url),
          align: alignment(record.align),
        },
      ]
    }
    if (type === 'spacer') {
      const height = Number(record.height)
      return [
        {
          id,
          type,
          height: Number.isFinite(height)
            ? Math.min(120, Math.max(8, height))
            : 32,
        },
      ]
    }
    if (type === 'footer') {
      return [
        {
          id,
          type,
          content: text(record.content),
          align: alignment(record.align),
          ...textStyle(record),
        },
      ]
    }
    return [{ id, type: 'divider' }]
  })

  return blocks.length > 0
    ? blocks
    : legacyTemplateBlocks(fallbackHeadline, fallbackBody)
}

export function legacyTemplateBlocks(headline: string, body: string) {
  const blocks: EmailTemplateBlock[] = []
  if (headline.trim()) {
    blocks.push({
      id: createTemplateBlockId(),
      type: 'heading',
      content: headline.trim(),
      level: 1,
      align: 'left',
    })
  }
  if (body.trim()) {
    blocks.push({
      id: createTemplateBlockId(),
      type: 'paragraph',
      content: body.trim(),
      align: 'left',
    })
  }
  return blocks
}

export function escapeTemplateHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function safeUrl(value: string, allowImageData = false) {
  const normalized = value.trim()
  if (!normalized) return ''
  if (
    allowImageData &&
    /^data:image\/(?:png|jpe?g|gif|webp);base64,/i.test(normalized)
  )
    return normalized

  try {
    const url = new URL(normalized)
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? normalized
      : ''
  } catch {
    return ''
  }
}

function contentWithBreaks(value: string) {
  return escapeTemplateHtml(value).replace(/\n/g, '<br />')
}

export function renderTemplateHtml(blocks: EmailTemplateBlock[]) {
  const content = blocks
    .map((block) => {
      if (block.type === 'heading') {
        if (!block.content.trim()) return ''
        const size = block.level === 1 ? 32 : block.level === 2 ? 26 : 21
        return `<h${block.level} style="margin:0 0 18px;${textCss(block, { size, color: '#172126', weight: 700 })}line-height:1.25;text-align:${block.align};">${contentWithBreaks(block.content)}</h${block.level}>`
      }
      if (block.type === 'paragraph') {
        if (!block.content.trim()) return ''
        return `<p style="margin:0 0 18px;${textCss(block, { size: 16, color: '#38464d', weight: 400 })}line-height:1.65;text-align:${block.align};">${contentWithBreaks(block.content)}</p>`
      }
      if (block.type === 'image') {
        const src = safeUrl(block.src, true)
        if (!src) return ''
        const width = Math.min(100, Math.max(10, block.width ?? 100))
        const mode = block.sizeMode ?? 'scale'
        const sizing =
          mode === 'fill'
            ? 'width:100%;'
            : mode === 'original'
              ? 'width:auto;'
              : `width:${width}%;`
        const image = `<img src="${escapeTemplateHtml(src)}" alt="${escapeTemplateHtml(block.alt)}" style="display:block;max-width:100%;height:auto;margin:0 auto;border:0;border-radius:8px;${sizing}" />`
        const href = safeUrl(block.href)
        const target = block.openInNewTab === false ? '' : ' target="_blank"'
        return `<div style="margin:0 0 20px;">${href ? `<a href="${escapeTemplateHtml(href)}"${target}>${image}</a>` : image}</div>`
      }
      if (block.type === 'button') {
        const url = safeUrl(block.url)
        if (!url || !block.label.trim()) return ''
        return `<div style="margin:4px 0 22px;text-align:${block.align};"><a href="${escapeTemplateHtml(url)}" target="_blank" style="display:inline-block;border-radius:6px;background:#007c89;padding:12px 20px;font-family:Arial,sans-serif;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;">${escapeTemplateHtml(block.label)}</a></div>`
      }
      if (block.type === 'divider') {
        return '<hr style="margin:24px 0;border:0;border-top:1px solid #dce5e9;" />'
      }
      if (block.type === 'footer') {
        if (!block.content.trim()) return ''
        return `<footer style="margin:28px 0 0;border-top:1px solid #dce5e9;padding-top:20px;${textCss(block, { size: 12, color: '#6b7780', weight: 400 })}line-height:1.6;text-align:${block.align};">${contentWithBreaks(block.content)}</footer>`
      }
      return `<div style="height:${block.height}px;line-height:${block.height}px;">&nbsp;</div>`
    })
    .join('')

  return `<div style="margin:0 auto;max-width:680px;background:#ffffff;padding:40px 36px;">${content}</div>`
}

export function renderTemplatePlainText(blocks: EmailTemplateBlock[]) {
  return blocks
    .flatMap((block) => {
      if (
        block.type === 'heading' ||
        block.type === 'paragraph' ||
        block.type === 'footer'
      )
        return [block.content.trim()]
      if (block.type === 'image')
        return block.alt.trim() ? [`[Image: ${block.alt.trim()}]`] : []
      if (block.type === 'button')
        return [`${block.label.trim()}: ${block.url.trim()}`]
      return []
    })
    .filter(Boolean)
    .join('\n\n')
}

export function firstTemplateHeading(blocks: EmailTemplateBlock[]) {
  return (
    blocks.find((block) => block.type === 'heading')?.content.trim() ||
    'Untitled template'
  )
}

export function firstTemplateParagraph(blocks: EmailTemplateBlock[]) {
  return (
    blocks.find((block) => block.type === 'paragraph')?.content.trim() || ''
  )
}
