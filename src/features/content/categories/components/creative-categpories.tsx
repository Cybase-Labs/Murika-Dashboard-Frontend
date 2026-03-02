import { FC, useEffect, useState } from "react";
import { useTableUrlState, type NavigateFn } from '@/hooks/use-table-url-state'
import { flexRender, getCoreRowModel, getFacetedRowModel, getFacetedUniqueValues, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, Row, SortingState, useReactTable, VisibilityState } from "@tanstack/react-table";
import { getPaginatedCreativeCategories } from "@/api/portfolio";
import { PaginatedResBodyDTO } from "@/api/types/response";
import { CreativeCategoryDTO } from "@/api/types/portfolio";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { PenBoxIcon, Trash2 } from "lucide-react";
import { DataTableColumnHeader } from "@/components/data-table/column-header";
import { callTypes } from '@/lib/data'
import { type ColumnDef } from '@tanstack/react-table'
import { clipTextEllipsis, cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { DataTablePagination, DataTableToolbar } from "@/components/data-table";
import { EStatus } from "@/api/types/common";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { 
    DropdownMenu, DropdownMenuContent, 
    DropdownMenuItem, DropdownMenuSeparator, 
    DropdownMenuShortcut, DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { useCreativeCategories } from "../data/creative-categories-provider";
import { DotsHorizontalIcon } from "@radix-ui/react-icons";

const DataRowActions = ({ row }: { row: Row<CreativeCategoryDTO> }) => {
    const { setOpen, setCurrentRow } = useCreativeCategories()

    return (
        <>
            <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant='ghost'
                        className='flex h-8 w-8 p-0 data-[state=open]:bg-muted'
                    >
                        <DotsHorizontalIcon className='h-4 w-4' />
                        <span className='sr-only'>Open menu</span>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-40'>
                    <DropdownMenuItem
                        onClick={() => {
                            setCurrentRow(row.original)
                            setOpen('edit')
                        }}
                    >
                        Edit
                        <DropdownMenuShortcut>
                            <PenBoxIcon size={16} />
                        </DropdownMenuShortcut>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        onClick={() => {
                            setCurrentRow(row.original)
                            setOpen('delete')
                        }}
                        className='text-red-500!'
                    >
                        Delete
                        <DropdownMenuShortcut>
                            <Trash2 size={16} />
                        </DropdownMenuShortcut>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </>
    );
}

type Props = {
    search: Record<string, unknown>
    navigate: NavigateFn
}

export const columns: ColumnDef<CreativeCategoryDTO>[] = [
    {
        id: 'select',
        header: ({ table }) => (
            <Checkbox
                checked={
                    table.getIsAllPageRowsSelected() ||
                    (table.getIsSomePageRowsSelected() && 'indeterminate')
                }
                onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                aria-label='Select all'
                className='translate-y-0.5'
            />
        ),
        meta: {
            className: cn('max-md:sticky start-0 z-10 rounded-tl-[inherit]'),
        },
        cell: ({ row }) => (
            <Checkbox
                checked={row.getIsSelected()}
                onCheckedChange={(value) => row.toggleSelected(!!value)}
                aria-label='Select row'
                className='translate-y-0.5'
            />
        ),
        enableSorting: false,
        enableHiding: false,
    },
    {
        accessorKey: 'category_color',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Color' />
        ),
        cell: ({ row }) => {
            return (
                <div 
                    className='h-12 w-12 rounded-sm' 
                    style={{ backgroundColor: row.getValue('category_color') as string ?? 'ghostwhite' }}>
                </div>
            )
        },
        enableSorting: false,
        enableHiding: false,
    },
    {
        accessorKey: 'category_name',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Name' />
        ),
        cell: ({ row }) => (
            <div className='w-fit ps-2 text-nowrap'>{row.getValue('category_name')}</div>
        ),
    },
    {
        accessorKey: 'description',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Description' />
        ),
        cell: ({ row }) => <div>{clipTextEllipsis(row.getValue('description') as string, 35)}</div>,
        enableSorting: false,
    },
    {
        accessorKey: 'category_status',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Status' />
        ),
        cell: ({ row }) => {
            const { category_status } = row.original
            const badgeColor = callTypes.get(category_status)
            return (
                <div className='flex space-x-2'>
                    <Badge variant='outline' className={cn('capitalize', badgeColor)}>
                        {(row.getValue('category_status') as string).split('_').join(' ').toLowerCase()}
                    </Badge>
                </div>
            )
        },
        filterFn: (row, id, value) => {
            return value.includes(row.getValue(id))
        },
        enableHiding: false,
        enableSorting: false,
    },
    {
        accessorKey: 'created_at',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Created At' />
        ),
        cell: ({ row }) => <div>{
            Intl.DateTimeFormat('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            }).format(new Date(row.getValue('created_at') as string))
        }</div>,
        enableSorting: false,
    },
    {
        id: 'actions',
        cell: ({ row }) => <DataRowActions row={row} />,
        enableSorting: false,
        enableHiding: false,
    },
]

