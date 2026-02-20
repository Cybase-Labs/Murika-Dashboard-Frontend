import { getPaginatedResources } from "@/api/resources";
import { ResourceDTO } from "@/api/types/resources";
import { PaginatedResBodyDTO } from "@/api/types/response";
import { type NavigateFn, useTableUrlState } from '@/hooks/use-table-url-state'
import { useQuery } from "@tanstack/react-query"
import {
    ColumnDef,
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
import { useEffect, useState } from "react";
import { clipTextEllipsis, cn } from "@/lib/utils"
import { EStatus } from "@/api/types/common"
import { DataTablePagination, DataTableToolbar } from "@/components/data-table"
import { filesBaseURL } from "@/api/client";
import { Button } from "@/components/ui/button";
import { EditIcon, Trash2Icon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

type ResourcesProps = {
    search: Record<string, unknown>
    navigate: NavigateFn
}

const columns: ColumnDef<ResourceDTO>[] = [
    {
        accessorKey: 'title',
        header: 'Title',
    },
    {
        accessorKey: 'status',
        header: 'Status',
    }
]

export function ResourcesTable({ search, navigate }: ResourcesProps) {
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

    const [prevData, setPrevData] = useState<PaginatedResBodyDTO<ResourceDTO> | undefined>(undefined)
    const dataQuery = useQuery<PaginatedResBodyDTO<ResourceDTO>>({
        queryKey: ['data', pagination, 'resources'],
        queryFn: () => getPaginatedResources(pagination.pageIndex + 1, pagination.pageSize).then(resBody => { // API is 1-indexed, table is 0-indexed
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
        ensurePageInRange(dataQuery.data?.totalPages ?? 1)
    }, [dataQuery.data?.totalPages, ensurePageInRange])

    return (
        <div
            className={cn(
                'max-sm:has-[div[role="toolbar"]]:mb-16', // Add margin bottom to the table on mobile when the toolbar is visible
                'flex flex-1 flex-col gap-4 mt-8'
            )}
        >
            <DataTableToolbar
                table={table}
                searchPlaceholder='Filter resources...'
                searchKey='title'
                viewOptions={false}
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
            <div className="h-auto">
                {/* 1 col in sm, 2 in md, 3 in lg+ */}
                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
                    {table.getRowModel().rows.map(row => (
                        <div
                            key={row.original.id}
                            className='flex flex-col h-full border rounded-md cursor-pointer bg-white shadow-sm dark:bg-gray-900'
                        >
                            {row.original.coverImageId ? (
                                <img src={filesBaseURL + "/v1/files/stream/id/" + row.original.coverImageId} alt={row.original.title} className='w-full h-56 object-cover rounded-t-md bg-muted' />
                            ) : (
                                <div className='w-full h-56 bg-muted rounded-t-md flex items-center justify-center text-sm text-muted-foreground'>
                                    No Image
                                </div>
                            )}
                            <div className="h-full p-4 flex flex-col gap-2">
                                <div className='text-lg font-semibold'>{row.original.title}</div>
                                <div className='text-sm text-gray-800 dark:text-gray-300' dangerouslySetInnerHTML={{ __html: clipTextEllipsis(row.original.content ?? '', 200)}}></div>
                                {row.original.isPublished? (
                                    <Badge variant="default" className="w-max">
                                        Published
                                    </Badge>
                                ) : (
                                    <Badge variant="outline" className="w-max">
                                        Draft
                                    </Badge>
                                )}
                                {row.original.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                        {row.original.tags.map(tag => (
                                            <Badge key={tag} variant="outline" className="w-max">
                                                {tag}
                                            </Badge>
                                        ))}
                                    </div>
                                )}
                                <div className="h-full"/>
                                <div className="w-full flex gap-x-2 justify-end items-center">
                                    <Button variant="outline" size="sm">
                                        <EditIcon className="h-4 w-4" /> Edit
                                    </Button>
                                    <Button variant="destructive" size="sm" className="ml-2">
                                        <Trash2Icon className="h-4 w-4" /> Remove
                                    </Button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <DataTablePagination
                table={table}
                className='mt-auto'
            />
        </div>
    )
}