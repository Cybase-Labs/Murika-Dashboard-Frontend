import { getPaginatedResources } from "@/api/resources";
import { ResourceDTO } from "@/api/types/resources";
import { PaginatedResBodyDTO } from "@/api/types/response";
import { useTableUrlState } from '@/hooks/use-table-url-state'
import { useQuery } from "@tanstack/react-query"
import {
    ColumnDef,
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
import { EditIcon, ImageIcon, TextInitialIcon, Trash2Icon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { UseNavigateResult } from "@tanstack/react-router";
import type { NavigateFn } from '@/hooks/use-table-url-state'
import { useResources } from "../data/resources-provider";

type ResourcesProps = {
    search: Record<string, unknown>
    navigate: UseNavigateResult<'/content/resources'>
}

const columns: ColumnDef<ResourceDTO>[] = [
    { accessorKey: 'status', header: 'Status' },
]

export function ResourcesTable({ search, navigate }: ResourcesProps) {
    // Local UI-only states
    const [rowSelection, setRowSelection] = useState({})
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
    const [sorting, setSorting] = useState<SortingState>([])
    const { setOpen, setCurrentRow } = useResources()
    
    const {
        pagination,
        onPaginationChange,
        columnFilters,
        onColumnFiltersChange,
        ensurePageInRange,
        globalFilter,
        onGlobalFilterChange,
    } = useTableUrlState({
        search,
        navigate: navigate as NavigateFn,
        pagination: { defaultPage: 1, defaultPageSize: 10 },
        globalFilter: { enabled: true, key: 'search' },
        columnFilters: [
            // username per-column text filter
            { columnId: 'status', searchKey: 'status', type: 'array' },
        ],
    })

    const [prevData, setPrevData] = useState<PaginatedResBodyDTO<ResourceDTO> | undefined>(undefined)
    const dataQuery = useQuery<PaginatedResBodyDTO<ResourceDTO>>({
        queryKey: ['data', pagination, globalFilter, 'resources'],
        queryFn: () => getPaginatedResources(pagination.pageIndex + 1, pagination.pageSize, globalFilter).then(resBody => { // API is 1-indexed, table is 0-indexed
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
            globalFilter,
        },
        rowCount: dataQuery.data?.total ?? 0,
        manualPagination: true,
        enableRowSelection: true,
        onPaginationChange,
        onColumnFiltersChange,
        onRowSelectionChange: setRowSelection,
        onSortingChange: setSorting,
        onColumnVisibilityChange: setColumnVisibility,
        onGlobalFilterChange,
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


    const navigateTo = (page: 'edit' | 'view', resource: ResourceDTO) => {
        setCurrentRow(resource);
        setOpen(page);
        if (page === 'view') {
            navigate({
                to: '/content/resources/$resourceId',
                params: { resourceId: resource.id },
                search: true,
            })
        } else {
            navigate({
                to: '/content/resources/$resourceId/edit',
                params: { resourceId: resource.id },
                search: true,
            })
        }
    }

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
            <div className="h-auto mt-6">
                <div className='grid grid-cols-1 md:grid-cols-1 lg:grid-cols-2 gap-4 gap-y-6'>
                    {table.getRowModel().rows.map(row => (
                        <div
                            key={row.original.id}
                            className='flex flex-col md:flex-row h-full md:pr-4 cursor-pointer bg-white dark:bg-gray-900 hover:bg-accent/50'
                        >
                            {row.original.coverImageId ? (
                                <img src={filesBaseURL + "/v1/files/stream/id/" + row.original.coverImageId} alt={row.original.title} className='w-full md:w-56 md:min-w-56 md:max-w-56 h-full min-h-56 max-h-68 object-cover bg-muted' />
                            ) : (
                                <div className='w-full md:w-56 md:min-w-56 md:max-w-56 h-full md:min-h-56 bg-muted flex items-center justify-center text-sm text-muted-foreground'>
                                    <ImageIcon className="h-12 w-12 text-gray-300" />
                                </div>
                            )}
                            <div className="w-full h-full p-4 flex flex-col gap-2">
                                <h1 className='text-xl font-semibold leading-tight uppercase'>{row.original.title}</h1>
                                {row.original.subtitle && <h2 className='text-12 text-gray-900 dark:text-gray-300'>{clipTextEllipsis(row.original.subtitle, 500)}</h2>}
                                {/* <div className='text-sm text-gray-800 dark:text-gray-300 max-h-24 overflow- text-ellipsis' dangerouslySetInnerHTML={{ __html: row.original.content ?? ''}}></div> */}
                                {row.original.isPublished? (
                                    <Badge variant='secondary' className="w-max text-sm mb-2">
                                        Published
                                    </Badge>
                                ) : (
                                    <Badge variant="secondary" className="w-max text-sm mb-2">
                                        Draft
                                    </Badge>
                                )}
                                {row.original.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                        {row.original.tags.map(tag => (
                                            <Badge key={tag.id} variant="outline" className="w-max text-sm even:ml-2">
                                                {tag.name}
                                            </Badge>
                                        ))}
                                    </div>
                                )}
                                <div className="h-full"/>
                                <div className="w-full flex gap-x-2 justify-end items-center">
                                    <div className="p-1 rounded-md">
                                        <Button variant="outline" size="sm" onClick={()=> navigateTo("view", row.original)}>
                                            <TextInitialIcon className="h-4 w-4" /> View
                                        </Button>
                                        <Button variant="outline" className="ml-3" size="sm" onClick={()=> navigateTo("edit", row.original)}>
                                            <EditIcon className="h-4 w-4" /> Edit
                                        </Button>
                                        <Button variant="outline" size="sm" className="ml-3">
                                            <Trash2Icon className="h-4 w-4 text-destructive" /> Remove
                                        </Button>
                                    </div>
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