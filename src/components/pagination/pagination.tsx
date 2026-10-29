import { cn, getPageNumbers } from '@/lib/utils'
import { Button } from '@/components/ui/button'

type DataPaginationProps = {
  pagination: {
    currentPage: number,
    totalPages: number,
    hasPreviousPage: boolean,
    hasNextPage: boolean,
    setPageIndex: (index: number) => void,
    previousPage: () => void,
    nextPage: () => void,
    isLoading?: boolean,
  },
  className?: string
}

export function DataPagination({
  pagination,
  className,
}: DataPaginationProps) {
  const {
    currentPage,
    totalPages,
    hasPreviousPage,
    hasNextPage,
    setPageIndex,
    previousPage,
    nextPage,
    isLoading = false,
   } = pagination
  const pageNumbers = getPageNumbers(currentPage, totalPages)

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-2',
        className
      )}
    >
      <p className='text-sm text-muted-foreground'>
        Page {currentPage} of {totalPages}
      </p>
      <div className='flex items-center gap-2'>
        <Button
          variant='outline'
          disabled={!hasPreviousPage || isLoading}
          onClick={previousPage}
        >
          Previous
        </Button>
        {pageNumbers.map((pageNumber, index) =>
          pageNumber === '...' ? (
            <span key={`ellipsis-${index}`} className='px-1 text-sm text-muted-foreground'>
              ...
            </span>
          ) : (
            <Button
              key={`page-${pageNumber}`}
              variant={currentPage === pageNumber ? 'default' : 'outline'}
              className='h-9 w-9 p-0'
              disabled={isLoading}
              onClick={() => setPageIndex((pageNumber as number) - 1)}
            >
              {pageNumber}
            </Button>
          )
        )}
        <Button
          variant='outline'
          disabled={!hasNextPage || isLoading}
          onClick={nextPage}
        >
          Next
        </Button>
      </div>
    </div>
  )
}
