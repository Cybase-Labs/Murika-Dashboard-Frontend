// src/features/market-ecommerce/categories.tsx

import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
    Boxes,
    CheckCircle2,
    CircleDollarSign,
    Eye,
    EyeOff,
    Grid3X3,
    Loader2,
    PackageSearch,
    Pencil,
    PlusCircle,
    SearchIcon,
    ShoppingBag,
    Sparkles,
    Trash2,
} from 'lucide-react'

import {
    createMarketEcommerceCategory,
    deleteMarketEcommerceCategory,
    getMarketEcommerceCategories,
    updateMarketEcommerceCategory,
} from '@/api/market-ecommerce'
import type { MarketEcommerceCategoryDTO } from '@/api/types/market-ecommerce'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'

import { Badge } from '@/components/ui/badge'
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
import { Textarea } from '@/components/ui/textarea'

type CategoryFormState = {
    id?: string
    name: string
    description: string
    isActive: boolean
}

const PALETTE = ['#f71849', '#f98d21', '#fed41e', '#aee50b', '#9867f6', '#582898'] as const
const DELETE_CONFIRM_SECONDS = 5

const CATEGORY_VISUALS = [
    {
        icon: ShoppingBag,
        label: 'Fashion',
        gradient: 'from-pink-500/15 via-orange-500/10 to-yellow-400/10',
        color: PALETTE[0],
    },
    {
        icon: CircleDollarSign,
        label: 'Beauty',
        gradient: 'from-orange-500/15 via-yellow-400/10 to-lime-400/10',
        color: PALETTE[1],
    },
    {
        icon: Boxes,
        label: 'Home',
        gradient: 'from-lime-400/15 via-purple-500/10 to-pink-500/10',
        color: PALETTE[3],
    },
    {
        icon: Grid3X3,
        label: 'General',
        gradient: 'from-purple-500/15 via-fuchsia-500/10 to-orange-500/10',
        color: PALETTE[4],
    },
]

const getCategoryVisual = (name: string) => {
    const normalized = name.toLowerCase()

    if (normalized.includes('fashion') || normalized.includes('cloth')) return CATEGORY_VISUALS[0]
    if (normalized.includes('beauty') || normalized.includes('cosmetic')) return CATEGORY_VISUALS[1]
    if (normalized.includes('home') || normalized.includes('decor')) return CATEGORY_VISUALS[2]

    return CATEGORY_VISUALS[3]
}

const getErrorMessage = (error: unknown, fallback: string) => {
    return (
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        fallback
    )
}

