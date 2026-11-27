import type { EmailTemplateBlock } from './types'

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
  if (type === 'image') return { id, type, src: '', alt: '', href: '' }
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
        },
      ]
    }
    if (type === 'image') {
      return [
        {
          id,
          type,
          src: text(record.src),
          alt: text(record.alt),
          href: text(record.href),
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
        return `<h${block.level} style="margin:0 0 18px;font-family:Arial,sans-serif;font-size:${size}px;line-height:1.25;color:#172126;text-align:${block.align};">${contentWithBreaks(block.content)}</h${block.level}>`
      }
      if (block.type === 'paragraph') {
        if (!block.content.trim()) return ''
        return `<p style="margin:0 0 18px;font-family:Arial,sans-serif;font-size:16px;line-height:1.65;color:#38464d;text-align:${block.align};">${contentWithBreaks(block.content)}</p>`
      }
      if (block.type === 'image') {
        const src = safeUrl(block.src, true)
        if (!src) return ''
        const image = `<img src="${escapeTemplateHtml(src)}" alt="${escapeTemplateHtml(block.alt)}" style="display:block;width:100%;max-width:100%;height:auto;border:0;border-radius:8px;" />`
        const href = safeUrl(block.href)
        return `<div style="margin:0 0 20px;">${href ? `<a href="${escapeTemplateHtml(href)}" target="_blank">${image}</a>` : image}</div>`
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
        return `<footer style="margin:28px 0 0;border-top:1px solid #dce5e9;padding-top:20px;font-family:Arial,sans-serif;font-size:12px;line-height:1.6;color:#6b7780;text-align:${block.align};">${contentWithBreaks(block.content)}</footer>`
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
