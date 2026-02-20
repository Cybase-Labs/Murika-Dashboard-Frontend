import { type ColumnDef } from '@tanstack/react-table'
import { clipTextEllipsis, cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { DataTableColumnHeader } from '@/components/data-table'
import { CategoryDataTableRowActions } from './category-data-table-row-actions'
import { ResourceCategoryDTO } from '@/api/types/resources'
import { callTypes } from '@/lib/data'
import { filesBaseURL } from '@/api/client'

export const resourceCategoriesColumns: ColumnDef<ResourceCategoryDTO>[] = [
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
        accessorKey: 'iconFileId',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Icon' />
        ),
        cell: ({ row }) => {
            const iconFileId = row.getValue('iconFileId') as string | null
            return (
                <div className='h-25 w-25 ps-2'>
                    {iconFileId ? (
                        <img
                            src={`${filesBaseURL}/v1/files/stream/id/${iconFileId}`}
                            alt='Resource Category Icon'
                            className='block h-full w-full rounded-sm object-cover'
                        />
                    ) : (
                        <div className='block h-25 w-25 rounded-sm bg-muted' />
                    )}
                </div>
            )
        },
        enableSorting: false,
        enableHiding: false,
    },
    {
        accessorKey: 'name',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Name' />
        ),
        cell: ({ row }) => (
            <div className='w-fit ps-2 text-nowrap'>{row.getValue('name')}</div>
        ),
    },
    {
        accessorKey: 'description',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Description' />
        ),
        cell: ({ row }) => <div>{clipTextEllipsis(row.getValue('description') as string, 50)}</div>,
        enableSorting: false,
    },
    {
        accessorKey: 'status',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Status' />
        ),
        cell: ({ row }) => {
            const { status } = row.original
            const badgeColor = callTypes.get(status)
            return (
                <div className='flex space-x-2'>
                    <Badge variant='outline' className={cn('capitalize', badgeColor)}>
                        {(row.getValue('status') as string).split('_').join(' ').toLowerCase()}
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
        accessorKey: 'createdAt',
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
            }).format(new Date(row.getValue('createdAt') as string))
        }</div>,
        enableSorting: false,
    },
    {
        id: 'actions',
        cell: CategoryDataTableRowActions,
    },
]