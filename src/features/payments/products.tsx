import { useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
    ChevronLeft,
    ChevronRight,
    Loader2,
    Package,
    PackageCheck,
    SearchIcon,
    ShoppingBag,
    Sparkles,
    WalletCards,
} from 'lucide-react'

import {
    getPaymentProducts,
    type EcommerceProductDTO,
} from '@/api/payment-references'
import { ReferencePaymentsDialog } from './components/reference-payments-dialog'

import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'

const PAGE_LIMIT = 6

const ACTION_BUTTON_CLASS =
    'h-11 rounded-xl bg-[#f71849] px-5 font-semibold text-white shadow-[0_10px_24px_rgba(247,24,73,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#df153f] hover:shadow-[0_16px_34px_rgba(247,24,73,0.30)]'

const PAGINATION_BUTTON_CLASS =
    'h-9 rounded-xl border-border/80 bg-background px-3 text-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#f71849]/35 hover:bg-[#f71849]/[0.04] hover:text-[#f71849]'

function formatMoney(amount?: string | number, currency = 'RWF') {
    return `${currency} ${Number(amount || 0).toLocaleString()}`
}

function getProductCover(product: EcommerceProductDTO) {
    return product.gallery?.[0]?.imageUrl || product.variants?.[0]?.imageUrl || ''
}