export const CreativeCategoriesTable: FC<Props> = ({ search, navigate }) => {
    // Local UI-only states
    const [rowSelection, setRowSelection] = useState({})
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
    const [sorting, setSorting] = useState<SortingState>([])

    // Synced with URL states (keys/defaults mirror users route search schema)
    const {
        columnFilters,
        onColumnFiltersChange,
        pagination,
        onPaginationChange,
        ensurePageInRange,
    } = useTableUrlState({
        search,
        navigate,
        pagination: { defaultPage: 1, defaultPageSize: 20 },
        globalFilter: { enabled: false },
        columnFilters: [
            { columnId: 'category_status', searchKey: 'status', type: 'array' },
        ],
    })

    const [prevData, setPrevData] = useState<PaginatedResBodyDTO<CreativeCategoryDTO> | undefined>(undefined)
    const dataQuery = useQuery<PaginatedResBodyDTO<CreativeCategoryDTO>>({
        queryKey: ['data', 'creative-categories', pagination],
        queryFn: () => getPaginatedCreativeCategories(pagination.pageIndex + 1, pagination.pageSize).then(resBody => { // API is 1-indexed, table is 0-indexed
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
                searchKey='category_name'
                filters={[
                    {
                        columnId: 'category_status',
                        title: 'Status',
                        options: [
                            { label: 'Active', value: EStatus.ACTIVE },
                            { label: 'Inactive', value: EStatus.INACTIVE },
                            { label: 'Deleted', value: EStatus.DELETED },
                        ],
                    }
                ]}
            />
            <div className='overflow-hidden rounded-md border'>
                <Table className='bg-card'>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id} className='group/row'>
                                {headerGroup.headers.map((header) => {
                                    return (
                                        <TableHead
                                            key={header.id}
                                            colSpan={header.colSpan}
                                            className={cn(
                                                'bg-background group-hover/row:bg-muted group-data-[state=selected]/row:bg-muted',
                                                header.column.columnDef.meta?.className,
                                                header.column.columnDef.meta?.thClassName
                                            )}
                                        >
                                            {header.isPlaceholder
                                                ? null
                                                : flexRender(
                                                    header.column.columnDef.header,
                                                    header.getContext()
                                                )}
                                        </TableHead>
                                    )
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {dataQuery.isLoading ? (
                            <TableRow>
                                <TableCell
                                    colSpan={columns.length}
                                    className='h-24 text-center'
                                >
                                    Loading...
                                </TableCell>
                            </TableRow>
                        ) :
                            table.getRowModel().rows?.length ? (
                                table.getRowModel().rows.map((row) => (
                                    <TableRow
                                        key={row.id}
                                        data-state={row.getIsSelected() && 'selected'}
                                        className='group/row'
                                    >
                                        {row.getVisibleCells().map((cell) => (
                                            <TableCell
                                                key={cell.id}
                                                className={cn(
                                                    'bg-background group-hover/row:bg-muted group-data-[state=selected]/row:bg-muted',
                                                    cell.column.columnDef.meta?.className,
                                                    cell.column.columnDef.meta?.tdClassName
                                                )}
                                            >
                                                {flexRender(
                                                    cell.column.columnDef.cell,
                                                    cell.getContext()
                                                )}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell
                                        colSpan={columns.length}
                                        className='h-24 text-center'
                                    >
                                        No results.
                                    </TableCell>
                                </TableRow>
                            )}
                    </TableBody>
                </Table>
            </div>
            <DataTablePagination table={table} className='mt-auto' />
        </div>
    );
}
