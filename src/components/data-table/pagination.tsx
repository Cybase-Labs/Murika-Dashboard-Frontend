import { type Table } from '@tanstack/react-table'
import { cn } from '@/lib/utils'
import { DataPagination } from '@/components/pagination/pagination'

type DataTablePaginationProps<TData> = {
  table: Table<TData>
  className?: string
}

export function DataTablePagination<TData>({
  table,
  className,
}: DataTablePaginationProps<TData>) {
  return (
    <DataPagination
      className={cn('px-2', className)}
      pagination={{
        currentPage: table.getState().pagination.pageIndex + 1,
        totalPages: Math.max(table.getPageCount(), 1),
        hasPreviousPage: table.getCanPreviousPage(),
        hasNextPage: table.getCanNextPage(),
        setPageIndex: table.setPageIndex,
        previousPage: table.previousPage,
        nextPage: table.nextPage,
      }}
    />
  )
}
