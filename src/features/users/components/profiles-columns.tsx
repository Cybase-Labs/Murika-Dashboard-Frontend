import { type ColumnDef } from '@tanstack/react-table'
import { cn, formatEnumValue } from '@/lib/utils'
import { Checkbox } from '@/components/ui/checkbox'
import { DataTableColumnHeader } from '@/components/data-table'
import { ProfileDTO } from '@/api/types/portfolio'
import { callTypes } from '@/lib/data'
import { Badge } from '@/components/ui/badge'
import { filesBaseURL } from '@/api/client'
import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { CheckCircle2, UserIcon, UserX2 } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { activateProfile, deactivateProfile } from '@/api/portfolio'
import { toast } from 'sonner'
import { EStatus } from '@/api/types/common'

function ProfileRowActions({ profile }: { profile: ProfileDTO }) {
    const queryClient = useQueryClient()
    const activateMutation = useMutation({
        mutationFn: activateProfile,
        onSuccess: () => {
            toast.success('Profile activated successfully')
            queryClient.invalidateQueries({ queryKey: ['data', 'profiles'] })
        },
    })
    const deactivateMutation = useMutation({
        mutationFn: deactivateProfile,
        onSuccess: () => {
            toast.success('Profile deactivated successfully')
            queryClient.invalidateQueries({ queryKey: ['data', 'profiles'] })
        },
    })

    const isActive = profile.profile_status === EStatus.ACTIVE

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <Button variant='ghost' className='h-8 w-8 p-0 data-[state=open]:bg-muted'>
                    <DotsHorizontalIcon className='h-4 w-4' />
                    <span className='sr-only'>Open actions</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-48'>
                {isActive ? (
                    <DropdownMenuItem
                        className='text-amber-600 focus:text-amber-700'
                        onClick={() => deactivateMutation.mutate(profile.id)}
                        disabled={deactivateMutation.isPending || activateMutation.isPending}
                    >
                        <UserX2 className='h-4 w-4' />
                        Deactivate Profile
                    </DropdownMenuItem>
                ) : (
                    <DropdownMenuItem
                        className='text-emerald-600 focus:text-emerald-700'
                        onClick={() => activateMutation.mutate(profile.id)}
                        disabled={activateMutation.isPending || deactivateMutation.isPending}
                    >
                        <CheckCircle2 className='h-4 w-4' />
                        Activate Profile
                    </DropdownMenuItem>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export const profilesColumns: ColumnDef<ProfileDTO>[] = [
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
        accessorKey: 'profile_image_file_id',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Picture' />
        ),
        cell: ({ row }) => {
            const imageFileId = row.getValue('profile_image_file_id')
            return (
                <Avatar
                    className='flex h-20 w-20 rounded-md bg-gray-200 dark:bg-gray-900 justify-center items-center'
                >
                    {imageFileId ? (
                        <AvatarImage
                            src={`${filesBaseURL}/v1/files/stream/id/${imageFileId}`}
                            alt='Resource Cover Image'
                            className='inline-block h-20 w-20 rounded-md object-cover'
                        />
                    ) : null}
                    <AvatarFallback className="flex justify-center items-center h-20 w-20 rounded-md object-cover">
                        <UserIcon className='h-10 w-10 text-gray-300 dark:text-gray-600' />
                    </AvatarFallback>
                </Avatar>
            )
        },
        enableSorting: false,
        enableHiding: false,
    },
    {
        accessorKey: 'official_name',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Official Name' />
        ),
        cell: ({ row }) => (
            <div className='w-fit ps-2 text-nowrap'>{row.getValue('official_name')}</div>
        ),
    },
    {
        accessorKey: 'stage_name',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Stage Name' />
        ),
        cell: ({ row }) => (
            <div className='w-fit ps-2 text-nowrap'>{row.getValue('stage_name') ?? '-'}</div>
        ),
        enableSorting: false,
    },
    {
        accessorKey: 'email',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Email Address' />
        ),
        cell: ({ row }) => <div>{row.getValue('email')}</div>,
        enableSorting: false,
    },
    {
        accessorKey: 'username',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Username' />
        ),
        cell: ({ row }) => <div>{row.getValue('username')}</div>,
        enableSorting: false,
    },
    {
        accessorKey: 'profile_status',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Profile Status' />
        ),
        cell: ({ row }) => {
            const { profile_status } = row.original
            const badgeColor = callTypes.get(profile_status)
            return (
                <div className='flex space-x-2'>
                    <Badge variant='outline' className={cn('capitalize', badgeColor)}>
                        {formatEnumValue(row.getValue('profile_status') as string)}
                    </Badge>
                </div>
            )
        },
        filterFn: (row, id, value) => {
            return value.includes(row.getValue(id))
        },
        enableSorting: false,
    },
    {
        accessorKey: 'user_type',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Profile Type' />
        ),
        cell: ({ row }) => <div>{formatEnumValue(row.getValue('user_type'))}</div>,
        enableSorting: false,
    },
    {
        accessorKey: 'actions',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Actions' />
        ),
        cell: ({ row }) => <ProfileRowActions profile={row.original} />,
        enableSorting: false,
        enableHiding: false,
    }
]
