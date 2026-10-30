import { useMemo, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  Check,
  Eye,
  LayoutTemplate,
  LoaderCircle,
  Mail,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { templateCategories } from '../data'
import type { Campaign, EmailTemplate } from '../types'

type TemplateLibraryProps = {
  campaign?: Campaign
  templates: EmailTemplate[]
  onUseTemplate?: (template: EmailTemplate) => void
  onCreateTemplate: (template: Omit<EmailTemplate, 'id'>) => Promise<void>
  onUpdateTemplate: (template: EmailTemplate) => Promise<void>
  onDeleteTemplate: (template: EmailTemplate) => Promise<void>
  onGetTemplate: (id: string) => Promise<EmailTemplate | null>
  onCreateFromScratch?: () => void
  onBack: () => void
  loading?: boolean
  error?: boolean
  mutating?: boolean
}

type TemplateTab = 'templates' | 'selected' | 'featured'

function TemplateArtwork({
  template,
  expanded = false,
}: {
  template: EmailTemplate
  expanded?: boolean
}) {
  return (
    <div
      className={cn(
        'relative mx-auto flex w-full flex-col overflow-hidden rounded-lg border border-black/5 bg-card text-card-foreground shadow-sm',
        expanded ? 'max-w-xl' : 'max-w-[22rem]'
      )}
      aria-hidden='true'
    >
      <div
        className={cn(
          'relative overflow-hidden bg-gradient-to-br px-6 py-7 text-white',
          template.accent,
          expanded ? 'min-h-52 px-10 py-10' : 'min-h-40'
        )}
      >
        <div className='absolute -top-10 -right-12 size-40 rounded-full border border-white/30 bg-white/15' />
        <div className='absolute -bottom-14 -left-12 size-44 rounded-full border border-white/20 bg-black/10' />
        <div className='relative'>
          <div className='mb-5 flex items-center justify-between'>
            <span className='text-[10px] font-bold tracking-[0.22em] uppercase'>
              murika
            </span>
            <span className='size-2 rounded-full bg-white/85' />
          </div>
          <p className='text-[10px] font-medium tracking-[0.14em] uppercase opacity-85'>
            {template.eyebrow}
          </p>
          <p
            className={cn(
              'mt-2 max-w-64 font-semibold tracking-tight',
              expanded ? 'text-3xl' : 'text-xl'
            )}
          >
            {template.headline}
          </p>
        </div>
      </div>
      <div className={cn('bg-card p-6', expanded && 'px-10 py-8')}>
        <div className='mb-4 space-y-2'>
          <div className='h-2 w-full rounded-full bg-muted' />
          <div className='h-2 w-11/12 rounded-full bg-muted' />
          <div className='h-2 w-3/4 rounded-full bg-muted' />
        </div>
        <div className='flex items-end justify-between gap-3'>
          <div className='h-8 w-24 rounded-md bg-primary' />
          <div className='flex gap-1'>
            <div className='size-2 rounded-full bg-muted-foreground/30' />
            <div className='size-2 rounded-full bg-muted-foreground/30' />
            <div className='size-2 rounded-full bg-muted-foreground/30' />
          </div>
        </div>
      </div>
    </div>
  )
}

function TemplateCard({
  template,
  selected,
  onUse,
  onPreview,
  onEdit,
  onDelete,
}: {
  template: EmailTemplate
  selected: boolean
  onUse?: () => void
  onPreview: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <Card
      className={cn(
        'group relative overflow-hidden rounded-xl py-0 transition-[border-color,box-shadow] focus-within:border-foreground/40 focus-within:ring-2 focus-within:ring-ring/30 hover:border-foreground/30 hover:shadow-md',
        selected && 'border-foreground/40 ring-1 ring-foreground/15'
      )}
    >
      <div className='relative bg-muted/35 p-4 sm:p-5'>
        <TemplateArtwork template={template} />
        <div className='absolute inset-0 flex items-end justify-center bg-gradient-to-t from-background via-background/70 to-transparent p-5 opacity-100 transition-opacity sm:items-center sm:bg-background/80 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100'>
          <div className='grid w-full max-w-56 gap-2'>
            {onUse && (
              <Button type='button' onClick={onUse}>
                <Mail />
                Use template
              </Button>
            )}
            <Button type='button' variant='outline' onClick={onPreview}>
              <Eye />
              Preview
            </Button>
          </div>
        </div>
      </div>
      <div className='flex min-h-32 flex-col p-5'>
        <div className='flex items-start justify-between gap-3'>
          <h3 className='font-semibold'>{template.name}</h3>
          {selected && (
            <Badge variant='secondary' className='shrink-0 gap-1'>
              <Check />
              In use
            </Badge>
          )}
        </div>
        <p className='mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground'>
          {template.description}
        </p>
        <div className='mt-auto flex items-center gap-1.5 pt-4 text-xs text-muted-foreground'>
          <Mail className='size-3.5' />
          Email · {template.category}
          <span className='ms-auto flex gap-1'>
            <Button
              type='button'
              size='icon'
              variant='ghost'
              className='size-7'
              onClick={onEdit}
              aria-label={`Edit ${template.name}`}
            >
              <Pencil className='size-3.5' />
            </Button>
            <Button
              type='button'
              size='icon'
              variant='ghost'
              className='size-7 text-destructive hover:text-destructive'
              onClick={onDelete}
              aria-label={`Delete ${template.name}`}
            >
              <Trash2 className='size-3.5' />
            </Button>
          </span>
        </div>
      </div>
    </Card>
  )
}

export function TemplateLibrary({
  campaign,
  templates,
  onUseTemplate,
  onCreateTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
  onGetTemplate,
  onCreateFromScratch,
  onBack,
  loading = false,
  error = false,
  mutating = false,
}: TemplateLibraryProps) {
  const [activeTab, setActiveTab] = useState<TemplateTab>('templates')
  const [activeCategory, setActiveCategory] = useState<string>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [previewTemplate, setPreviewTemplate] = useState<EmailTemplate | null>(
    null
  )
  const [previewLoading, setPreviewLoading] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<
    EmailTemplate | 'new' | null
  >(null)
  const [pendingDelete, setPendingDelete] = useState<EmailTemplate | null>(null)

  const editorTemplate =
    editingTemplate && editingTemplate !== 'new' ? editingTemplate : null
  const displayedTab =
    !campaign && activeTab === 'selected' ? 'templates' : activeTab

  const availableCategories = useMemo(
    () => [
      ...new Set<string>([
        ...templateCategories,
        ...templates.map((template) => template.category).filter(Boolean),
      ]),
    ],
    [templates]
  )

  const visibleTemplates = useMemo(() => {
    let tabTemplates = templates

    if (displayedTab === 'selected') {
      tabTemplates = campaign?.templateId
        ? templates.filter((template) => template.id === campaign.templateId)
        : []
    } else if (displayedTab === 'featured') {
      tabTemplates = templates.slice(0, 4)
    }

    const normalizedQuery = searchQuery.trim().toLowerCase()

    return tabTemplates.filter((template) => {
      const matchesCategory =
        activeCategory === 'All' || template.category === activeCategory
      const matchesSearch =
        normalizedQuery.length === 0 ||
        [
          template.name,
          template.category,
          template.description,
          template.headline,
        ].some((value) => value.toLowerCase().includes(normalizedQuery))

      return matchesCategory && matchesSearch
    })
  }, [
    activeCategory,
    campaign?.templateId,
    displayedTab,
    searchQuery,
    templates,
  ])

  function useTemplate(template: EmailTemplate) {
    if (!onUseTemplate) return
    setPreviewTemplate(null)
    onUseTemplate(template)
  }

  async function previewTemplateById(template: EmailTemplate) {
    setPreviewTemplate(template)
    setPreviewLoading(true)
    try {
      setPreviewTemplate((await onGetTemplate(template.id)) ?? template)
    } catch {
      setPreviewTemplate(template)
    } finally {
      setPreviewLoading(false)
    }
  }

  async function submitTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    const category = String(data.get('category') ?? '').trim()
    const description = String(data.get('description') ?? '').trim()
    const headline = String(data.get('headline') ?? '').trim()
    const body = String(data.get('body') ?? '').trim()
    if (!name || !headline || !body) return

    const draft = {
      name,
      category: category || 'Custom',
      folder: String(data.get('folder') ?? '').trim() || 'Templates',
      format: editorTemplate?.format ?? ('DESIGN' as const),
      description,
      eyebrow: category || 'MURIKA',
      headline,
      body,
      accent:
        editorTemplate?.accent ??
        'from-violet-500/85 via-fuchsia-500/70 to-orange-400/80',
    }

    try {
      if (editorTemplate) {
        await onUpdateTemplate({ ...editorTemplate, ...draft })
      } else {
        await onCreateTemplate(draft)
      }
      setEditingTemplate(null)
    } catch {
      // The mutation shows the error toast. Keep this dialog open so the user
      // can retry without losing their template content.
    }
  }

  async function confirmDeleteTemplate() {
    if (!pendingDelete) return
    try {
      await onDeleteTemplate(pendingDelete)
      setPendingDelete(null)
    } catch {
      // Keep the confirmation open when the server did not delete the item.
    }
  }

  return (
    <section className='min-w-0 bg-background text-foreground'>
      <div className='mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8'>
        <header className='mb-7 flex flex-wrap items-start justify-between gap-4 sm:items-center'>
          <div className='flex items-start gap-3 sm:items-center'>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              onClick={onBack}
              aria-label={
                campaign ? 'Back to campaign setup' : 'Back to campaigns'
              }
            >
              <ArrowLeft />
            </Button>
            <div>
              <p className='max-w-[65vw] truncate text-sm text-muted-foreground sm:max-w-xl'>
                {campaign?.name ?? 'Create and manage reusable email designs'}
              </p>
              <h1 className='text-3xl font-semibold tracking-tight sm:text-4xl'>
                Email templates
              </h1>
            </div>
          </div>
          <div className='flex flex-wrap gap-2'>
            {onCreateFromScratch && (
              <Button
                type='button'
                variant='outline'
                onClick={onCreateFromScratch}
              >
                <Mail />
                Blank email
              </Button>
            )}
            <Button type='button' onClick={() => setEditingTemplate('new')}>
              <Plus />
              Create template
            </Button>
          </div>
        </header>

        <Tabs
          value={displayedTab}
          onValueChange={(value) => setActiveTab(value as TemplateTab)}
          className='gap-0'
        >
          <TabsList className='h-auto w-full justify-start gap-5 overflow-x-auto rounded-none border-b bg-transparent p-0'>
            <TabsTrigger
              value='templates'
              className='rounded-none border-0 border-b-2 border-transparent px-1 py-3 shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none'
            >
              Murika templates
            </TabsTrigger>
            {campaign && (
              <TabsTrigger
                value='selected'
                className='rounded-none border-0 border-b-2 border-transparent px-1 py-3 shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none'
              >
                Selected
              </TabsTrigger>
            )}
            <TabsTrigger
              value='featured'
              className='rounded-none border-0 border-b-2 border-transparent px-1 py-3 shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none'
            >
              Featured
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div
          className='mt-6 flex gap-2 overflow-x-auto pb-2'
          aria-label='Template categories'
        >
          {availableCategories.map((category) => (
            <Button
              key={category}
              type='button'
              size='sm'
              variant={activeCategory === category ? 'default' : 'outline'}
              className='shrink-0 rounded-full'
              aria-pressed={activeCategory === category}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </Button>
          ))}
        </div>

        <div className='mt-5 flex flex-wrap items-center justify-between gap-4'>
          <div className='relative w-full max-w-md'>
            <Search className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
            <Input
              type='search'
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder='Search templates'
              aria-label='Search email templates'
              className='h-11 bg-card pl-9'
            />
          </div>
          <p className='text-sm text-muted-foreground' aria-live='polite'>
            {visibleTemplates.length}{' '}
            {visibleTemplates.length === 1 ? 'template' : 'templates'}
          </p>
        </div>

        <div className='mt-8 flex items-center gap-2 border-b pb-4'>
          <LayoutTemplate className='size-5' />
          <h2 className='text-2xl font-semibold'>
            {activeCategory === 'All' ? 'All templates' : activeCategory}
          </h2>
        </div>

        {loading && (
          <div className='flex items-center gap-2 py-10 text-sm text-muted-foreground'>
            <LoaderCircle className='size-4 animate-spin' />
            Loading templates…
          </div>
        )}
        {error && (
          <p role='alert' className='py-6 text-sm text-destructive'>
            Templates could not be loaded from Murika. Please refresh and try
            again.
          </p>
        )}

        {!loading && !error && visibleTemplates.length > 0 ? (
          <div className='mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4'>
            {visibleTemplates.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                selected={campaign?.templateId === template.id}
                onUse={onUseTemplate ? () => useTemplate(template) : undefined}
                onPreview={() => void previewTemplateById(template)}
                onEdit={() => setEditingTemplate(template)}
                onDelete={() => setPendingDelete(template)}
              />
            ))}
          </div>
        ) : !loading && !error ? (
          <div className='mt-6 rounded-xl border border-dashed bg-muted/20 px-6 py-16 text-center'>
            <Sparkles className='mx-auto size-9 text-muted-foreground' />
            <h3 className='mt-4 text-lg font-semibold'>
              {displayedTab === 'selected' && !campaign?.templateId
                ? 'No template selected yet'
                : 'No templates found'}
            </h3>
            <p className='mx-auto mt-1 max-w-md text-sm text-muted-foreground'>
              {displayedTab === 'selected' && !campaign?.templateId
                ? 'Choose a template for this campaign and it will appear here.'
                : 'Try another search or category, or create a new template.'}
            </p>
            {onCreateFromScratch ? (
              <Button
                type='button'
                variant='outline'
                className='mt-5'
                onClick={onCreateFromScratch}
              >
                Create from scratch
              </Button>
            ) : (
              <Button
                type='button'
                className='mt-5'
                onClick={() => setEditingTemplate('new')}
              >
                <Plus />
                Create template
              </Button>
            )}
          </div>
        ) : null}
      </div>

      <Dialog
        open={previewTemplate !== null}
        onOpenChange={(open) => {
          if (!open) setPreviewTemplate(null)
        }}
      >
        <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-4xl'>
          {previewTemplate && (
            <>
              <DialogHeader>
                <DialogTitle className='text-2xl'>
                  {previewTemplate.name}
                </DialogTitle>
                <DialogDescription>
                  {previewLoading
                    ? 'Refreshing template from Murika…'
                    : previewTemplate.description}
                </DialogDescription>
              </DialogHeader>
              <div className='grid items-start gap-6 py-2 md:grid-cols-[minmax(0,1.45fr)_minmax(14rem,0.75fr)]'>
                <div className='rounded-xl bg-muted/40 p-4 sm:p-6'>
                  <TemplateArtwork template={previewTemplate} expanded />
                </div>
                <div className='space-y-5'>
                  <div>
                    <p className='text-xs font-medium tracking-wider text-muted-foreground uppercase'>
                      Template category
                    </p>
                    <p className='mt-1 font-medium'>
                      {previewTemplate.category}
                    </p>
                  </div>
                  <div>
                    <p className='text-xs font-medium tracking-wider text-muted-foreground uppercase'>
                      Headline
                    </p>
                    <p className='mt-1 font-medium'>
                      {previewTemplate.headline}
                    </p>
                  </div>
                  <p className='text-sm leading-6 text-muted-foreground'>
                    {previewTemplate.body}
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setPreviewTemplate(null)}
                >
                  Keep browsing
                </Button>
                {onUseTemplate && (
                  <Button
                    type='button'
                    onClick={() => useTemplate(previewTemplate)}
                  >
                    Use this template
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={editingTemplate !== null}
        onOpenChange={(open) => {
          if (!open) setEditingTemplate(null)
        }}
      >
        <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl'>
          <DialogHeader>
            <DialogTitle>
              {editorTemplate ? 'Edit template' : 'Create template'}
            </DialogTitle>
            <DialogDescription>
              Save a reusable email design to your Murika template library.
            </DialogDescription>
          </DialogHeader>
          <form className='space-y-4' onSubmit={submitTemplate}>
            <div className='grid gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='template-name'>Template name</Label>
                <Input
                  id='template-name'
                  name='name'
                  required
                  defaultValue={editorTemplate?.name ?? ''}
                  placeholder='Monthly newsletter'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='template-category'>Category</Label>
                <Input
                  id='template-category'
                  name='category'
                  defaultValue={editorTemplate?.category ?? 'Newsletter'}
                  placeholder='Newsletter'
                />
              </div>
            </div>
            <div className='space-y-2'>
              <Label htmlFor='template-folder'>Folder</Label>
              <Input
                id='template-folder'
                name='folder'
                defaultValue={editorTemplate?.folder ?? 'Templates'}
                placeholder='Templates'
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='template-description'>Description</Label>
              <Input
                id='template-description'
                name='description'
                defaultValue={editorTemplate?.description ?? ''}
                placeholder='What this template is for'
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='template-headline'>Headline</Label>
              <Input
                id='template-headline'
                name='headline'
                required
                defaultValue={editorTemplate?.headline ?? ''}
                placeholder='Your headline'
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='template-body'>Email content</Label>
              <Textarea
                id='template-body'
                name='body'
                required
                defaultValue={editorTemplate?.body ?? ''}
                placeholder='Write the reusable email content…'
                className='min-h-44'
              />
            </div>
            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                onClick={() => setEditingTemplate(null)}
              >
                Cancel
              </Button>
              <Button type='submit' disabled={mutating}>
                {mutating && <LoaderCircle className='animate-spin' />}
                {editorTemplate ? 'Save changes' : 'Create template'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null)
        }}
      >
        <DialogContent className='sm:max-w-md'>
          <DialogHeader>
            <DialogTitle>Delete template?</DialogTitle>
            <DialogDescription>
              {pendingDelete
                ? `“${pendingDelete.name}” will be permanently removed from Murika.`
                : 'This template will be permanently removed.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => setPendingDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type='button'
              variant='destructive'
              disabled={!pendingDelete || mutating}
              onClick={() => void confirmDeleteTemplate()}
            >
              {mutating && <LoaderCircle className='animate-spin' />}
              Delete template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
