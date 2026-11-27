import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'
import {
  ArrowLeft,
  GripVertical,
  Heading,
  Image,
  LoaderCircle,
  Mail,
  Minus,
  MousePointerClick,
  PanelBottom,
  PanelTop,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import { filesBaseURL } from '@/api/client'
import { uploadFile } from '@/api/files'
import { EFileType } from '@/api/types/files'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  createTemplateBlock,
  firstTemplateHeading,
  firstTemplateParagraph,
  renderTemplateHtml,
  renderTemplatePlainText,
} from '../template-document'
import type { EmailTemplate, EmailTemplateBlock } from '../types'

type TemplateDraft = Omit<EmailTemplate, 'id'>

type TemplateBuilderProps = {
  template?: EmailTemplate | null
  saving?: boolean
  testing?: boolean
  onCancel: () => void
  onSave: (template: TemplateDraft) => Promise<void>
  onSendTest?: (template: TemplateDraft, email: string) => Promise<void>
}

const blockOptions = [
  { type: 'image', label: 'Image', icon: Image },
  { type: 'heading', label: 'Heading', icon: Heading },
  { type: 'paragraph', label: 'Paragraph', icon: PanelTop },
  { type: 'button', label: 'Button', icon: MousePointerClick },
  { type: 'divider', label: 'Divider', icon: Minus },
  { type: 'spacer', label: 'Spacer', icon: Plus },
  { type: 'footer', label: 'Footer', icon: PanelBottom },
] as const

const backendImageLimit = 5 * 1024 * 1024
const sourceImageLimit = 25 * 1024 * 1024
const maxEmailImageDimension = 2400
const compressibleImageTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
])

function formatMegabytes(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = document.createElement('img')
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('The selected image could not be read.'))
    }
    image.src = url
  })
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error('The selected image could not be compressed.')),
      type,
      quality
    )
  })
}

async function prepareImageForBackend(file: File) {
  if (file.size <= backendImageLimit) return file
  if (file.size > sourceImageLimit) {
    throw new Error(
      `Choose an image smaller than ${formatMegabytes(sourceImageLimit)}.`
    )
  }
  if (!compressibleImageTypes.has(file.type)) {
    throw new Error(
      'Images over 5 MB must be JPEG, PNG, or WebP so they can be compressed.'
    )
  }

  const image = await loadImage(file)
  const largestDimension = Math.max(image.naturalWidth, image.naturalHeight)
  let scale = Math.min(1, maxEmailImageDimension / largestDimension)
  let quality = file.type === 'image/png' ? undefined : 0.88

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context)
      throw new Error('Image compression is not supported by this browser.')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    const blob = await canvasBlob(canvas, file.type, quality)
    if (blob.size <= backendImageLimit) {
      return new File([blob], file.name, {
        type: file.type,
        lastModified: file.lastModified,
      })
    }

    if (quality !== undefined && quality > 0.48) quality -= 0.1
    else scale *= 0.8
  }

  throw new Error(
    'This image could not be reduced below the backend upload limit of 5 MB.'
  )
}

function safeLink(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? value : '#'
  } catch {
    return '#'
  }
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

function previewDocument(blocks: EmailTemplateBlock[]) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#eef2f4;padding:32px 16px;">${renderTemplateHtml(blocks)}</body></html>`
}

export function TemplateEmailPreviewFrame({
  blocks,
  className,
}: {
  blocks: EmailTemplateBlock[]
  className?: string
}) {
  return (
    <iframe
      title='Full email preview'
      srcDoc={previewDocument(blocks)}
      sandbox='allow-popups allow-popups-to-escape-sandbox'
      className={cn('w-full border-0 bg-slate-100', className)}
    />
  )
}

