import { useEffect, useState } from 'react'
import {
    type SortingState,
    type VisibilityState,
    flexRender,
    getCoreRowModel,
    getFacetedRowModel,
    getFacetedUniqueValues,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from '@tanstack/react-table'
import { cn, formatEnumValue } from '@/lib/utils'
import { type NavigateFn, useTableUrlState } from '@/hooks/use-table-url-state'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { DataTablePagination, DataTableToolbar } from '@/components/data-table'
import { profilesColumns as columns } from './profiles-columns'
import { useQuery } from '@tanstack/react-query'
import { PaginatedResBodyDTO } from '@/api/types/response'
import { EStatus } from '@/api/types/common'
import { EProfileUserType, ProfileDTO } from '@/api/types/portfolio'
import { getPaginatedProfiles } from '@/api/portfolio'
import { ProfileDateFilter } from './profile-date-filter'

type DataTableProps = {
    search: Record<string, unknown>
    navigate: NavigateFn
}

export function ProfilesTable({ search, navigate }: DataTableProps) {
    // Local UI-only states
    const [rowSelection, setRowSelection] = useState({})
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
    const [sorting, setSorting] = useState<SortingState>([])

    // Synced with URL states (keys/defaults mirror profiles route search schema)
    const {
        columnFilters,
        onColumnFiltersChange,
        pagination,
        onPaginationChange,
        ensurePageInRange,
        globalFilter,
        onGlobalFilterChange,
    } = useTableUrlState({
        search,
        navigate,
        pagination: { defaultPage: 1, defaultPageSize: 20 },
        globalFilter: { enabled: true, key: 'search' },
        columnFilters: [
            { columnId: 'email', searchKey: 'email', type: 'string' },
            { columnId: 'profile_completed', searchKey: 'profile_completed', type: 'array' },
            { columnId: 'profile_status', searchKey: 'profile_status', type: 'array' },
            { columnId: 'user_type', searchKey: 'user_type', type: 'array' },
        ],
    })

    const startDate = typeof search.start_date === 'string' ? search.start_date : undefined
    const endDate = typeof search.end_date === 'string' ? search.end_date : undefined
    const profileStatuses = (columnFilters.find(filter => filter.id === 'profile_status')?.value as string[] | undefined) ?? []
    const userTypes = (columnFilters.find(filter => filter.id === 'user_type')?.value as string[] | undefined) ?? []
    const completedValues = (columnFilters.find(filter => filter.id === 'profile_completed')?.value as string[] | undefined) ?? []
    const profileCompleted = completedValues.length === 1 ? completedValues[0] === 'true' : undefined

    const updateDateRange = (range: { from?: string; to?: string }) => {
        navigate({
            search: prev => ({
                ...(prev as Record<string, unknown>),
                start_date: range.from || undefined,
                end_date: range.to || undefined,
                page: undefined,
            }),
        })
    }

    const [prevData, setPrevData] = useState<PaginatedResBodyDTO<ProfileDTO> | undefined>(undefined)
    const dataQuery = useQuery<PaginatedResBodyDTO<ProfileDTO>>({
        queryKey: ['data', 'profiles', pagination, globalFilter, profileStatuses, userTypes, profileCompleted, startDate, endDate],
        queryFn: () => getPaginatedProfiles(
            pagination.pageIndex + 1,
            pagination.pageSize,
            globalFilter,
            {
                userTypes,
                profileStatuses,
                profileCompleted,
                startDate,
                endDate,
            }
        ).then(resBody => { // API is 1-indexed, table is 0-indexed
            setPrevData(resBody);
            return resBody;
        }),
        placeholderData: prevData, // use prev data so you don't have 0 rows flash while changing pages/loading next page
    })
    const totalProfiles = dataQuery.data?.total ?? 0
    const totalPages = Math.max(1, dataQuery.data?.totalPages ?? Math.ceil(totalProfiles / pagination.pageSize))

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
                searchPlaceholder='Filter profiles...'
                viewOptions={true}
                filters={[
                    {
                        columnId: 'profile_completed',
                        title: 'Profile Completion',
                        options: [
                            { label: 'Completed', value: 'true' },
                            { label: 'Incomplete', value: 'false' },
                        ],
                    },
                    {
                        columnId: 'profile_status',
                        title: 'Profile Status',
                        options: [
                            { label: 'Active', value: EStatus.ACTIVE },
                            { label: 'Inactive', value: EStatus.INACTIVE },
                            { label: 'Deleted', value: EStatus.DELETED },
                        ],
                    },
                    {
                        columnId: 'user_type',
                        title: 'Profile Type',
                        options: Object.values(EProfileUserType).map((type) => ({
                            label: formatEnumValue(type),
                            value: type
                        })),
                    },
                ]}
                extraFilters={
                    <ProfileDateFilter
                        from={startDate}
                        to={endDate}
                        onChange={updateDateRange}
                    />
                }
                extraFiltered={Boolean(startDate || endDate)}
                onReset={() => updateDateRange({})}
            />
            <p className='text-muted-foreground text-sm'>
                Showing page {pagination.pageIndex + 1} of {totalPages}. Total{' '}
                {totalProfiles.toLocaleString()} profiles.
            </p>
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
    )
}
