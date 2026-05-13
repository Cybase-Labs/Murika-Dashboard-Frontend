// src/features/payments/products.tsx

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
    ChevronLeft,
    ChevronRight,
    Loader2,
    Package,
    SearchIcon,
    Sparkles,
    WalletCards,
} from 'lucide-react'

import {
    getPaymentProducts,
    type EcommerceProductDTO,
} from '@/api/payment-references'
import { openReferencePayments } from './open-reference-payments'

import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

const PAGE_LIMIT = 12

const PALETTE = {
    primary: '#f71849',
    orange: '#f98d21',
    lime: '#aee50b',
    purple: '#9867f6',
    deepPurple: '#582898',
}

function formatMoney(amount?: string | number, currency = 'RWF') {
    return `${currency} ${Number(amount || 0).toLocaleString()}`
}

function getProductCover(product: EcommerceProductDTO) {
    return product.gallery?.[0]?.imageUrl || product.variants?.[0]?.imageUrl || ''
}

function ProductPaymentCard({ product }: { product: EcommerceProductDTO }) {
    const cover = getProductCover(product)
    const variantsCount = product.variants?.length || 0

    return (
        <article className='overflow-hidden rounded-3xl border border-border/60 bg-background shadow-sm transition hover:-translate-y-0.5 hover:shadow-md'>
            <div className='aspect-[16/10] overflow-hidden bg-muted'>
                {cover ? (
                    <img
                        src={cover}
                        alt={product.title}
                        className='h-full w-full object-cover transition duration-500 hover:scale-105'
                    />
                ) : (
                    <div className='flex h-full w-full items-center justify-center text-muted-foreground'>
                        <Package className='h-10 w-10' />
                    </div>
                )}
            </div>

            <div className='space-y-4 p-4'>
                <div>
                    <div className='flex flex-wrap gap-2'>
                        <Badge
                            variant='outline'
                            className={
                                product.isActive
                                    ? 'border-green-100 bg-green-50 text-green-700'
                                    : 'border-red-100 bg-red-50 text-red-700'
                            }
                        >
                            {product.isActive ? 'Active' : 'Inactive'}
                        </Badge>

                        <Badge variant='secondary'>{variantsCount} variants</Badge>
                    </div>

                    <h3 className='mt-3 line-clamp-1 text-base font-bold'>{product.title}</h3>

                    <p className='mt-1 line-clamp-2 text-sm text-muted-foreground'>
                        {product.description || product.material || 'No description provided.'}
                    </p>
                </div>

                <div className='flex flex-wrap gap-2'>
                    {(product.tags || []).slice(0, 3).map((tag) => (
                        <span
                            key={tag}
                            className='rounded-full bg-muted px-2.5 py-1 text-[10px] font-bold uppercase text-muted-foreground'
                        >
                            {tag}
                        </span>
                    ))}
                </div>

                <div className='flex items-end justify-between gap-3 border-t pt-4'>
                    <div>
                        <p className='text-xs text-muted-foreground'>Price</p>
                        <p className='text-lg font-bold text-primary'>
                            {formatMoney(product.price)}
                        </p>
                    </div>

                    <Button
                        className='rounded-xl text-white'
                        style={{ backgroundColor: PALETTE.primary }}
                        onClick={() => openReferencePayments('PRODUCT', product.id)}
                    >
                        <WalletCards className='mr-2 h-4 w-4' />
                        Check payments
                    </Button>
                </div>
            </div>
        </article>
    )
}

export function ProductPaymentsPage() {
    const [page, setPage] = useState(1)
    const [searchTerm, setSearchTerm] = useState('')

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
                        <div className='absolute inset-0 bg-gradient-to-br from-rose-500/10 via-orange-500/5 to-purple-500/10' />

                        <div className='relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
                            <div>
                                <h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>
                                    Product Payments
                                </h1>

                                <p className='mt-2 max-w-2xl text-sm text-muted-foreground'>
                                    Select a product to check all payments where the product ID is used as the payment reference ID.
                                </p>
                            </div>

                            <Card className='border-border/60 bg-background/80 shadow-none'>
                                <CardContent className='flex items-center gap-4 p-4'>
                                    <div
                                        className='flex h-11 w-11 items-center justify-center rounded-2xl text-white'
                                        style={{ backgroundColor: PALETTE.deepPurple }}
                                    >
                                        <Package className='h-5 w-5' />
                                    </div>

                                    <div>
                                        <p className='text-xs text-muted-foreground'>Products</p>
                                        <p className='text-2xl font-bold'>{total}</p>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </section>

                <Card className='border-border/60 bg-background shadow-sm'>
                    <CardHeader className='border-b'>
                        <div className='flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between'>
                            <div>
                                <CardTitle>Products</CardTitle>
                                <CardDescription>
                                    Click “Check payments” to open filtered product payments.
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
                                    className='h-9 w-full rounded-xl pl-9 sm:w-72'
                                />
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className='p-4'>
                        {productsQuery.isLoading ? (
                            <div className='flex items-center gap-2 rounded-2xl border border-dashed p-8 text-sm text-muted-foreground'>
                                <Loader2 className='h-4 w-4 animate-spin' />
                                Loading products...
                            </div>
                        ) : products.length === 0 ? (
                            <div className='rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground'>
                                No products found.
                            </div>
                        ) : (
                            <>
                                <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
                                    {products.map((product) => (
                                        <ProductPaymentCard key={product.id} product={product} />
                                    ))}
                                </div>

                                <div className='mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between'>
                                    <p className='text-xs text-muted-foreground'>
                                        Page {page} of {totalPages}. Total {total} records.
                                    </p>

                                    <div className='flex gap-2'>
                                        <Button
                                            size='sm'
                                            variant='outline'
                                            className='rounded-xl'
                                            disabled={!productsQuery.data?.hasPrevPage}
                                            onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                                        >
                                            <ChevronLeft className='mr-1 h-4 w-4' />
                                            Previous
                                        </Button>

                                        <Button
                                            size='sm'
                                            variant='outline'
                                            className='rounded-xl'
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
        </>
    )
}