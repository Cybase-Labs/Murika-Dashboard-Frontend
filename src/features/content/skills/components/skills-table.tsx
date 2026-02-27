import { useEffect, useState } from "react";
import { useTableUrlState, type NavigateFn } from '@/hooks/use-table-url-state'
import {
    flexRender, getCoreRowModel, getFacetedRowModel,
    getFacetedUniqueValues, getFilteredRowModel, getPaginationRowModel,
    getSortedRowModel, Row, SortingState, useReactTable, VisibilityState
} from "@tanstack/react-table";
import { getPaginatedSkills } from "@/api/portfolio";
import { PaginatedResBodyDTO } from "@/api/types/response";
import { SkillDTO } from "@/api/types/portfolio";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { PenBoxIcon, Trash2 } from "lucide-react";
import { DataTableColumnHeader } from "@/components/data-table/column-header";
import { callTypes } from '@/lib/data'
import { type ColumnDef } from '@tanstack/react-table'
import { clipTextEllipsis, cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { EStatus } from "@/api/types/common";
import { DataTablePagination, DataTableToolbar } from "@/components/data-table";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { useSkills } from "../data/skills-provider";
import {
    DropdownMenu, DropdownMenuContent,
    DropdownMenuItem, DropdownMenuSeparator,
    DropdownMenuShortcut, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { DotsHorizontalIcon } from "@radix-ui/react-icons";
import { useCreativeCategories } from "@/context/creative-categories-provider";

const DataRowActions = ({ row }: { row: Row<SkillDTO> }) => {
    const { setOpen, setCurrentRow } = useSkills()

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

export const columns: ColumnDef<SkillDTO>[] = [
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
        accessorKey: 'skill_name',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Name' />
        ),
        cell: ({ row }) => (
            <div className='w-fit ps-2 text-nowrap'>{row.getValue('skill_name')}</div>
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
        id: 'category',
        accessorKey: 'category.category_name',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Category' />
        ),
        cell: ({ row }) => {
            const category = row.original.category
            return (
                <div className='w-fit ps-2 text-nowrap'>{category?.category_name ?? ''}</div>
            )
        },
        enableSorting: false,
    },
    {
        accessorKey: 'skill_status',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Status' />
        ),
        cell: ({ row }) => {
            const { skill_status } = row.original
            const badgeColor = callTypes.get(skill_status)
            return (
                <div className='flex space-x-2'>
                    <Badge variant='outline' className={cn('capitalize', badgeColor)}>
                        {(row.getValue('skill_status') as string).split('_').join(' ').toLowerCase()}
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

type SkillsTableProps = {
    search: Record<string, unknown>
    navigate: NavigateFn
}

export const SkillsTable = ({ search, navigate }: SkillsTableProps) => {
    // Local UI-only states
    const [rowSelection, setRowSelection] = useState({})
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
    const [sorting, setSorting] = useState<SortingState>([])
    const { creativeCategories } = useCreativeCategories()

    // Synced with URL states (keys/defaults mirror users route search schema)
    const {
        columnFilters,
        onColumnFiltersChange,
        pagination,
        onPaginationChange,
        ensurePageInRange,
        onGlobalFilterChange,
    } = useTableUrlState({
        search,
        navigate,
        pagination: { defaultPage: 1, defaultPageSize: 20 },
        globalFilter: { enabled: false, key: 'filter', trim: true },
        columnFilters: [
            { columnId: 'skill_status', searchKey: 'status', type: 'string' },
            { columnId: 'category', searchKey: 'category', type: 'string' },
        ],
    })

    const [prevData, setPrevData] = useState<PaginatedResBodyDTO<SkillDTO> | undefined>(undefined)
    const dataQuery = useQuery<PaginatedResBodyDTO<SkillDTO>>({
        queryKey: ['data', 'skills', pagination, search],
        queryFn: () => getPaginatedSkills(
            pagination.pageIndex + 1, pagination.pageSize,
            search.filter as string | undefined
        ).then(resBody => { // API is 1-indexed, table is 0-indexed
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
        enableGlobalFilter: false,
        onPaginationChange,
        onColumnFiltersChange,
        onGlobalFilterChange: onGlobalFilterChange,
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
                searchPlaceholder='Search skills...'
                searchKey="skill_name"
                filters={[
                    {
                        columnId: 'skill_status',
                        title: 'Status',
                        options: [
                            { label: 'Active', value: EStatus.ACTIVE },
                            { label: 'Inactive', value: EStatus.INACTIVE },
                            { label: 'Deleted', value: EStatus.DELETED },
                        ],
                    },
                    {
                        columnId: 'category',
                        title: 'Category',
                        options: creativeCategories.map(category => ({
                            label: category.category_name || category.category_slug,
                            value: category.category_name
                        })),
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