import { useState } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import { cn, formatEnumValue } from '@/lib/utils'
import { Checkbox } from '@/components/ui/checkbox'
import { DataTableColumnHeader } from '@/components/data-table'
import { ProfileDTO } from '@/api/types/portfolio'
import { callTypes } from '@/lib/data'
import { Badge } from '@/components/ui/badge'
import { filesBaseURL } from '@/api/client'
import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { CheckCircle2, Eye, Mail, Phone, UserIcon, UserX2 } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { activateProfile, deactivateProfile, getProfileById } from '@/api/portfolio'
import { toast } from 'sonner'
import { EStatus } from '@/api/types/common'

function ProfileRowActions({ profile }: { profile: ProfileDTO }) {
    const queryClient = useQueryClient()
    const [detailOpen, setDetailOpen] = useState(false)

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

    const detailQuery = useQuery({
        queryKey: ['profile', 'detail', profile.id],
        queryFn: () => getProfileById(profile.id),
        enabled: detailOpen,
    })

    const isActive = profile.profile_status === EStatus.ACTIVE
    const detail = detailQuery.data?.data

    return (
        <>
            <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                    <Button variant='ghost' className='h-8 w-8 p-0 data-[state=open]:bg-muted'>
                        <DotsHorizontalIcon className='h-4 w-4' />
                        <span className='sr-only'>Open actions</span>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-48'>
                    <DropdownMenuItem onClick={() => setDetailOpen(true)}>
                        <Eye className='h-4 w-4' />
                        View Details
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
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

            <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
                <DialogContent className='sm:max-w-[520px]'>
                    <DialogHeader>
                        <DialogTitle>Profile Details</DialogTitle>
                    </DialogHeader>
                    {detailQuery.isLoading ? (
                        <div className='flex items-center justify-center py-8 text-sm text-muted-foreground'>
                            <div className='mr-2 h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground' />
                            Loading…
                        </div>
                    ) : detailQuery.isError ? (
                        <p className='py-4 text-sm text-destructive'>Failed to load profile details.</p>
                    ) : detail ? (
                        <div className='space-y-4'>
                            <div className='flex items-center gap-4'>
                                <Avatar className='h-16 w-16 rounded-lg'>
                                    {detail.profile_image_file_id ? (
                                        <AvatarImage
                                            src={`${filesBaseURL}/v1/files/stream/id/${detail.profile_image_file_id}`}
                                            alt={detail.official_name}
                                            className='object-cover'
                                        />
                                    ) : null}
                                    <AvatarFallback className='rounded-lg text-lg'>
                                        <UserIcon className='h-8 w-8 text-muted-foreground' />
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className='font-semibold'>{detail.official_name || '—'}</p>
                                    {detail.stage_name && <p className='text-sm text-muted-foreground'>"{detail.stage_name}"</p>}
                                    <p className='text-xs text-muted-foreground'>@{detail.username}</p>
                                </div>
                            </div>
                            <div className='grid gap-2 text-sm'>
                                <div className='flex items-center gap-2'>
                                    <Mail className='h-4 w-4 shrink-0 text-muted-foreground' />
                                    <span className='font-medium w-24 shrink-0'>Email</span>
                                    <span className='text-muted-foreground break-all'>{detail.email || '—'}</span>
                                </div>
                                <div className='flex items-center gap-2'>
                                    <Phone className='h-4 w-4 shrink-0 text-muted-foreground' />
                                    <span className='font-medium w-24 shrink-0'>Phone</span>
                                    <span className='text-muted-foreground'>{detail.phone || '—'}</span>
                                </div>
                            </div>
                            <div className='grid grid-cols-2 gap-2 rounded-lg border p-3 text-sm'>
                                <div>
                                    <p className='text-xs text-muted-foreground'>Type</p>
                                    <p className='font-medium'>{formatEnumValue(detail.user_type)}</p>
                                </div>
                                <div>
                                    <p className='text-xs text-muted-foreground'>Status</p>
                                    <p className='font-medium'>{formatEnumValue(detail.profile_status)}</p>
                                </div>
                                <div>
                                    <p className='text-xs text-muted-foreground'>Verified</p>
                                    <p className='font-medium'>{detail.is_verified ? 'Yes' : 'No'}</p>
                                </div>
                                <div>
                                    <p className='text-xs text-muted-foreground'>Completeness</p>
                                    <p className='font-medium'>{detail.profile_completeness_score}%</p>
                                </div>
                                <div>
                                    <p className='text-xs text-muted-foreground'>Location</p>
                                    <p className='font-medium'>{String(detail.location || '—')}</p>
                                </div>
                                <div>
                                    <p className='text-xs text-muted-foreground'>Joined</p>
                                    <p className='font-medium'>{new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(detail.created_at))}</p>
                                </div>
                            </div>
                            {detail.short_bio && (
                                <div className='rounded-lg border p-3 text-sm'>
                                    <p className='text-xs text-muted-foreground mb-1'>Bio</p>
                                    <p className='text-muted-foreground leading-relaxed'>{detail.short_bio}</p>
                                </div>
                            )}
                        </div>
                    ) : null}
                </DialogContent>
            </Dialog>
        </>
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
        accessorKey: 'phone',
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title='Phone Number' />
        ),
        cell: ({ row }) => <div>{(row.getValue('phone') as string) || '—'}</div>,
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