export function TemplateDocumentPreview({
  blocks,
  compact = false,
}: {
  blocks: EmailTemplateBlock[]
  compact?: boolean
}) {
  return (
    <div
      className={cn(
        'mx-auto w-full max-w-[680px] bg-white text-slate-900',
        compact ? 'space-y-2 p-4' : 'space-y-4 px-8 py-10'
      )}
    >
      {blocks.map((block) => {
        if (block.type === 'heading') {
          if (!block.content.trim()) return null
          const Tag = `h${block.level}` as 'h1' | 'h2' | 'h3'
          return (
            <Tag
              key={block.id}
              className={cn(
                'font-bold tracking-tight whitespace-pre-wrap',
                compact
                  ? 'line-clamp-2 text-base'
                  : block.level === 1
                    ? 'text-3xl'
                    : block.level === 2
                      ? 'text-2xl'
                      : 'text-xl'
              )}
              style={{ textAlign: block.align }}
            >
              {block.content}
            </Tag>
          )
        }
        if (block.type === 'paragraph') {
          if (!block.content.trim()) return null
          return (
            <p
              key={block.id}
              className={cn(
                'whitespace-pre-wrap text-slate-600',
                compact ? 'line-clamp-3 text-xs leading-4' : 'leading-7'
              )}
              style={{ textAlign: block.align }}
            >
              {block.content}
            </p>
          )
        }
        if (block.type === 'image') {
          if (!block.src) return null
          return (
            <img
              key={block.id}
              src={block.src}
              alt={block.alt}
              className={cn(
                'w-full rounded-lg object-cover',
                compact ? 'max-h-28' : 'max-h-[480px]'
              )}
            />
          )
        }
        if (block.type === 'button') {
          if (!block.label.trim() || safeLink(block.url) === '#') return null
          return (
            <div key={block.id} style={{ textAlign: block.align }}>
              <a
                href={safeLink(block.url)}
                onClick={(event) => event.preventDefault()}
                className={cn(
                  'inline-block rounded-md bg-teal-700 font-semibold text-white',
                  compact ? 'px-3 py-1.5 text-xs' : 'px-5 py-3'
                )}
              >
                {block.label}
              </a>
            </div>
          )
        }
        if (block.type === 'divider') {
          return <hr key={block.id} className='border-slate-200' />
        }
        if (block.type === 'footer') {
          if (!block.content.trim()) return null
          return (
            <footer
              key={block.id}
              className={cn(
                'border-t border-slate-200 pt-4 text-slate-500',
                compact ? 'line-clamp-3 text-[10px]' : 'text-xs leading-5'
              )}
              style={{ textAlign: block.align }}
            >
              {block.content}
            </footer>
          )
        }
        return (
          <div
            key={block.id}
            style={{
              height: compact ? Math.min(block.height, 20) : block.height,
            }}
          />
        )
      })}
    </div>
  )
}

