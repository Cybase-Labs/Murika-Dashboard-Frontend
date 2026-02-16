import { getPaginatedResourceCategories } from "@/api/resources"
import { ResourceCategoryDTO } from "@/api/types/resources"
import { PaginatedResBodyDTO } from "@/api/types/response"
import { type NavigateFn, useTableUrlState } from '@/hooks/use-table-url-state'
import { useQuery } from "@tanstack/react-query"
import {
    PaginationState,
    type SortingState,
    type VisibilityState,
    getCoreRowModel,
    getFacetedRowModel,
    getFacetedUniqueValues,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from '@tanstack/react-table'
import { useEffect, useState } from "react"
import { resourceCategoriesColumns as columns } from "./resource-categories-columns"
import { cn } from "@/lib/utils"
import { EStatus } from "@/api/types/common"
import { DataTableToolbar, DataTablePagination } from "@/components/data-table"
import { filesBaseURL } from "@/api/client"

type CategoriesProps = {
    search: Record<string, unknown>
    navigate: NavigateFn
}

export function ResourceCategories({ search, navigate }: CategoriesProps) {
    // Local UI-only states
    const [rowSelection, setRowSelection] = useState({})
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
    const [sorting, setSorting] = useState<SortingState>([])
    const [pagination, onPaginationChange] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })

    // Synced with URL states (keys/defaults mirror users route search schema)
    const {
        columnFilters,
        onColumnFiltersChange,
        ensurePageInRange,
    } = useTableUrlState({
        search,
        navigate,
        globalFilter: { enabled: false },
        columnFilters: [
            // username per-column text filter
            { columnId: 'status', searchKey: 'status', type: 'array' },
        ],
    })

    const [prevData, setPrevData] = useState<PaginatedResBodyDTO<ResourceCategoryDTO> | undefined>(undefined)
    const dataQuery = useQuery<PaginatedResBodyDTO<ResourceCategoryDTO>>({
        queryKey: ['data', pagination, 'resource-categories'],
        queryFn: () => getPaginatedResourceCategories(pagination.pageIndex + 1, pagination.pageSize).then(resBody => { // API is 1-indexed, table is 0-indexed
            setPrevData(resBody);
            return resBody;
        }),
        placeholderData: prevData, // use prev data so you don't have 0 rows flash while changing pages/loading next page
    })


    // eslint-disable-next-line react-hooks/incompatible-library
    const table = useReactTable({
        data: dataQuery.data?.data ?? [],
        columns,
        state: {
            sorting,
            pagination,
            rowSelection,
            columnFilters,
            columnVisibility,
        },
        rowCount: dataQuery.data?.total ?? 0,
        manualPagination: true,
        enableRowSelection: true,
        onPaginationChange,
        onColumnFiltersChange,
        onRowSelectionChange: setRowSelection,
        onSortingChange: setSorting,
        onColumnVisibilityChange: setColumnVisibility,
        getPaginationRowModel: getPaginationRowModel(),
        getCoreRowModel: getCoreRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFacetedRowModel: getFacetedRowModel(),
        getFacetedUniqueValues: getFacetedUniqueValues(),
    })

    useEffect(() => {
        ensurePageInRange(table.getPageCount())
    }, [table, ensurePageInRange])

    return (
        <div
            className={cn(
                'max-sm:has-[div[role="toolbar"]]:mb-16', // Add margin bottom to the table on mobile when the toolbar is visible
                'flex flex-1 flex-col gap-4'
            )}
        >
            <DataTableToolbar
                table={table}
                searchPlaceholder='Filter categories...'
                searchKey='name'
                filters={[
                    {
                        columnId: 'status',
                        title: 'Status',
                        options: [
                            { label: 'Active', value: EStatus.ACTIVE },
                            { label: 'Inactive', value: EStatus.INACTIVE },
                            { label: 'Deleted', value: EStatus.DELETED },
                        ],
                    },
                ]}
            />
            <div className='overflow-hidden'>
                {/* 1 col in sm, 2 in md, 3 in lg+ */}
                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
                    {table.getRowModel().rows.map(row => (
                        <div
                            key={row.original.id}
                            className='border rounded p-4 flex flex-col gap-2 cursor-pointer hover:bg-muted'
                        >
                            {row.original.iconFileId ? (
                                <img src={filesBaseURL + "/v1/files/stream/id/" + row.original.iconFileId} alt={row.original.name} className='w-full h-56 object-cover rounded bg-muted' />
                            ) : (
                                <div className='w-full h-56 bg-muted rounded flex items-center justify-center text-sm text-muted-foreground'>
                                    No Icon
                                </div>
                            )}
                            <div className="p-4 flex flex-col gap-2">
                                <div className='text-lg font-semibold'>{row.original.name}</div>
                                <div className='text-sm text-gray-800' dangerouslySetInnerHTML={{ __html: row.original.description ?? '' }}></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <DataTablePagination table={table} className='mt-auto' />
        </div>
    )
}