export function MarketEcommerceCategoriesPage() {
    const queryClient = useQueryClient()

    const [dialogOpen, setDialogOpen] = useState(false)
    const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create')
    const [form, setForm] = useState<CategoryFormState>({
        name: '',
        description: '',
        isActive: true,
    })

    const [deleteTarget, setDeleteTarget] = useState<MarketEcommerceCategoryDTO | null>(null)
    const [deleteCountdown, setDeleteCountdown] = useState(0)
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')

    const categoriesQuery = useQuery({
        queryKey: ['market-ecommerce-categories'],
        queryFn: getMarketEcommerceCategories,
    })

    const categories = useMemo(() => {
        return categoriesQuery.data ?? []
    }, [categoriesQuery.data])

    const filteredCategories = useMemo(() => {
        const q = searchTerm.trim().toLowerCase()

        return categories
            .filter((category: MarketEcommerceCategoryDTO) => {
                if (statusFilter === 'active') return category.isActive
                if (statusFilter === 'inactive') return !category.isActive
                return true
            })
            .filter((category: MarketEcommerceCategoryDTO) => {
                if (!q) return true
                return (
                    category.name.toLowerCase().includes(q) ||
                    category.description.toLowerCase().includes(q)
                )
            })
            .sort((a: MarketEcommerceCategoryDTO, b: MarketEcommerceCategoryDTO) => a.name.localeCompare(b.name))
    }, [categories, searchTerm, statusFilter])

    const activeCount = categories.filter((category: MarketEcommerceCategoryDTO) => category.isActive).length
    const inactiveCount = categories.length - activeCount

    const invalidateCategories = () => {
        queryClient.invalidateQueries({ queryKey: ['market-ecommerce-categories'] })
        queryClient.invalidateQueries({
            predicate: (query) =>
                query.queryKey.some((part) =>
                    String(part).toLowerCase().includes('market-ecommerce')
                ),
        })
    }

    const resetForm = () => {
        setDialogMode('create')
        setForm({
            name: '',
            description: '',
            isActive: true,
        })
    }

    const createMutation = useMutation({
        mutationFn: createMarketEcommerceCategory,
        onSuccess: () => {
            toast.success('Category created successfully')
            setDialogOpen(false)
            resetForm()
            invalidateCategories()
        },
        onError: (error) => {
            toast.error(getErrorMessage(error, 'Failed to create category'))
        },
    })

    const updateMutation = useMutation({
        mutationFn: ({ id, payload }: { id: string; payload: CategoryFormState }) =>
            updateMarketEcommerceCategory(id, {
                name: payload.name.trim(),
                description: payload.description.trim(),
                isActive: payload.isActive,
            }),
        onSuccess: () => {
            toast.success('Category updated successfully')
            setDialogOpen(false)
            resetForm()
            invalidateCategories()
        },
        onError: (error) => {
            toast.error(getErrorMessage(error, 'Failed to update category'))
        },
    })

    const deleteMutation = useMutation({
        mutationFn: deleteMarketEcommerceCategory,
        onSuccess: () => {
            toast.success('Category deleted successfully')
            setDeleteTarget(null)
            invalidateCategories()
        },
        onError: (error) => {
            toast.error(getErrorMessage(error, 'Failed to delete category'))
        },
    })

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
        setForm({
            name: '',
            description: '',
            isActive: true,
        })
        setDialogOpen(true)
    }

    const openEditDialog = (category: MarketEcommerceCategoryDTO) => {
        setDialogMode('edit')
        setForm({
            id: category.id,
            name: category.name || '',
            description: category.description || '',
            isActive: category.isActive ?? true,
        })
        setDialogOpen(true)
    }

    const submitForm = () => {
        if (!form.name.trim()) {
            toast.error('Category name is required')
            return
        }

        if (!form.description.trim()) {
            toast.error('Category description is required')
            return
        }

        if (dialogMode === 'create') {
            createMutation.mutate({
                name: form.name.trim(),
                description: form.description.trim(),
                isActive: form.isActive,
            })
            return
        }

        if (!form.id) return

        updateMutation.mutate({
            id: form.id,
            payload: form,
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
                                    Product Categories
                                </h1>

                                <p className='mt-2 max-w-xl text-sm text-muted-foreground'>
                                    Create, organize, activate, and manage ecommerce categories used across your marketplace products.
                                </p>
                            </div>

                            <Button
                                onClick={openCreateDialog}
                                className='h-10 rounded-xl px-4 text-white shadow-sm'
                                style={{ backgroundColor: PALETTE[4] }}
                            >
                                <PlusCircle size={16} className='mr-2' />
                                Add Category
                            </Button>
                        </div>

                        <div className='relative mt-5 grid gap-3 sm:grid-cols-3'>
                            <Card className='border-border/60 bg-background/80 shadow-none backdrop-blur'>
                                <CardContent className='flex items-center justify-between p-4'>
                                    <div>
                                        <p className='text-xs text-muted-foreground'>Total Categories</p>
                                        <p className='mt-1 text-2xl font-bold'>{categories.length}</p>
                                    </div>
                                    <div
                                        className='flex h-10 w-10 items-center justify-center rounded-2xl text-white'
                                        style={{ backgroundColor: PALETTE[4] }}
                                    >
                                        <Grid3X3 size={18} />
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className='border-border/60 bg-background/80 shadow-none backdrop-blur'>
                                <CardContent className='flex items-center justify-between p-4'>
                                    <div>
                                        <p className='text-xs text-muted-foreground'>Active</p>
                                        <p className='mt-1 text-2xl font-bold'>{activeCount}</p>
                                    </div>
                                    <div
                                        className='flex h-10 w-10 items-center justify-center rounded-2xl text-white'
                                        style={{ backgroundColor: PALETTE[3] }}
                                    >
                                        <Eye size={18} />
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className='border-border/60 bg-background/80 shadow-none backdrop-blur'>
                                <CardContent className='flex items-center justify-between p-4'>
                                    <div>
                                        <p className='text-xs text-muted-foreground'>Inactive</p>
                                        <p className='mt-1 text-2xl font-bold'>{inactiveCount}</p>
                                    </div>
                                    <div
                                        className='flex h-10 w-10 items-center justify-center rounded-2xl text-white'
                                        style={{ backgroundColor: PALETTE[0] }}
                                    >
                                        <EyeOff size={18} />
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
                                <CardTitle className='text-base'>Category Library</CardTitle>
                                <p className='mt-1 text-xs text-muted-foreground'>
                                    Search and manage how product categories appear on the marketplace.
                                </p>
                            </div>

                            <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
                                <div className='relative'>
                                    <SearchIcon className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                                    <Input
                                        value={searchTerm}
                                        onChange={(event) => setSearchTerm(event.target.value)}
                                        placeholder='Search categories...'
                                        className='h-9 w-full rounded-xl pl-9 sm:w-64'
                                    />
                                </div>

                                <div className='flex rounded-xl border border-border/60 bg-muted/30 p-1'>
                                    {(['all', 'active', 'inactive'] as const).map((status) => (
                                        <button
                                            key={status}
                                            type='button'
                                            onClick={() => setStatusFilter(status)}
                                            className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${statusFilter === status
                                                    ? 'bg-background text-foreground shadow-sm'
                                                    : 'text-muted-foreground hover:text-foreground'
                                                }`}
                                        >
                                            {status}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className='p-4'>
                        {categoriesQuery.isLoading ? (
                            <div className='flex items-center gap-2 rounded-2xl border border-dashed p-8 text-sm text-muted-foreground'>
                                <Loader2 className='h-4 w-4 animate-spin' />
                                Loading ecommerce categories...
                            </div>
                        ) : filteredCategories.length === 0 ? (
                            <div className='flex flex-col items-center justify-center rounded-2xl border border-dashed p-10 text-center'>
                                <div className='mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted'>
                                    <PackageSearch className='h-5 w-5 text-muted-foreground' />
                                </div>
                                <p className='text-sm font-medium'>No categories found</p>
                                <p className='mt-1 max-w-sm text-xs text-muted-foreground'>
                                    Try changing your search/filter, or create a new ecommerce category.
                                </p>
                                <Button
                                    onClick={openCreateDialog}
                                    className='mt-4 rounded-xl text-white'
                                    style={{ backgroundColor: PALETTE[4] }}
                                >
                                    <PlusCircle size={14} className='mr-2' />
                                    Add Category
                                </Button>
                            </div>
                        ) : (
                            <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
                                {filteredCategories.map((category: MarketEcommerceCategoryDTO) => {
                                    const visual = getCategoryVisual(category.name)
                                    const Icon = visual.icon

                                    return (
                                        <article
                                            key={category.id}
                                            className='group overflow-hidden rounded-3xl border border-border/60 bg-background shadow-sm transition hover:-translate-y-0.5 hover:shadow-md'
                                        >
                                            <div className={`bg-gradient-to-br ${visual.gradient} p-4`}>
                                                <div className='flex items-start justify-between gap-3'>
                                                    <div
                                                        className='flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm'
                                                        style={{ backgroundColor: visual.color }}
                                                    >
                                                        <Icon size={20} />
                                                    </div>

                                                    <Badge
                                                        variant='outline'
                                                        className='border-transparent px-2 py-0.5 text-[10px] text-white'
                                                        style={{
                                                            backgroundColor: category.isActive ? PALETTE[3] : PALETTE[0],
                                                        }}
                                                    >
                                                        {category.isActive ? 'Active' : 'Inactive'}
                                                    </Badge>
                                                </div>

                                                <div className='mt-5'>
                                                    <p className='text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground'>
                                                        {visual.label} Category
                                                    </p>
                                                    <h3 className='mt-1 line-clamp-1 text-base font-bold'>
                                                        {category.name}
                                                    </h3>
                                                    <p className='mt-2 line-clamp-3 min-h-[3.75rem] text-sm text-muted-foreground'>
                                                        {category.description || 'No description provided.'}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className='flex items-center justify-between gap-2 border-t border-border/60 p-3'>
                                                <div className='flex items-center gap-1 text-xs text-muted-foreground'>
                                                    <CheckCircle2 className='h-3.5 w-3.5' />
                                                    Ready for products
                                                </div>

                                                <div className='flex items-center gap-1'>
                                                    <Button
                                                        size='sm'
                                                        variant='ghost'
                                                        className='h-8 rounded-xl px-2 text-xs'
                                                        style={{ color: PALETTE[4] }}
                                                        onClick={() => openEditDialog(category)}
                                                    >
                                                        <Pencil size={12} className='mr-1' />
                                                        Edit
                                                    </Button>

                                                    <Button
                                                        size='sm'
                                                        variant='ghost'
                                                        className='h-8 rounded-xl px-2 text-xs'
                                                        style={{ color: PALETTE[0] }}
                                                        onClick={() => setDeleteTarget(category)}
                                                    >
                                                        <Trash2 size={12} className='mr-1' />
                                                        Delete
                                                    </Button>
                                                </div>
                                            </div>
                                        </article>
                                    )
                                })}
                            </div>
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
                    <DialogContent className='max-h-[96vh] overflow-y-auto sm:max-w-[540px]'>
                        <DialogHeader>
                            <DialogTitle>
                                {dialogMode === 'create' ? 'Create Product Category' : 'Edit Product Category'}
                            </DialogTitle>
                            <DialogDescription>
                                Categories help customers browse products faster and keep your marketplace organized.
                            </DialogDescription>
                        </DialogHeader>

                        <div className='space-y-4'>
                            <div>
                                <p className='mb-1.5 text-xs font-medium'>Category Name</p>
                                <Input
                                    value={form.name}
                                    onChange={(event) =>
                                        setForm((prev) => ({ ...prev, name: event.target.value }))
                                    }
                                    placeholder='Example: Fashion, Electronics, Art Prints'
                                    className='rounded-xl'
                                />
                            </div>

                            <div>
                                <p className='mb-1.5 text-xs font-medium'>Description</p>
                                <Textarea
                                    value={form.description}
                                    onChange={(event) =>
                                        setForm((prev) => ({ ...prev, description: event.target.value }))
                                    }
                                    placeholder='Describe what products belong in this category...'
                                    className='min-h-28 rounded-xl'
                                />
                            </div>

                            <div className='space-y-2'>
                                <p className='text-xs font-medium'>Category Status</p>

                                <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                                    <button
                                        type='button'
                                        onClick={() => setForm((prev) => ({ ...prev, isActive: true }))}
                                        className={`rounded-2xl border p-4 text-left transition ${form.isActive
                                                ? 'border-transparent text-white shadow-sm'
                                                : 'border-border/60 bg-background text-foreground hover:bg-muted/30'
                                            }`}
                                        style={form.isActive ? { backgroundColor: PALETTE[3] } : undefined}
                                    >
                                        <div className='flex items-center gap-2 text-sm font-semibold'>
                                            <Eye size={15} />
                                            Active
                                        </div>
                                        <p
                                            className={`mt-1 text-xs ${form.isActive ? 'text-white/90' : 'text-muted-foreground'
                                                }`}
                                        >
                                            Visible and available for marketplace products.
                                        </p>
                                    </button>

                                    <button
                                        type='button'
                                        onClick={() => setForm((prev) => ({ ...prev, isActive: false }))}
                                        className={`rounded-2xl border p-4 text-left transition ${!form.isActive
                                                ? 'border-transparent text-white shadow-sm'
                                                : 'border-border/60 bg-background text-foreground hover:bg-muted/30'
                                            }`}
                                        style={!form.isActive ? { backgroundColor: PALETTE[0] } : undefined}
                                    >
                                        <div className='flex items-center gap-2 text-sm font-semibold'>
                                            <EyeOff size={15} />
                                            Inactive
                                        </div>
                                        <p
                                            className={`mt-1 text-xs ${!form.isActive ? 'text-white/90' : 'text-muted-foreground'
                                                }`}
                                        >
                                            Hidden from active marketplace category lists.
                                        </p>
                                    </button>
                                </div>
                            </div>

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
                                    {dialogMode === 'create' ? 'Create Category' : 'Save Changes'}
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
                    title='Delete product category?'
                    desc={
                        <div className='space-y-2 text-sm'>
                            <p>
                                This will permanently delete{' '}
                                <span className='font-medium'>
                                    {deleteTarget?.name || 'this category'}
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
                    confirmText={deleteCountdown > 0 ? `Delete (${deleteCountdown}s)` : 'Delete Category'}
                    handleConfirm={() => {
                        if (!deleteTarget || deleteCountdown > 0) return
                        deleteMutation.mutate(deleteTarget.id)
                    }}
                />
            </Main>
        </>
    )
}