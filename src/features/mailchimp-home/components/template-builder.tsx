import { useState, type ChangeEvent, type DragEvent } from 'react'
import {
  ArrowLeft,
  GripVertical,
  Heading,
  Image,
  LoaderCircle,
  Minus,
  MousePointerClick,
  PanelTop,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react'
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

type TemplateBuilderProps = {
  template?: EmailTemplate | null
  saving?: boolean
  onCancel: () => void
  onSave: (template: Omit<EmailTemplate, 'id'>) => Promise<void>
}

const blockOptions = [
  { type: 'image', label: 'Image', icon: Image },
  { type: 'heading', label: 'Heading', icon: Heading },
  { type: 'paragraph', label: 'Paragraph', icon: PanelTop },
  { type: 'button', label: 'Button', icon: MousePointerClick },
  { type: 'divider', label: 'Divider', icon: Minus },
  { type: 'spacer', label: 'Spacer', icon: Plus },
] as const

function safeLink(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? value : '#'
  } catch {
    return '#'
  }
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
          return block.src ? (
            <img
              key={block.id}
              src={block.src}
              alt={block.alt}
              className={cn(
                'w-full rounded-lg object-cover',
                compact ? 'max-h-28' : 'max-h-[480px]'
              )}
            />
          ) : (
            <div
              key={block.id}
              className={cn(
                'grid place-items-center rounded-lg bg-slate-100 text-slate-400',
                compact ? 'h-20' : 'h-52'
              )}
            >
              <Image className={compact ? 'size-5' : 'size-10'} />
            </div>
          )
        }
        if (block.type === 'button') {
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
  onCancel,
  onSave,
}: TemplateBuilderProps) {
  const [name, setName] = useState(template?.name ?? 'Untitled template')
  const [category, setCategory] = useState(template?.category ?? 'Newsletter')
  const [folder, setFolder] = useState(template?.folder ?? 'Templates')
  const [description, setDescription] = useState(template?.description ?? '')
  const [blocks, setBlocks] = useState<EmailTemplateBlock[]>(
    template?.blocks?.length
      ? template.blocks
      : [createTemplateBlock('heading'), createTemplateBlock('paragraph')]
  )
  const [preview, setPreview] = useState(false)
  const [uploadingId, setUploadingId] = useState<string | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)

  function updateBlock(id: string, patch: Partial<EmailTemplateBlock>) {
    setBlocks((current) =>
      current.map((block) =>
        block.id === id ? ({ ...block, ...patch } as EmailTemplateBlock) : block
      )
    )
  }

  function dropBlock(event: DragEvent, index: number) {
    event.preventDefault()
    const existingId = event.dataTransfer.getData(
      'application/x-murika-template-existing'
    )
    const newType = event.dataTransfer.getData(
      'application/x-murika-template-block'
    ) as EmailTemplateBlock['type']

    setBlocks((current) => {
      const next = [...current]
      if (existingId) {
        const sourceIndex = next.findIndex((block) => block.id === existingId)
        if (sourceIndex < 0) return current
        const [moved] = next.splice(sourceIndex, 1)
        const destination = sourceIndex < index ? index - 1 : index
        next.splice(destination, 0, moved)
        return next
      }

      if (blockOptions.some((option) => option.type === newType)) {
        next.splice(index, 0, createTemplateBlock(newType))
      }
      return next
    })
    setDropIndex(null)
  }

  async function handleImageUpload(
    blockId: string,
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Choose an image file')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image must be smaller than 10 MB')
      return
    }

    setUploadingId(blockId)
    try {
      const uploaded = await uploadFile(
        file,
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
      toast.success('Image uploaded')
    } catch {
      toast.error('Image could not be uploaded')
    } finally {
      setUploadingId(null)
    }
  }

  async function saveTemplate() {
    if (!name.trim() || blocks.length === 0) {
      toast.error('Add a template name and at least one content block')
      return
    }
    const html = renderTemplateHtml(blocks)
    const plainText = renderTemplatePlainText(blocks)
    await onSave({
      name: name.trim(),
      category: category.trim() || 'Custom',
      folder: folder.trim() || 'Templates',
      format: template?.format ?? 'DESIGN',
      description: description.trim() || 'Reusable Murika email template.',
      eyebrow: (category.trim() || 'Murika').toUpperCase(),
      headline: firstTemplateHeading(blocks),
      body: firstTemplateParagraph(blocks) || plainText,
      accent: template?.accent ?? '',
      blocks,
      html,
      plainText,
    })
  }

  return (
    <section
      role='dialog'
      aria-modal='true'
      aria-label='Email template editor'
      className='fixed inset-0 z-[100] h-dvh overflow-hidden bg-muted/30'
    >
      <header className='flex min-h-16 flex-wrap items-center gap-3 border-b bg-background px-4'>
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
            onClick={() => setPreview((value) => !value)}
          >
            {preview ? 'Edit' : 'Preview'}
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

      <div className='grid h-[calc(100dvh-4rem)] lg:grid-cols-[280px_minmax(0,1fr)]'>
        <aside className='overflow-y-auto border-r bg-background p-4'>
          <h2 className='font-semibold'>Content blocks</h2>
          <p className='mt-1 text-xs text-muted-foreground'>
            Drag blocks onto the email, or click to add them.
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
                  onClick={() =>
                    setBlocks((current) => [
                      ...current,
                      createTemplateBlock(option.type),
                    ])
                  }
                >
                  <Icon className='size-4' />
                  {option.label}
                </Button>
              )
            })}
          </div>

          <div className='mt-6 space-y-3 border-t pt-5'>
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

        <main
          className='overflow-auto p-4 sm:p-8'
          onDragOver={(event) => {
            event.preventDefault()
            if (blocks.length === 0) setDropIndex(0)
          }}
          onDrop={(event) => {
            if (blocks.length === 0) dropBlock(event, 0)
          }}
        >
          <div className='mx-auto max-w-[760px] rounded-lg bg-white shadow-sm'>
            {preview ? (
              <TemplateDocumentPreview blocks={blocks} />
            ) : (
              <div className='space-y-3 p-5 sm:p-8'>
                {blocks.map((block, index) => (
                  <div
                    key={block.id}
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
                      'group relative rounded-lg border border-dashed p-4 text-slate-900 transition-colors',
                      dropIndex === index
                        ? 'border-teal-600 bg-teal-50/50'
                        : 'border-slate-300 hover:border-slate-500'
                    )}
                  >
                    <div className='absolute top-2 right-2 z-10 flex gap-1 rounded-md border bg-white p-1 opacity-100 shadow-sm sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100'>
                      <button
                        type='button'
                        draggable
                        className='grid size-7 cursor-grab place-items-center rounded hover:bg-slate-100 active:cursor-grabbing'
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
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        className='size-7 text-destructive'
                        onClick={() =>
                          setBlocks((current) =>
                            current.filter((item) => item.id !== block.id)
                          )
                        }
                      >
                        <Trash2 className='size-3.5' />
                      </Button>
                    </div>

                    {block.type === 'heading' && (
                      <div className='space-y-3 pr-24'>
                        <input
                          type='text'
                          value={block.content}
                          onChange={(event) =>
                            updateBlock(block.id, {
                              content: event.target.value,
                            })
                          }
                          className='h-auto w-full border-0 bg-transparent py-2 text-2xl font-bold outline-none placeholder:text-slate-400'
                          placeholder='Your headline'
                        />
                        <div className='flex gap-2'>
                          <select
                            value={block.level}
                            onChange={(event) =>
                              updateBlock(block.id, {
                                level: Number(event.target.value) as 1 | 2 | 3,
                              })
                            }
                            className='h-9 rounded-md border bg-white px-2 text-sm'
                          >
                            <option value={1}>Heading 1</option>
                            <option value={2}>Heading 2</option>
                            <option value={3}>Heading 3</option>
                          </select>
                          <select
                            value={block.align}
                            onChange={(event) =>
                              updateBlock(block.id, {
                                align: event.target.value as
                                  'left' | 'center' | 'right',
                              })
                            }
                            className='h-9 rounded-md border bg-white px-2 text-sm'
                          >
                            <option value='left'>Left</option>
                            <option value='center'>Center</option>
                            <option value='right'>Right</option>
                          </select>
                        </div>
                      </div>
                    )}
                    {block.type === 'paragraph' && (
                      <Textarea
                        value={block.content}
                        onChange={(event) =>
                          updateBlock(block.id, { content: event.target.value })
                        }
                        className='min-h-24 resize-none border-0 bg-transparent pr-24 leading-7 shadow-none focus-visible:ring-0'
                      />
                    )}
                    {block.type === 'image' && (
                      <div className='space-y-3 pt-8 sm:pt-0'>
                        {block.src ? (
                          <img
                            src={block.src}
                            alt={block.alt}
                            className='max-h-96 w-full rounded-lg object-contain'
                          />
                        ) : (
                          <div className='grid h-52 place-items-center rounded-lg bg-slate-100 text-slate-400'>
                            <Image className='size-10' />
                          </div>
                        )}
                        <div className='grid gap-2 sm:grid-cols-[1fr_auto]'>
                          <Input
                            value={block.src}
                            onChange={(event) =>
                              updateBlock(block.id, { src: event.target.value })
                            }
                            placeholder='Paste image URL'
                          />
                          <label className='inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium'>
                            {uploadingId === block.id ? (
                              <LoaderCircle className='size-4 animate-spin' />
                            ) : (
                              <Upload className='size-4' />
                            )}
                            Upload
                            <input
                              type='file'
                              accept='image/*'
                              className='sr-only'
                              disabled={uploadingId !== null}
                              onChange={(event) =>
                                void handleImageUpload(block.id, event)
                              }
                            />
                          </label>
                        </div>
                        <Input
                          value={block.alt}
                          onChange={(event) =>
                            updateBlock(block.id, { alt: event.target.value })
                          }
                          placeholder='Image description (alt text)'
                        />
                      </div>
                    )}
                    {block.type === 'button' && (
                      <div className='grid gap-3 pt-8 sm:grid-cols-2 sm:pt-0'>
                        <Input
                          value={block.label}
                          onChange={(event) =>
                            updateBlock(block.id, { label: event.target.value })
                          }
                          placeholder='Button label'
                        />
                        <Input
                          value={block.url}
                          onChange={(event) =>
                            updateBlock(block.id, { url: event.target.value })
                          }
                          placeholder='https://example.com'
                        />
                      </div>
                    )}
                    {block.type === 'divider' && <hr className='my-5' />}
                    {block.type === 'spacer' && (
                      <div className='space-y-2 pt-8 sm:pt-0'>
                        <Label htmlFor={`spacer-${block.id}`}>
                          Spacer height: {block.height}px
                        </Label>
                        <input
                          id={`spacer-${block.id}`}
                          type='range'
                          min={8}
                          max={120}
                          value={block.height}
                          onChange={(event) =>
                            updateBlock(block.id, {
                              height: Number(event.target.value),
                            })
                          }
                          className='w-full'
                        />
                      </div>
                    )}
                  </div>
                ))}
                <div
                  className={cn(
                    'grid min-h-16 place-items-center rounded-lg border-2 border-dashed text-sm transition-colors',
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
                  Drop a content block here
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </section>
  )
}