export function TemplateBuilder({
  template,
  saving = false,
  testing = false,
  onCancel,
  onSave,
  onSendTest,
}: TemplateBuilderProps) {
  const [name, setName] = useState(template?.name ?? 'Untitled template')
  const [category, setCategory] = useState(template?.category ?? 'Newsletter')
  const [folder, setFolder] = useState(template?.folder ?? 'Templates')
  const [description, setDescription] = useState(template?.description ?? '')
  const [blocks, setBlocks] = useState<EmailTemplateBlock[]>(
    template?.blocks ?? []
  )
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null)
  const [preview, setPreview] = useState(false)
  const [uploadingId, setUploadingId] = useState<string | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)
  const [testOpen, setTestOpen] = useState(false)
  const [testEmail, setTestEmail] = useState('')

  const selectedBlock = useMemo(
    () => blocks.find((block) => block.id === selectedBlockId) ?? null,
    [blocks, selectedBlockId]
  )

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  function updateBlock(id: string, patch: Partial<EmailTemplateBlock>) {
    setBlocks((current) =>
      current.map((block) =>
        block.id === id ? ({ ...block, ...patch } as EmailTemplateBlock) : block
      )
    )
  }

  function addBlock(type: EmailTemplateBlock['type'], index = blocks.length) {
    const block = createTemplateBlock(type)
    setBlocks((current) => {
      const next = [...current]
      next.splice(index, 0, block)
      return next
    })
    setSelectedBlockId(block.id)
  }

  function dropBlock(event: DragEvent, index: number) {
    event.preventDefault()
    const existingId = event.dataTransfer.getData(
      'application/x-murika-template-existing'
    )
    const newType = event.dataTransfer.getData(
      'application/x-murika-template-block'
    ) as EmailTemplateBlock['type']

    if (existingId) {
      setBlocks((current) => {
        const next = [...current]
        const sourceIndex = next.findIndex((block) => block.id === existingId)
        if (sourceIndex < 0) return current
        const [moved] = next.splice(sourceIndex, 1)
        const destination = sourceIndex < index ? index - 1 : index
        next.splice(destination, 0, moved)
        return next
      })
      setSelectedBlockId(existingId)
    } else if (blockOptions.some((option) => option.type === newType)) {
      addBlock(newType, index)
    }
    setDropIndex(null)
  }

  async function handleImageFile(blockId: string, file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Choose an image file')
      return
    }
    setUploadingId(blockId)
    try {
      const preparedFile = await prepareImageForBackend(file)
      const uploaded = await uploadFile(
        preparedFile,
        EFileType.OTHER,
        'Email template image'
      )
      const src =
        uploaded.cdnUrl ||
        uploaded.url ||
        uploaded.thumbnailUrl ||
        (uploaded.id
          ? `${filesBaseURL.replace(/\/$/, '')}/v1/files/stream/id/${uploaded.id}`
          : '')
      if (!src)
        throw new TypeError('The upload response did not contain an image URL')
      updateBlock(blockId, { src, alt: file.name })
      toast.success(
        preparedFile.size < file.size
          ? `Image compressed from ${formatMegabytes(file.size)} to ${formatMegabytes(preparedFile.size)} and uploaded`
          : 'Image uploaded'
      )
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Image could not be uploaded'
      )
    } finally {
      setUploadingId(null)
    }
  }

  function handleImageInput(
    blockId: string,
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0]
    event.target.value = ''
    void handleImageFile(blockId, file)
  }

  function buildDraft(): TemplateDraft {
    const html = renderTemplateHtml(blocks)
    const plainText = renderTemplatePlainText(blocks)
    return {
      name: name.trim(),
      category: category.trim() || 'Custom',
      folder: folder.trim() || 'Templates',
      format: template?.format ?? 'DESIGN',
      description: description.trim(),
      eyebrow: (category.trim() || 'Murika').toUpperCase(),
      headline: firstTemplateHeading(blocks),
      body: firstTemplateParagraph(blocks) || plainText,
      accent: template?.accent ?? '',
      blocks,
      html,
      plainText,
    }
  }

  function validateDraft() {
    if (!name.trim()) {
      toast.error('Add a template name')
      return false
    }
    if (blocks.length === 0) {
      toast.error('Add at least one content block')
      return false
    }
    return true
  }

  async function saveTemplate() {
    if (!validateDraft()) return
    await onSave(buildDraft())
  }

  async function sendTest() {
    if (!validateDraft() || !isEmail(testEmail)) return
    if (!onSendTest) {
      toast.error('Open the template from a campaign to send a test email')
      return
    }
    await onSendTest(buildDraft(), testEmail.trim())
    setTestOpen(false)
  }

  function removeSelectedBlock() {
    if (!selectedBlock) return
    setBlocks((current) =>
      current.filter((block) => block.id !== selectedBlock.id)
    )
    setSelectedBlockId(null)
  }

  const editor = (
    <section
      role='dialog'
      aria-modal='true'
      aria-label='Email template editor'
      className='fixed inset-0 z-[9999] flex h-dvh flex-col overflow-hidden bg-slate-100 text-foreground'
    >
      <header className='flex min-h-16 shrink-0 flex-wrap items-center gap-3 border-b bg-background px-4'>
        <Button type='button' variant='ghost' size='icon' onClick={onCancel}>
          <ArrowLeft />
          <span className='sr-only'>Back to templates</span>
        </Button>
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-label='Template name'
          className='h-9 max-w-md border-transparent text-base font-semibold shadow-none'
        />
        <div className='ms-auto flex items-center gap-2'>
          <Button
            type='button'
            variant='outline'
            onClick={() => setTestOpen(true)}
          >
            <Mail />
            <span className='hidden sm:inline'>Send test</span>
          </Button>
          <Button
            type='button'
            variant='outline'
            onClick={() => setPreview((value) => !value)}
          >
            {preview ? 'Back to editor' : 'Preview'}
          </Button>
          <Button
            type='button'
            disabled={saving}
            onClick={() => void saveTemplate()}
          >
            {saving && <LoaderCircle className='animate-spin' />}
            Save and exit
          </Button>
        </div>
      </header>

      <div
        className={cn(
          'grid min-h-0 flex-1',
          preview ? 'grid-cols-1' : 'lg:grid-cols-[320px_minmax(0,1fr)]'
        )}
      >
        {!preview && (
          <aside className='overflow-y-auto border-r bg-background p-4'>
            <h2 className='font-semibold'>Content blocks</h2>
            <p className='mt-1 text-xs text-muted-foreground'>
              Drag a block onto the email or click to add it.
            </p>
            <div className='mt-4 grid grid-cols-2 gap-2'>
              {blockOptions.map((option) => {
                const Icon = option.icon
                return (
                  <Button
                    key={option.type}
                    type='button'
                    variant='outline'
                    className='h-20 flex-col gap-2'
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = 'copy'
                      event.dataTransfer.setData(
                        'application/x-murika-template-block',
                        option.type
                      )
                    }}
                    onClick={() => addBlock(option.type)}
                  >
                    <Icon className='size-4' />
                    {option.label}
                  </Button>
                )
              })}
            </div>

            {selectedBlock && (
              <div className='mt-6 space-y-4 border-t pt-5'>
                <div className='flex items-center justify-between gap-2'>
                  <div>
                    <p className='font-semibold'>Block settings</p>
                    <p className='text-xs text-muted-foreground capitalize'>
                      {selectedBlock.type}
                    </p>
                  </div>
                  <Button
                    type='button'
                    size='icon'
                    variant='ghost'
                    className='text-destructive'
                    onClick={removeSelectedBlock}
                  >
                    <Trash2 />
                    <span className='sr-only'>Delete block</span>
                  </Button>
                </div>

                {selectedBlock.type === 'heading' && (
                  <>
                    <div className='space-y-1.5'>
                      <Label htmlFor='heading-level'>Heading size</Label>
                      <select
                        id='heading-level'
                        value={selectedBlock.level}
                        onChange={(event) =>
                          updateBlock(selectedBlock.id, {
                            level: Number(event.target.value) as 1 | 2 | 3,
                          })
                        }
                        className='h-9 w-full rounded-md border bg-background px-3 text-sm'
                      >
                        <option value={1}>Large</option>
                        <option value={2}>Medium</option>
                        <option value={3}>Small</option>
                      </select>
                    </div>
                    <AlignmentField
                      value={selectedBlock.align}
                      onChange={(align) =>
                        updateBlock(selectedBlock.id, { align })
                      }
                    />
                  </>
                )}

                {selectedBlock.type === 'paragraph' && (
                  <AlignmentField
                    value={selectedBlock.align}
                    onChange={(align) =>
                      updateBlock(selectedBlock.id, { align })
                    }
                  />
                )}

                {selectedBlock.type === 'footer' && (
                  <AlignmentField
                    value={selectedBlock.align}
                    onChange={(align) =>
                      updateBlock(selectedBlock.id, { align })
                    }
                  />
                )}

                {selectedBlock.type === 'image' && (
                  <>
                    <label className='flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border text-sm font-medium hover:bg-muted'>
                      {uploadingId === selectedBlock.id ? (
                        <LoaderCircle className='size-4 animate-spin' />
                      ) : (
                        <Upload className='size-4' />
                      )}
                      {selectedBlock.src ? 'Replace image' : 'Upload image'}
                      <input
                        type='file'
                        accept='image/*'
                        className='sr-only'
                        disabled={uploadingId !== null}
                        onChange={(event) =>
                          handleImageInput(selectedBlock.id, event)
                        }
                      />
                    </label>
                    <div className='space-y-1.5'>
                      <Label htmlFor='image-alt'>Image description</Label>
                      <Input
                        id='image-alt'
                        value={selectedBlock.alt}
                        onChange={(event) =>
                          updateBlock(selectedBlock.id, {
                            alt: event.target.value,
                          })
                        }
                      />
                    </div>
                  </>
                )}

                {selectedBlock.type === 'button' && (
                  <>
                    <div className='space-y-1.5'>
                      <Label htmlFor='button-link'>Destination link</Label>
                      <Input
                        id='button-link'
                        type='url'
                        value={selectedBlock.url}
                        onChange={(event) =>
                          updateBlock(selectedBlock.id, {
                            url: event.target.value,
                          })
                        }
                      />
                    </div>
                    <AlignmentField
                      value={selectedBlock.align}
                      onChange={(align) =>
                        updateBlock(selectedBlock.id, { align })
                      }
                    />
                  </>
                )}

                {selectedBlock.type === 'spacer' && (
                  <div className='space-y-2'>
                    <Label htmlFor={`spacer-${selectedBlock.id}`}>
                      Height: {selectedBlock.height}px
                    </Label>
                    <input
                      id={`spacer-${selectedBlock.id}`}
                      type='range'
                      min={8}
                      max={120}
                      value={selectedBlock.height}
                      onChange={(event) =>
                        updateBlock(selectedBlock.id, {
                          height: Number(event.target.value),
                        })
                      }
                      className='w-full'
                    />
                  </div>
                )}
              </div>
            )}

            <div className='mt-6 space-y-3 border-t pt-5'>
              <p className='font-semibold'>Template details</p>
              <div className='space-y-1.5'>
                <Label htmlFor='builder-category'>Category</Label>
                <Input
                  id='builder-category'
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                />
              </div>
              <div className='space-y-1.5'>
                <Label htmlFor='builder-folder'>Folder</Label>
                <Input
                  id='builder-folder'
                  value={folder}
                  onChange={(event) => setFolder(event.target.value)}
                />
              </div>
              <div className='space-y-1.5'>
                <Label htmlFor='builder-description'>Description</Label>
                <Textarea
                  id='builder-description'
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className='min-h-20'
                />
              </div>
            </div>
          </aside>
        )}

        {preview ? (
          <main className='min-h-0 overflow-hidden'>
            <TemplateEmailPreviewFrame blocks={blocks} className='h-full' />
          </main>
        ) : (
          <main
            className='min-h-0 overflow-auto p-4 sm:p-8'
            onDragOver={(event) => {
              event.preventDefault()
              if (blocks.length === 0) setDropIndex(0)
            }}
            onDrop={(event) => {
              if (blocks.length === 0) dropBlock(event, 0)
            }}
          >
            <div className='mx-auto min-h-full max-w-[760px] rounded-lg bg-white shadow-sm'>
              <div className='space-y-3 p-5 sm:p-8'>
                {blocks.map((block, index) => (
                  <div
                    key={block.id}
                    onClick={() => setSelectedBlockId(block.id)}
                    onDragOver={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      setDropIndex(index)
                    }}
                    onDrop={(event) => {
                      event.stopPropagation()
                      dropBlock(event, index)
                    }}
                    className={cn(
                      'group relative rounded-lg border border-transparent p-4 text-slate-900 transition-colors',
                      selectedBlockId === block.id && 'border-slate-400',
                      dropIndex === index && 'border-teal-600 bg-teal-50/50',
                      selectedBlockId !== block.id &&
                        dropIndex !== index &&
                        'hover:border-slate-200'
                    )}
                  >
                    <button
                      type='button'
                      draggable
                      className='absolute top-2 right-2 z-10 grid size-7 cursor-grab place-items-center rounded bg-white opacity-0 shadow-sm group-hover:opacity-100 active:cursor-grabbing'
                      aria-label='Drag to reorder block'
                      onDragStart={(event) => {
                        event.dataTransfer.effectAllowed = 'move'
                        event.dataTransfer.setData(
                          'application/x-murika-template-existing',
                          block.id
                        )
                      }}
                      onDragEnd={() => setDropIndex(null)}
                    >
                      <GripVertical className='size-4' />
                    </button>

                    {block.type === 'heading' && (
                      <input
                        type='text'
                        value={block.content}
                        aria-label='Heading text'
                        autoFocus={
                          selectedBlockId === block.id && !block.content
                        }
                        onChange={(event) =>
                          updateBlock(block.id, { content: event.target.value })
                        }
                        className={cn(
                          'min-h-12 w-full border-0 bg-transparent py-2 font-bold outline-none',
                          block.level === 1
                            ? 'text-3xl'
                            : block.level === 2
                              ? 'text-2xl'
                              : 'text-xl'
                        )}
                        style={{ textAlign: block.align }}
                      />
                    )}
                    {block.type === 'paragraph' && (
                      <Textarea
                        value={block.content}
                        aria-label='Paragraph text'
                        autoFocus={
                          selectedBlockId === block.id && !block.content
                        }
                        onChange={(event) =>
                          updateBlock(block.id, { content: event.target.value })
                        }
                        className='min-h-24 resize-none border-0 bg-transparent leading-7 shadow-none focus-visible:ring-0'
                        style={{ textAlign: block.align }}
                      />
                    )}
                    {block.type === 'footer' && (
                      <div className='border-t border-slate-200 pt-4'>
                        <Textarea
                          value={block.content}
                          aria-label='Footer text'
                          autoFocus={
                            selectedBlockId === block.id && !block.content
                          }
                          placeholder='Add company details, contact information, or unsubscribe text'
                          onChange={(event) =>
                            updateBlock(block.id, {
                              content: event.target.value,
                            })
                          }
                          className='min-h-20 resize-none border-0 bg-transparent text-xs leading-5 text-slate-500 shadow-none focus-visible:ring-0'
                          style={{ textAlign: block.align }}
                        />
                      </div>
                    )}
                    {block.type === 'image' && (
                      <label
                        className='block cursor-pointer'
                        onDragOver={(event) => {
                          event.preventDefault()
                          event.stopPropagation()
                        }}
                        onDrop={(event) => {
                          event.preventDefault()
                          event.stopPropagation()
                          void handleImageFile(
                            block.id,
                            event.dataTransfer.files?.[0]
                          )
                        }}
                      >
                        {block.src ? (
                          <img
                            src={block.src}
                            alt={block.alt}
                            className='max-h-[520px] w-full rounded-lg object-contain'
                          />
                        ) : (
                          <div className='grid h-52 place-items-center rounded-lg border-2 border-dashed border-slate-200 bg-slate-50 text-center text-slate-500'>
                            <div>
                              {uploadingId === block.id ? (
                                <LoaderCircle className='mx-auto size-8 animate-spin' />
                              ) : (
                                <Image className='mx-auto size-8' />
                              )}
                              <p className='mt-2 text-sm'>
                                Drop an image or click to upload
                              </p>
                            </div>
                          </div>
                        )}
                        <input
                          type='file'
                          accept='image/*'
                          className='sr-only'
                          disabled={uploadingId !== null}
                          onChange={(event) =>
                            handleImageInput(block.id, event)
                          }
                        />
                      </label>
                    )}
                    {block.type === 'button' && (
                      <div style={{ textAlign: block.align }}>
                        <input
                          value={block.label}
                          aria-label='Button text'
                          autoFocus={
                            selectedBlockId === block.id && !block.label
                          }
                          onChange={(event) =>
                            updateBlock(block.id, { label: event.target.value })
                          }
                          className='min-h-11 min-w-36 rounded-md bg-teal-700 px-5 py-3 text-center font-semibold text-white outline-none'
                        />
                      </div>
                    )}
                    {block.type === 'divider' && (
                      <hr className='my-5 border-slate-200' />
                    )}
                    {block.type === 'spacer' && (
                      <div style={{ height: block.height }} />
                    )}
                  </div>
                ))}
                <div
                  className={cn(
                    'grid min-h-24 place-items-center rounded-lg border-2 border-dashed text-sm transition-colors',
                    dropIndex === blocks.length
                      ? 'border-teal-600 bg-teal-50 text-teal-800'
                      : 'border-slate-200 text-slate-400'
                  )}
                  onDragOver={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    setDropIndex(blocks.length)
                  }}
                  onDrop={(event) => {
                    event.stopPropagation()
                    dropBlock(event, blocks.length)
                  }}
                >
                  Drag a content block here
                </div>
              </div>
            </div>
          </main>
        )}
      </div>

      {testOpen && (
        <div className='fixed inset-0 z-[10000] grid place-items-center bg-black/55 p-4'>
          <div
            role='dialog'
            aria-modal='true'
            aria-labelledby='template-test-title'
            className='w-full max-w-md rounded-xl border bg-background p-6 shadow-2xl'
          >
            <div className='flex items-start justify-between gap-4'>
              <div>
                <h2 id='template-test-title' className='text-lg font-semibold'>
                  Send a test email
                </h2>
                <p className='mt-1 text-sm text-muted-foreground'>
                  Send the current email design to one address.
                </p>
              </div>
              <Button
                type='button'
                size='icon'
                variant='ghost'
                onClick={() => setTestOpen(false)}
              >
                <X />
                <span className='sr-only'>Close</span>
              </Button>
            </div>
            <div className='mt-5 space-y-1.5'>
              <Label htmlFor='template-test-email'>Email address</Label>
              <Input
                id='template-test-email'
                type='email'
                value={testEmail}
                autoFocus
                onChange={(event) => setTestEmail(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && isEmail(testEmail)) {
                    void sendTest()
                  }
                }}
                disabled={!onSendTest}
              />
              {!onSendTest && (
                <p className='text-sm text-muted-foreground'>
                  Open this template from a campaign to send it. The Murika API
                  currently provides test sending for campaigns only.
                </p>
              )}
            </div>
            <div className='mt-6 flex justify-end gap-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setTestOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type='button'
                disabled={testing || !onSendTest || !isEmail(testEmail)}
                onClick={() => void sendTest()}
              >
                {testing && <LoaderCircle className='animate-spin' />}
                Send test
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  )

  return typeof document === 'undefined'
    ? null
    : createPortal(editor, document.body)
}

function AlignmentField({
  value,
  onChange,
}: {
  value: 'left' | 'center' | 'right'
  onChange: (value: 'left' | 'center' | 'right') => void
}) {
  return (
    <div className='space-y-1.5'>
      <Label htmlFor='block-alignment'>Alignment</Label>
      <select
        id='block-alignment'
        value={value}
        onChange={(event) =>
          onChange(event.target.value as 'left' | 'center' | 'right')
        }
        className='h-9 w-full rounded-md border bg-background px-3 text-sm'
      >
        <option value='left'>Left</option>
        <option value='center'>Center</option>
        <option value='right'>Right</option>
      </select>
    </div>
  )
}
