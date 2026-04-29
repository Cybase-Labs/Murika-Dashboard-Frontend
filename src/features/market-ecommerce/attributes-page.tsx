// src/features/market-ecommerce/attributes-page.tsx

import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Brush,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Layers3,
  Loader2,
  PackageSearch,
  Pencil,
  PlusCircle,
  Ruler,
  SearchIcon,
  Sparkles,
  Trash2,
} from 'lucide-react'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

type AttributeItem = {
  id: string
  name: string
}

type PaginatedAttributeResponse = {
  data: AttributeItem[]
  page: number
  limit: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

type AttributePageVariant = 'colors' | 'sizes'

type MarketEcommerceAttributesPageProps = {
  variant: AttributePageVariant
  queryKey: string
  title: string
  subtitle: string
  createLabel: string
  editLabel: string
  emptyLabel: string
  searchPlaceholder: string
  listFn: (params: {
    page?: number
    limit?: number
    search?: string
  }) => Promise<PaginatedAttributeResponse>
  createFn: (payload: { name: string }) => Promise<unknown>
  updateFn: (id: string, payload: { name: string }) => Promise<unknown>
  deleteFn: (id: string) => Promise<unknown>
}

const PALETTE = ['#f71849', '#f98d21', '#fed41e', '#aee50b', '#9867f6', '#582898'] as const
const DELETE_CONFIRM_SECONDS = 5
const PAGE_LIMIT = 20

const colorMap: Record<string, string> = {
  black: '#111827',
  white: '#ffffff',
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#eab308',
  orange: '#f97316',
  purple: '#8b5cf6',
  pink: '#ec4899',
  gray: '#6b7280',
  grey: '#6b7280',
  brown: '#92400e',
  beige: '#d6b48c',
  gold: '#f59e0b',
  silver: '#cbd5e1',
}

const sizeScale: Record<string, string> = {
  xs: 'text-xs',
  s: 'text-sm',
  sm: 'text-sm',
  m: 'text-base',
  md: 'text-base',
  l: 'text-lg',
  lg: 'text-lg',
  xl: 'text-xl',
  xxl: 'text-2xl',
  '2xl': 'text-2xl',
  '3xl': 'text-3xl',
}

const getErrorMessage = (error: unknown, fallback: string) => {
  return (
    (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
    fallback
  )
}

function getColorPreview(name: string) {
  return colorMap[name.trim().toLowerCase()] || PALETTE[Math.abs(name.length) % PALETTE.length]
}

function AttributeVisual({
  variant,
  name,
}: {
  variant: AttributePageVariant
  name: string
}) {
  if (variant === 'colors') {
    const color = getColorPreview(name)
    const isWhite = color.toLowerCase() === '#ffffff'

    return (
      <div className='relative flex h-14 w-14 items-center justify-center rounded-2xl border border-border/60 bg-muted shadow-sm'>
        <div
          className={`h-9 w-9 rounded-full border shadow-inner ${
            isWhite ? 'border-slate-300' : 'border-transparent'
          }`}
          style={{ backgroundColor: color }}
        />
      </div>
    )
  }

  const normalized = name.trim().toLowerCase()
  const textClass = sizeScale[normalized] || 'text-xl'

  return (
    <div
      className='flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-sm'
      style={{ backgroundColor: PALETTE[Math.abs(name.length) % PALETTE.length] }}
    >
      <span className={`font-black uppercase leading-none ${textClass}`}>
        {name.slice(0, 3)}
      </span>
    </div>
  )
}

export function MarketEcommerceAttributesPage({
  variant,
  queryKey,
  title,
  subtitle,
  createLabel,
  editLabel,
  emptyLabel,
  searchPlaceholder,
  listFn,
  createFn,
  updateFn,
  deleteFn,
}: MarketEcommerceAttributesPageProps) {
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create')
  const [form, setForm] = useState<{ id?: string; name: string }>({ name: '' })
  const [deleteTarget, setDeleteTarget] = useState<AttributeItem | null>(null)
  const [deleteCountdown, setDeleteCountdown] = useState(0)

  const Icon = variant === 'colors' ? Brush : Ruler

  const listQuery = useQuery({
    queryKey: [queryKey, page, PAGE_LIMIT, appliedSearch],
    queryFn: () =>
      listFn({
        page,
        limit: PAGE_LIMIT,
        search: appliedSearch || undefined,
      }),
  })

  const items = listQuery.data?.data ?? []
  const total = listQuery.data?.total ?? 0
  const totalPages = listQuery.data?.totalPages ?? 1
  const hasNextPage = Boolean(listQuery.data?.hasNextPage)
  const hasPrevPage = Boolean(listQuery.data?.hasPrevPage)

  const filteredLocalItems = useMemo(() => {
    return [...items].sort((a, b) => a.name.localeCompare(b.name))
  }, [items])

  const invalidateItems = () => {
    queryClient.invalidateQueries({ queryKey: [queryKey] })
    queryClient.invalidateQueries({
      predicate: (query) =>
        query.queryKey.some((part) =>
          String(part).toLowerCase().includes('market-ecommerce')
        ),
    })
  }

  const resetForm = () => {
    setDialogMode('create')
    setForm({ name: '' })
  }

  const createMutation = useMutation({
    mutationFn: createFn,
    onSuccess: () => {
      toast.success(`${createLabel} created successfully`)
      setDialogOpen(false)
      resetForm()
      invalidateItems()
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, `Failed to create ${createLabel.toLowerCase()}`))
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { name: string } }) =>
      updateFn(id, payload),
    onSuccess: () => {
      toast.success(`${editLabel} updated successfully`)
      setDialogOpen(false)
      resetForm()
      invalidateItems()
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, `Failed to update ${editLabel.toLowerCase()}`))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteFn,
    onSuccess: () => {
      toast.success(`${editLabel} deleted successfully`)
      setDeleteTarget(null)
      invalidateItems()
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, `Failed to delete ${editLabel.toLowerCase()}`))
    },
  })

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1)
      setAppliedSearch(searchTerm.trim())
    }, 400)

    return () => clearTimeout(timer)
  }, [searchTerm])

  useEffect(() => {
    if (!deleteTarget) {
      setDeleteCountdown(0)
      return
    }

    setDeleteCountdown(DELETE_CONFIRM_SECONDS)

    const timer = setInterval(() => {
      setDeleteCountdown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)

    return () => clearInterval(timer)
  }, [deleteTarget])

  const openCreateDialog = () => {
    setDialogMode('create')
    setForm({ name: '' })
    setDialogOpen(true)
  }

  const openEditDialog = (item: AttributeItem) => {
    setDialogMode('edit')
    setForm({
      id: item.id,
      name: item.name || '',
    })
    setDialogOpen(true)
  }

  const submitForm = () => {
    const name = form.name.trim()

    if (!name) {
      toast.error(`${createLabel} name is required`)
      return
    }

    if (dialogMode === 'create') {
      createMutation.mutate({ name })
      return
    }

    if (!form.id) return

    updateMutation.mutate({
      id: form.id,
      payload: { name },
    })
  }

  const isSaving = createMutation.isPending || updateMutation.isPending

  return (
    <>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-5 bg-gradient-to-b from-background via-muted/10 to-background sm:gap-6'>
        <section className='overflow-hidden rounded-3xl border border-border/60 bg-background shadow-sm'>
          <div className='relative p-5 sm:p-6'>
            <div className='absolute inset-0 bg-gradient-to-br from-purple-500/10 via-orange-500/5 to-lime-400/10' />

            <div className='relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
              <div className='max-w-2xl'>
                <div className='mb-3 inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur'>
                  <Sparkles className='h-3.5 w-3.5' style={{ color: PALETTE[4] }} />
                  Market Ecommerce
                </div>

                <h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>
                  {title}
                </h1>

                <p className='mt-2 max-w-xl text-sm text-muted-foreground'>
                  {subtitle}
                </p>
              </div>

              <Button
                onClick={openCreateDialog}
                className='h-10 rounded-xl px-4 text-white shadow-sm'
                style={{ backgroundColor: PALETTE[4] }}
              >
                <PlusCircle size={16} className='mr-2' />
                Add {createLabel}
              </Button>
            </div>

            <div className='relative mt-5 grid gap-3 sm:grid-cols-3'>
              <Card className='border-border/60 bg-background/80 shadow-none backdrop-blur'>
                <CardContent className='flex items-center justify-between p-4'>
                  <div>
                    <p className='text-xs text-muted-foreground'>Total</p>
                    <p className='mt-1 text-2xl font-bold'>{total}</p>
                  </div>

                  <div
                    className='flex h-10 w-10 items-center justify-center rounded-2xl text-white'
                    style={{ backgroundColor: PALETTE[4] }}
                  >
                    <Icon size={18} />
                  </div>
                </CardContent>
              </Card>

              <Card className='border-border/60 bg-background/80 shadow-none backdrop-blur'>
                <CardContent className='flex items-center justify-between p-4'>
                  <div>
                    <p className='text-xs text-muted-foreground'>Current Page</p>
                    <p className='mt-1 text-2xl font-bold'>{page}</p>
                  </div>

                  <div
                    className='flex h-10 w-10 items-center justify-center rounded-2xl text-white'
                    style={{ backgroundColor: PALETTE[1] }}
                  >
                    <Layers3 size={18} />
                  </div>
                </CardContent>
              </Card>

              <Card className='border-border/60 bg-background/80 shadow-none backdrop-blur'>
                <CardContent className='flex items-center justify-between p-4'>
                  <div>
                    <p className='text-xs text-muted-foreground'>Total Pages</p>
                    <p className='mt-1 text-2xl font-bold'>{totalPages}</p>
                  </div>

                  <div
                    className='flex h-10 w-10 items-center justify-center rounded-2xl text-white'
                    style={{ backgroundColor: PALETTE[3] }}
                  >
                    <CircleDot size={18} />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <Card className='border-border/60 bg-background shadow-sm'>
          <CardHeader className='border-b bg-background/80'>
            <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
              <div>
                <CardTitle className='text-base'>{title} Library</CardTitle>
                <p className='mt-1 text-xs text-muted-foreground'>
                  Manage ecommerce {variant} used when creating product variants.
                </p>
              </div>

              <div className='relative'>
                <SearchIcon className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />

                <Input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder={searchPlaceholder}
                  className='h-9 w-full rounded-xl pl-9 sm:w-72'
                />
              </div>
            </div>
          </CardHeader>

          <CardContent className='p-4'>
            {listQuery.isLoading ? (
              <div className='flex items-center gap-2 rounded-2xl border border-dashed p-8 text-sm text-muted-foreground'>
                <Loader2 className='h-4 w-4 animate-spin' />
                Loading ecommerce {variant}...
              </div>
            ) : filteredLocalItems.length === 0 ? (
              <div className='flex flex-col items-center justify-center rounded-2xl border border-dashed p-10 text-center'>
                <div className='mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted'>
                  <PackageSearch className='h-5 w-5 text-muted-foreground' />
                </div>

                <p className='text-sm font-medium'>{emptyLabel}</p>

                <p className='mt-1 max-w-sm text-xs text-muted-foreground'>
                  Try changing your search, or create a new {createLabel.toLowerCase()}.
                </p>

                <Button
                  onClick={openCreateDialog}
                  className='mt-4 rounded-xl text-white'
                  style={{ backgroundColor: PALETTE[4] }}
                >
                  <PlusCircle size={14} className='mr-2' />
                  Add {createLabel}
                </Button>
              </div>
            ) : (
              <>
                <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                  {filteredLocalItems.map((item) => (
                    <article
                      key={item.id}
                      className='group overflow-hidden rounded-3xl border border-border/60 bg-background shadow-sm transition hover:-translate-y-0.5 hover:shadow-md'
                    >
                      <div className='bg-gradient-to-br from-muted/60 via-background to-muted/30 p-4'>
                        <div className='flex items-start justify-between gap-3'>
                          <AttributeVisual variant={variant} name={item.name} />

                          <div className='rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground'>
                            {variant === 'colors' ? 'Color' : 'Size'}
                          </div>
                        </div>

                        <div className='mt-5'>
                          <p className='text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground'>
                            Ecommerce {variant === 'colors' ? 'Color' : 'Size'}
                          </p>

                          <h3 className='mt-1 line-clamp-1 text-xl font-black tracking-tight'>
                            {item.name}
                          </h3>

                          <p className='mt-2 text-xs text-muted-foreground'>
                            Available for product variant selection.
                          </p>
                        </div>
                      </div>

                      <div className='flex items-center justify-end gap-1 border-t border-border/60 p-3'>
                        <Button
                          size='sm'
                          variant='ghost'
                          className='h-8 rounded-xl px-2 text-xs'
                          style={{ color: PALETTE[4] }}
                          onClick={() => openEditDialog(item)}
                        >
                          <Pencil size={12} className='mr-1' />
                          Edit
                        </Button>

                        <Button
                          size='sm'
                          variant='ghost'
                          className='h-8 rounded-xl px-2 text-xs'
                          style={{ color: PALETTE[0] }}
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 size={12} className='mr-1' />
                          Delete
                        </Button>
                      </div>
                    </article>
                  ))}
                </div>

                <div className='mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between'>
                  <p className='text-xs text-muted-foreground'>
                    Showing page {page} of {totalPages}. Total {total} records.
                  </p>

                  <div className='flex items-center gap-2'>
                    <Button
                      variant='outline'
                      size='sm'
                      className='rounded-xl'
                      disabled={!hasPrevPage || listQuery.isFetching}
                      onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                    >
                      <ChevronLeft size={14} className='mr-1' />
                      Previous
                    </Button>

                    <Button
                      variant='outline'
                      size='sm'
                      className='rounded-xl'
                      disabled={!hasNextPage || listQuery.isFetching}
                      onClick={() => setPage((prev) => prev + 1)}
                    >
                      Next
                      <ChevronRight size={14} className='ml-1' />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Dialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open)
            if (!open) resetForm()
          }}
        >
          <DialogContent className='sm:max-w-[460px]'>
            <DialogHeader>
              <DialogTitle>
                {dialogMode === 'create' ? `Create ${createLabel}` : `Edit ${editLabel}`}
              </DialogTitle>

              <DialogDescription>
                {variant === 'colors'
                  ? 'Add a color option that can be used when creating product variants.'
                  : 'Add a size option that can be used when creating product variants.'}
              </DialogDescription>
            </DialogHeader>

            <div className='space-y-4'>
              <div>
                <p className='mb-1.5 text-xs font-medium'>{createLabel} Name</p>

                <Input
                  value={form.name}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, name: event.target.value }))
                  }
                  placeholder={variant === 'colors' ? 'Example: Black, Red, Gold' : 'Example: S, M, XL'}
                  className='rounded-xl'
                />
              </div>

              {form.name.trim() && (
                <div className='rounded-2xl border border-border/60 bg-muted/30 p-4'>
                  <p className='mb-3 text-xs font-medium text-muted-foreground'>
                    Preview
                  </p>

                  <div className='flex items-center gap-3'>
                    <AttributeVisual variant={variant} name={form.name} />

                    <div>
                      <p className='text-sm font-bold'>{form.name}</p>
                      <p className='text-xs text-muted-foreground'>
                        This is how it will appear in the dashboard.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className='flex justify-end gap-2 pt-2'>
                <Button
                  variant='outline'
                  className='rounded-xl'
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>

                <Button
                  onClick={submitForm}
                  disabled={isSaving}
                  className='rounded-xl text-white'
                  style={{
                    backgroundColor: dialogMode === 'create' ? PALETTE[4] : PALETTE[5],
                  }}
                >
                  {isSaving && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
                  {dialogMode === 'create' ? `Create ${createLabel}` : 'Save Changes'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          title={`Delete ${editLabel.toLowerCase()}?`}
          desc={
            <div className='space-y-2 text-sm'>
              <p>
                This will permanently delete{' '}
                <span className='font-medium'>
                  {deleteTarget?.name || `this ${editLabel.toLowerCase()}`}
                </span>
                .
              </p>

              <p className='text-xs text-muted-foreground'>
                Confirm unlocks in {deleteCountdown}s.
              </p>
            </div>
          }
          destructive
          disabled={deleteCountdown > 0}
          isLoading={deleteMutation.isPending}
          confirmText={
            deleteCountdown > 0
              ? `Delete (${deleteCountdown}s)`
              : `Delete ${editLabel}`
          }
          handleConfirm={() => {
            if (!deleteTarget || deleteCountdown > 0) return
            deleteMutation.mutate(deleteTarget.id)
          }}
        />
      </Main>
    </>
  )
}