function MetricCard({
    icon,
    label,
    value,
    helper,
}: {
    icon: ReactNode
    label: string
    value: string | number
    helper: string
}) {
    return (
        <div className='rounded-2xl border border-border/70 bg-background/80 p-4 shadow-sm backdrop-blur'>
            <div className='flex items-center gap-3'>
                <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-[#582898]/12 text-[#582898]'>
                    {icon}
                </div>

                <div>
                    <p className='text-xs font-medium text-muted-foreground'>{label}</p>
                    <p className='text-2xl font-bold tracking-tight'>{value}</p>
                </div>
            </div>

            <p className='mt-3 text-xs text-muted-foreground'>{helper}</p>
        </div>
    )
}

function ProductPaymentCard({
    product,
    onViewPayments,
}: {
    product: EcommerceProductDTO
    onViewPayments: () => void
}) {
    const cover = getProductCover(product)
    const variantsCount = product.variants?.length || 0

    return (
        <article className='group relative overflow-hidden rounded-2xl border border-border/70 bg-background p-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#f71849]/35 hover:bg-[#f71849]/[0.025] hover:shadow-[0_18px_45px_rgba(15,23,42,0.12)]'>
            <span className='pointer-events-none absolute inset-y-4 left-0 w-1 rounded-r-full bg-[#582898] opacity-0 transition-opacity duration-300 group-hover:opacity-100' />

            <div className='flex flex-col gap-4 md:flex-row md:items-center'>
                <div className='relative h-32 w-full shrink-0 overflow-hidden rounded-xl bg-muted md:h-28 md:w-40'>
                    {cover ? (
                        <img
                            src={cover}
                            alt={product.title}
                            className='h-full w-full object-cover transition-transform duration-500 group-hover:scale-105'
                        />
                    ) : (
                        <div className='flex h-full w-full items-center justify-center text-muted-foreground'>
                            <Package className='h-10 w-10' />
                        </div>
                    )}

                    <div className='absolute inset-0 bg-gradient-to-tr from-black/25 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100' />
                </div>

                <div className='flex min-w-0 flex-1 items-start gap-3'>

                    <div className='min-w-0 flex-1'>
                        <div className='flex flex-wrap gap-2'>
                            <Badge
                                variant='outline'
                                className={
                                    product.isActive
                                        ? 'rounded-full border-emerald-100 bg-emerald-50 px-3 py-1 text-emerald-700'
                                        : 'rounded-full border-red-100 bg-red-50 px-3 py-1 text-red-700'
                                }
                            >
                                {product.isActive ? 'Active' : 'Inactive'}
                            </Badge>

                            <Badge
                                variant='secondary'
                                className='rounded-full bg-slate-100 px-3 py-1 text-slate-700 dark:bg-slate-900 dark:text-slate-200'
                            >
                                {variantsCount} variants
                            </Badge>

                            <Badge
                                variant='secondary'
                                className='rounded-full bg-[#f71849]/10 px-3 py-1 text-[#f71849]'
                            >
                                {formatMoney(product.price)}
                            </Badge>
                        </div>

                        <h3 className='mt-3 line-clamp-1 text-lg font-bold tracking-tight'>
                            {product.title}
                        </h3>

                        <p className='mt-1 line-clamp-2 max-w-4xl text-sm leading-6 text-muted-foreground'>
                            {product.description || product.material || 'No description added yet.'}
                        </p>

                        <div className='mt-3 flex flex-wrap gap-2'>
                            {(product.tags || []).slice(0, 3).map((tag) => (
                                <span
                                    key={tag}
                                    className='rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground transition-colors duration-300 group-hover:bg-[#582898]/10 group-hover:text-[#582898]'
                                >
                                    {tag}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>

                <div className='flex shrink-0 justify-end md:pl-4'>
                    <Button className={ACTION_BUTTON_CLASS} onClick={onViewPayments}>
                        <WalletCards className='mr-2 h-4 w-4' />
                        View payments
                    </Button>
                </div>
            </div>
        </article>
    )
}

export function ProductPaymentsPage() {
    const [page, setPage] = useState(1)
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedProduct, setSelectedProduct] = useState<EcommerceProductDTO | null>(null)

    const productsQuery = useQuery({
        queryKey: ['payment-products', page, PAGE_LIMIT, searchTerm],
        queryFn: () =>
            getPaymentProducts({
                page,
                limit: PAGE_LIMIT,
                search: searchTerm || undefined,
            }),
    })

    const products = productsQuery.data?.data ?? []
    const total = productsQuery.data?.total ?? 0
    const totalPages = productsQuery.data?.totalPages ?? 1
    const activeProducts = products.filter((product) => product.isActive).length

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

            <Main className='flex flex-1 flex-col gap-5 bg-muted/20'>
                {/* <section className='relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-[#582898]/[0.07] via-background to-[#f71849]/[0.06] p-5 shadow-sm sm:p-6'>
                    <div className='pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#582898]/15 blur-3xl' />
                    <div className='pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-[#f71849]/10 blur-3xl' />

                    <div className='relative grid gap-5 lg:grid-cols-[1fr_360px] lg:items-center'>
                        <div>

                            <h1 className='max-w-3xl text-2xl font-bold tracking-tight sm:text-3xl'>
                                Product Payments
                            </h1>

                            <p className='mt-3 max-w-2xl text-sm leading-6 text-muted-foreground'>
                                Select a product and view payments where the product ID is used as the payment reference ID.
                            </p>
                        </div>

                        <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-1'>
                            <MetricCard
                                icon={<ShoppingBag className='h-5 w-5' />}
                                label='Products'
                                value={total}
                                helper='Matching the current filter'
                            />

                            <MetricCard
                                icon={<PackageCheck className='h-5 w-5' />}
                                label='Active on page'
                                value={activeProducts}
                                helper='Products currently visible'
                            />
                        </div>
                    </div>
                </section> */}

                <Card className='overflow-hidden rounded-3xl border-border/70 bg-background shadow-sm'>
                    <CardHeader className='border-b bg-background/80 p-4 sm:p-5'>
                        <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
                            <div>
                                <CardTitle className='text-lg'>Products</CardTitle>
                                <CardDescription>
                                    Use the action button on each row to open filtered product payments.
                                </CardDescription>
                            </div>

                            <div className='relative'>
                                <SearchIcon className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                                <Input
                                    value={searchTerm}
                                    onChange={(event) => {
                                        setPage(1)
                                        setSearchTerm(event.target.value)
                                    }}
                                    placeholder='Search products...'
                                    className='h-10 w-full rounded-2xl border-border/80 bg-muted/30 pl-9 transition-all focus-visible:ring-[#582898]/30 sm:w-80'
                                />
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className='p-4 sm:p-5'>
                        {productsQuery.isLoading ? (
                            <div className='flex items-center gap-2 rounded-2xl border border-dashed bg-muted/20 p-8 text-sm text-muted-foreground'>
                                <Loader2 className='h-4 w-4 animate-spin' />
                                Loading products...
                            </div>
                        ) : products.length === 0 ? (
                            <div className='rounded-2xl border border-dashed bg-muted/20 p-10 text-center text-sm text-muted-foreground'>
                                No products found.
                            </div>
                        ) : (
                            <>
                                <div
                                    className={
                                        productsQuery.isFetching
                                            ? 'space-y-3 opacity-70 transition-opacity'
                                            : 'space-y-3'
                                    }
                                >
                                    {products.map((product) => (
                                        <ProductPaymentCard
                                            key={product.id}
                                            product={product}
                                            onViewPayments={() => setSelectedProduct(product)}
                                        />
                                    ))}
                                </div>

                                <div className='mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between'>
                                    <p className='text-xs font-medium text-muted-foreground'>
                                        Page {page} of {totalPages}. Total {total} records.
                                    </p>

                                    <div className='flex gap-2'>
                                        <Button
                                            size='sm'
                                            variant='outline'
                                            className={PAGINATION_BUTTON_CLASS}
                                            disabled={!productsQuery.data?.hasPrevPage}
                                            onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                                        >
                                            <ChevronLeft className='mr-1 h-4 w-4' />
                                            Previous
                                        </Button>

                                        <Button
                                            size='sm'
                                            variant='outline'
                                            className={PAGINATION_BUTTON_CLASS}
                                            disabled={!productsQuery.data?.hasNextPage}
                                            onClick={() => setPage((prev) => prev + 1)}
                                        >
                                            Next
                                            <ChevronRight className='ml-1 h-4 w-4' />
                                        </Button>
                                    </div>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </Main>

            <ReferencePaymentsDialog
                open={Boolean(selectedProduct)}
                onOpenChange={(open) => {
                    if (!open) setSelectedProduct(null)
                }}
                referenceType='PRODUCT'
                referenceId={selectedProduct?.id}
                title={selectedProduct?.title}
            />
        </>
    )
}