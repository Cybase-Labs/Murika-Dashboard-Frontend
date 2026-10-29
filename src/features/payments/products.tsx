import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  MoreHorizontal,
  Package,
  SearchIcon,
  WalletCards,
} from 'lucide-react'
import {
  getPaymentProducts,
  type EcommerceProductDTO,
} from '@/api/payment-references'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ExpandableDescription } from './expandable-description'
import { openReferencePayments } from './open-reference-payments'

const PAGE_LIMIT = 6

const PAGINATION_BUTTON_CLASS =
  'h-9 rounded-xl border-border/80 bg-background px-3 text-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#f71849]/35 hover:bg-[#f71849]/[0.04] hover:text-[#f71849]'

function formatMoney(amount?: string | number, currency = 'RWF') {
  return `${currency} ${Number(amount || 0).toLocaleString()}`
}

function getProductCover(product: EcommerceProductDTO) {
  return product.gallery?.[0]?.imageUrl || product.variants?.[0]?.imageUrl || ''
}

function ProductPaymentRow({ product }: { product: EcommerceProductDTO }) {
  const cover = getProductCover(product)
  const variantsCount = product.variants?.length || 0

  return (
    <TableRow className='group hover:bg-[#f71849]/[0.025]'>
      <TableCell className='w-[44%] min-w-[320px] py-3'>
        <div className='flex items-center gap-3'>
          <div className='h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-muted'>
            {cover ? (
              <img
                src={cover}
                alt={product.title}
                className='h-full w-full object-cover transition-transform duration-300 group-hover:scale-105'
              />
            ) : (
              <div className='flex h-full w-full items-center justify-center text-muted-foreground'>
                <Package className='h-6 w-6' />
              </div>
            )}
          </div>
          <div className='min-w-0'>
            <div className='truncate font-semibold'>{product.title}</div>
            <ExpandableDescription
              text={product.description || product.material}
            />
          </div>
        </div>
      </TableCell>
      <TableCell>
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
      </TableCell>
      <TableCell>{formatMoney(product.price)}</TableCell>
      <TableCell>{variantsCount}</TableCell>
      <TableCell>{product.quantity ?? 0}</TableCell>
      <TableCell className='text-end'>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant='ghost' size='icon' className='h-8 w-8 rounded-lg'>
              <MoreHorizontal className='h-4 w-4' />
              <span className='sr-only'>Open product actions</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end'>
            <DropdownMenuItem
              onClick={() => openReferencePayments('PRODUCT', product.id)}
            >
              <WalletCards className='mr-2 h-4 w-4' />
              View payments
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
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
                  Use the action button on each row to open filtered product
                  payments.
                </CardDescription>
              </div>

              <div className='relative'>
                <SearchIcon className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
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
                      ? 'rounded-xl border border-border/70 opacity-70 transition-opacity'
                      : 'rounded-xl border border-border/70'
                  }
                >
                  <Table>
                    <TableHeader>
                      <TableRow className='bg-muted/30 hover:bg-muted/30'>
                        <TableHead className='w-[44%]'>Product</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Price</TableHead>
                        <TableHead>Variants</TableHead>
                        <TableHead>Stock</TableHead>
                        <TableHead className='text-end'>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {products.map((product) => (
                        <ProductPaymentRow key={product.id} product={product} />
                      ))}
                    </TableBody>
                  </Table>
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
    </>
  )
}
