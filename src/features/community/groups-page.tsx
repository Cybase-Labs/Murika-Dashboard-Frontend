import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { filesBaseURL } from '@/api/client'
import {
  createCommunityGroup,
  deleteCommunityGroup,
  getCommunityGroups,
  getCommunityGroupById,
  updateCommunityGroup,
} from '@/api/community'
import { getCreativeCategoriesList } from '@/api/portfolio'
import { uploadFile } from '@/api/files'
import { EFileType } from '@/api/types/files'
import type { CreativeCategoryDTO } from '@/api/types/portfolio'
import type { CommunityGroupDTO } from '@/api/types/community'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Eye, EyeOff, ImagePlus, Loader2, Pencil, PlusCircle, Trash2, UsersRound, X } from 'lucide-react'

type CommunityGroupFormState = {
  id?: string
  name: string
  description: string
  category_ids: string[]
  profile_image_id: string
  profile_url: string
  is_active: boolean
}

const PALETTE = ['#f71849', '#f98d21', '#fed41e', '#aee50b', '#9867f6', '#582898'] as const
const DELETE_CONFIRM_SECONDS = 5

const getCommunityGroupImageSrc = (profileImageId?: string, profileUrl?: string) => {
  const fileId = profileImageId?.trim()
  if (fileId) return `${filesBaseURL}/v1/files/stream/id/${fileId}`
  return profileUrl?.trim() || ''
}

export function CommunityGroupsPage() {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const invalidateCommunityQueries = () => {
    queryClient.invalidateQueries({
      predicate: (query) =>
        query.queryKey.some((part) => String(part).toLowerCase().includes('community')) ||
        (query.queryKey[0] === 'dashboard' &&
          query.queryKey.some((part) => String(part).toLowerCase().includes('stats'))),
    })
  }

  const [groupDialogOpen, setGroupDialogOpen] = useState(false)
  const [groupDialogMode, setGroupDialogMode] = useState<'create' | 'edit'>('create')
  const [groupForm, setGroupForm] = useState<CommunityGroupFormState>({
    name: '',
    description: '',
    category_ids: [],
    profile_image_id: '',
    profile_url: '',
    is_active: true,
  })
  const [groupImagePreview, setGroupImagePreview] = useState('')
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<CommunityGroupDTO | null>(null)
  const [deleteCountdown, setDeleteCountdown] = useState(0)

  const groupsQuery = useQuery({
    queryKey: ['community-groups', 'page'],
    queryFn: getCommunityGroups,
  })

  const groupDetailsQuery = useQuery({
    queryKey: ['community-group', groupForm.id],
    queryFn: () => getCommunityGroupById(groupForm.id!),
    enabled: groupDialogOpen && groupDialogMode === 'edit' && Boolean(groupForm.id),
  })
  const categoriesQuery = useQuery({
    queryKey: ['community-group-categories'],
    queryFn: async () => {
      const response = await getCreativeCategoriesList()
      return response.data ?? []
    },
  })

  const createMutation = useMutation({
    mutationFn: createCommunityGroup,
    onSuccess: () => {
      toast.success('Community group created')
      setGroupDialogOpen(false)
      setGroupDialogMode('create')
      setGroupForm({
        name: '',
        description: '',
        category_ids: [],
        profile_image_id: '',
        profile_url: '',
        is_active: true,
      })
      setGroupImagePreview('')
      invalidateCommunityQueries()
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CommunityGroupFormState }) =>
      updateCommunityGroup(id, {
        name: payload.name,
        description: payload.description,
        category_ids: payload.category_ids,
        profile_image_id: payload.profile_image_id || undefined,
        profile_url: payload.profile_url || undefined,
        is_active: payload.is_active,
      }),
    onSuccess: () => {
      toast.success('Community group updated')
      setGroupDialogOpen(false)
      setGroupDialogMode('create')
      setGroupForm({
        name: '',
        description: '',
        category_ids: [],
        profile_image_id: '',
        profile_url: '',
        is_active: true,
      })
      setGroupImagePreview('')
      invalidateCommunityQueries()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteCommunityGroup,
    onSuccess: () => {
      toast.success('Community group deleted')
      setDeleteTarget(null)
      invalidateCommunityQueries()
    },
  })

  useEffect(() => {
    const message =
      (groupsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (groupDetailsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (createMutation.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (updateMutation.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (deleteMutation.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message
    if (message) toast.error(message)
  }, [groupsQuery.error, groupDetailsQuery.error, createMutation.error, updateMutation.error, deleteMutation.error])

  useEffect(() => {
    if (!groupDetailsQuery.data?.data || groupDialogMode !== 'edit') return
    const group = groupDetailsQuery.data.data
    setGroupForm({
      id: group.id,
      name: group.name || '',
      description: group.description || '',
      category_ids: (group.category_ids ?? []).filter(Boolean),
      profile_image_id: group.profile_image_id || '',
      profile_url: group.profile_url || '',
      is_active: group.is_active ?? true,
    })
    setGroupImagePreview(getCommunityGroupImageSrc(group.profile_image_id || '', group.profile_url || ''))
  }, [groupDetailsQuery.data, groupDialogMode])

  useEffect(() => {
    if (!deleteTarget) {
      setDeleteCountdown(0)
      return
    }
    setDeleteCountdown(DELETE_CONFIRM_SECONDS)
    const timer = setInterval(() => {
      setDeleteCountdown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [deleteTarget])

  const groups = useMemo(() => {
    const data = groupsQuery.data?.data ?? []
    return data
      .slice()
      .sort((a, b) => Number(b.members_count || b.member_count || 0) - Number(a.members_count || a.member_count || 0))
  }, [groupsQuery.data?.data])
  const categories = useMemo(
    () =>
      (categoriesQuery.data ?? [])
        .map((category: CreativeCategoryDTO) => ({
          id: category.id,
          name: category.category_name,
        }))
        .filter((category) => category.id && category.name)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [categoriesQuery.data]
  )
  const selectedCategoryNames = useMemo(
    () =>
      groupForm.category_ids
        .map((id) => categories.find((category) => category.id === id)?.name ?? id)
        .filter(Boolean),
    [categories, groupForm.category_ids]
  )

  const openCreateDialog = () => {
    setGroupDialogMode('create')
    setGroupForm({
      name: '',
      description: '',
      category_ids: [],
      profile_image_id: '',
      profile_url: '',
      is_active: true,
    })
    setGroupImagePreview('')
    setGroupDialogOpen(true)
  }

  const openEditDialog = (group: CommunityGroupDTO) => {
    setGroupDialogMode('edit')
    setGroupForm({
      id: group.id,
      name: group.name || '',
      description: group.description || '',
      category_ids: (group.category_ids ?? []).filter(Boolean),
      profile_image_id: group.profile_image_id || '',
      profile_url: group.profile_url || '',
      is_active: group.is_active ?? true,
    })
    setGroupImagePreview(getCommunityGroupImageSrc(group.profile_image_id || '', group.profile_url || ''))
    setGroupDialogOpen(true)
  }

  const clearImage = () => {
    setGroupImagePreview('')
    setGroupForm((prev) => ({ ...prev, profile_image_id: '', profile_url: '' }))
    if (fileInputRef.current) fileInputRef.current.value = ''
  }
  const toggleCategorySelection = (categoryId: string) => {
    setGroupForm((prev) => ({
      ...prev,
      category_ids: prev.category_ids.includes(categoryId)
        ? prev.category_ids.filter((id) => id !== categoryId)
        : [...prev.category_ids, categoryId],
    }))
  }

  const handleUploadImage = async (file: File) => {
    setIsUploadingImage(true)
    try {
      const uploaded = await uploadFile(file, EFileType.PROFILE_IMAGE, 'Community group profile image')
      const returnedUrl =
        uploaded.cdnUrl ||
        uploaded.url ||
        uploaded.thumbnailUrl ||
        (uploaded.id ? `${filesBaseURL}/v1/files/stream/id/${uploaded.id}` : '')
      setGroupForm((prev) => ({
        ...prev,
        profile_image_id: uploaded.id || prev.profile_image_id,
        profile_url: returnedUrl || prev.profile_url,
      }))
      setGroupImagePreview(getCommunityGroupImageSrc(uploaded.id || '', returnedUrl))
      toast.success('Image uploaded')
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to upload image'
      toast.error(message)
    } finally {
      setIsUploadingImage(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const submitGroupForm = () => {
    if (!groupForm.name.trim() || !groupForm.description.trim()) {
      toast.error('Group name and description are required')
      return
    }
    if (groupDialogMode === 'create') {
      createMutation.mutate({
        name: groupForm.name.trim(),
        description: groupForm.description.trim(),
        category_ids: groupForm.category_ids,
        profile_image_id: groupForm.profile_image_id.trim() || undefined,
        profile_url: groupForm.profile_url.trim() || undefined,
      })
      return
    }
    if (!groupForm.id) return
    updateMutation.mutate({ id: groupForm.id, payload: groupForm })
  }

  return (
    <>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-4 bg-gradient-to-b from-background to-muted/20 sm:gap-6'>
        <div className='flex items-center justify-between gap-3'>
          <div>
            <h1 className='text-xl font-bold tracking-tight sm:text-2xl'>Community Groups</h1>
            <p className='text-xs text-muted-foreground sm:text-sm'>
              Manage active/inactive groups and their profile images.
            </p>
          </div>
          <Button onClick={openCreateDialog} style={{ backgroundColor: PALETTE[4], color: 'white' }}>
            <PlusCircle size={14} className='mr-2' />
            Add Group
          </Button>
        </div>

        <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm'>
          <CardHeader className='border-b bg-background/60'>
            <CardTitle className='text-base'>All Active Groups</CardTitle>
          </CardHeader>
          <CardContent className='p-0'>
            {groupsQuery.isLoading ? (
              <div className='flex items-center gap-2 px-4 py-8 text-sm text-muted-foreground'>
                <Loader2 className='h-4 w-4 animate-spin' />
                Loading groups...
              </div>
            ) : groups.length === 0 ? (
              <div className='px-4 py-8 text-sm text-muted-foreground'>No groups found.</div>
            ) : (
              <ul className='divide-y divide-border/40'>
                {groups.map((group) => {
                  const members = Number(group.members_count || group.member_count || 0)
                  const imageSrc = getCommunityGroupImageSrc(group.profile_image_id || '', group.profile_url || '')
                  const groupCategories = (
                    group.categories?.map((category) => category.category_name || category.name).filter(Boolean) ??
                    group.category_ids ??
                    []
                  ) as string[]
                  return (
                    <li key={group.id} className='px-4 py-3 hover:bg-muted/30'>
                      <div className='flex items-start justify-between gap-3'>
                        <div className='flex min-w-0 items-start gap-3'>
                          <div className='relative h-11 w-11 overflow-hidden rounded-lg border border-border/60 bg-muted/30'>
                            {imageSrc ? (
                              <img
                                src={imageSrc}
                                alt={group.name || 'Group image'}
                                className='h-full w-full object-cover'
                                loading='lazy'
                                onError={(event) => {
                                  event.currentTarget.style.display = 'none'
                                }}
                              />
                            ) : (
                              <div className='flex h-full w-full items-center justify-center text-muted-foreground'>
                                <UsersRound size={14} />
                              </div>
                            )}
                          </div>
                          <div className='min-w-0'>
                            <p className='truncate text-sm font-medium'>{group.name || 'Unnamed group'}</p>
                            <p className='mt-0.5 line-clamp-2 text-xs text-muted-foreground'>{group.description || 'No description'}</p>
                            {groupCategories.length > 0 && (
                              <div className='mt-1.5 flex flex-wrap gap-1'>
                                {groupCategories.slice(0, 3).map((categoryName) => (
                                  <Badge key={`${group.id}-${categoryName}`} variant='secondary' className='px-1.5 py-0 text-[10px]'>
                                    {categoryName}
                                  </Badge>
                                ))}
                                {groupCategories.length > 3 && (
                                  <Badge variant='outline' className='px-1.5 py-0 text-[10px]'>
                                    +{groupCategories.length - 3}
                                  </Badge>
                                )}
                              </div>
                            )}
                            <div className='mt-1.5 flex items-center gap-2'>
                              <Badge
                                variant='outline'
                                className='border-transparent px-2 py-0 text-[10px] text-white'
                                style={{ backgroundColor: group.is_active === false ? PALETTE[0] : PALETTE[3] }}
                              >
                                {group.is_active === false ? 'Inactive' : 'Active'}
                              </Badge>
                              <span className='text-[10px] text-muted-foreground'>
                                {new Intl.NumberFormat().format(members)} members
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className='flex gap-1'>
                          <Button size='sm' variant='ghost' className='h-7 px-2 text-[10px]' style={{ color: PALETTE[4] }} onClick={() => openEditDialog(group)}>
                            <Pencil size={11} className='mr-1' />
                            Edit
                          </Button>
                          <Button size='sm' variant='ghost' className='h-7 px-2 text-[10px]' style={{ color: PALETTE[0] }} onClick={() => setDeleteTarget(group)}>
                            <Trash2 size={11} className='mr-1' />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Dialog
          open={groupDialogOpen}
          onOpenChange={(open) => {
            setGroupDialogOpen(open)
            if (!open) {
              setGroupDialogMode('create')
              setGroupForm({
                name: '',
                description: '',
                category_ids: [],
                profile_image_id: '',
                profile_url: '',
                is_active: true,
              })
              setGroupImagePreview('')
            }
          }}
        >
          <DialogContent className='sm:max-w-[560px]'>
            <DialogHeader>
              <DialogTitle>{groupDialogMode === 'create' ? 'Create Community Group' : 'Edit Community Group'}</DialogTitle>
              <DialogDescription>
                Upload image from device and manage visibility status.
              </DialogDescription>
            </DialogHeader>
            <div className='space-y-3'>
              <div>
                <p className='mb-1 text-xs font-medium'>Name</p>
                <Input value={groupForm.name} onChange={(event) => setGroupForm((prev) => ({ ...prev, name: event.target.value }))} />
              </div>
              <div>
                <p className='mb-1 text-xs font-medium'>Description</p>
                <Textarea value={groupForm.description} onChange={(event) => setGroupForm((prev) => ({ ...prev, description: event.target.value }))} />
              </div>
              <div>
                <p className='mb-1 text-xs font-medium'>Categories</p>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button type='button' variant='outline' className='w-full justify-between font-normal'>
                      {groupForm.category_ids.length > 0
                        ? `${groupForm.category_ids.length} selected`
                        : 'Select categories'}
                      <PlusCircle size={12} />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align='start' className='w-[280px]'>
                    {categoriesQuery.isLoading ? (
                      <DropdownMenuItem disabled>Loading categories...</DropdownMenuItem>
                    ) : categoriesQuery.isError ? (
                      <DropdownMenuItem disabled>Could not load categories</DropdownMenuItem>
                    ) : categories.length === 0 ? (
                      <DropdownMenuItem disabled>No categories available</DropdownMenuItem>
                    ) : (
                      categories.map((category) => (
                        <DropdownMenuCheckboxItem
                          key={category.id}
                          checked={groupForm.category_ids.includes(category.id)}
                          onCheckedChange={() => toggleCategorySelection(category.id)}
                          onSelect={(event) => event.preventDefault()}
                        >
                          {category.name}
                        </DropdownMenuCheckboxItem>
                      ))
                    )}
                    {groupForm.category_ids.length > 0 && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() =>
                            setGroupForm((prev) => ({ ...prev, category_ids: [] }))
                          }
                        >
                          Clear selected categories
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
                {selectedCategoryNames.length > 0 && (
                  <div className='mt-2 flex flex-wrap gap-1'>
                    {selectedCategoryNames.map((categoryName) => (
                      <Badge key={categoryName} variant='secondary' className='text-[10px]'>
                        {categoryName}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className='mb-1 text-xs font-medium'>Profile Image</p>
                {groupImagePreview ? (
                  <div className='relative mt-2 overflow-hidden rounded-xl border border-border/60 bg-background'>
                    <img src={groupImagePreview} alt='Group profile' className='h-40 w-full object-cover' />
                    <div className='absolute right-2 top-2 flex gap-1'>
                      <Button type='button' size='sm' variant='secondary' className='h-7 px-2 text-[10px]' onClick={() => fileInputRef.current?.click()} disabled={isUploadingImage}>
                        {isUploadingImage ? (
                          <>
                            <Loader2 size={11} className='mr-1 animate-spin' />
                            Uploading
                          </>
                        ) : (
                          <>
                            <ImagePlus size={11} className='mr-1' />
                            Replace
                          </>
                        )}
                      </Button>
                      <Button type='button' size='icon' variant='secondary' className='h-7 w-7' onClick={clearImage}>
                        <X size={12} />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type='button'
                    className='mt-2 flex h-32 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border/60 bg-background transition hover:border-primary/40 hover:bg-muted/30'
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingImage}
                  >
                    {isUploadingImage ? (
                      <>
                        <Loader2 className='h-5 w-5 animate-spin text-muted-foreground' />
                        <span className='text-xs text-muted-foreground'>Uploading image...</span>
                      </>
                    ) : (
                      <>
                        <ImagePlus className='h-5 w-5 text-muted-foreground' />
                        <span className='text-xs text-muted-foreground'>Choose image from device</span>
                      </>
                    )}
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type='file'
                  accept='image/*'
                  className='hidden'
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) void handleUploadImage(file)
                  }}
                />
              </div>
              {groupDialogMode === 'edit' && (
                <div className='space-y-2'>
                  <p className='text-xs font-medium'>Group Visibility Status</p>
                  <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                    <button
                      type='button'
                      onClick={() => setGroupForm((prev) => ({ ...prev, is_active: true }))}
                      className={`rounded-lg border p-3 text-left transition ${
                        groupForm.is_active ? 'border-transparent text-white shadow-sm' : 'border-border/60 bg-background text-foreground hover:bg-muted/30'
                      }`}
                      style={groupForm.is_active ? { backgroundColor: PALETTE[3] } : undefined}
                    >
                      <div className='flex items-center gap-2 text-sm font-medium'>
                        <Eye size={14} />
                        Active
                      </div>
                      <p className={`mt-1 text-xs ${groupForm.is_active ? 'text-white/90' : 'text-muted-foreground'}`}>
                        Group is visible and members can find it.
                      </p>
                    </button>
                    <button
                      type='button'
                      onClick={() => setGroupForm((prev) => ({ ...prev, is_active: false }))}
                      className={`rounded-lg border p-3 text-left transition ${
                        !groupForm.is_active ? 'border-transparent text-white shadow-sm' : 'border-border/60 bg-background text-foreground hover:bg-muted/30'
                      }`}
                      style={!groupForm.is_active ? { backgroundColor: PALETTE[0] } : undefined}
                    >
                      <div className='flex items-center gap-2 text-sm font-medium'>
                        <EyeOff size={14} />
                        Inactive
                      </div>
                      <p className={`mt-1 text-xs ${!groupForm.is_active ? 'text-white/90' : 'text-muted-foreground'}`}>
                        Hides group only. It does not delete it.
                      </p>
                    </button>
                  </div>
                </div>
              )}

              <div className='flex justify-end gap-2 pt-2'>
                <Button variant='outline' onClick={() => setGroupDialogOpen(false)}>Cancel</Button>
                <Button
                  onClick={submitGroupForm}
                  disabled={createMutation.isPending || updateMutation.isPending || groupDetailsQuery.isLoading}
                  style={{ backgroundColor: groupDialogMode === 'create' ? PALETTE[4] : PALETTE[5], color: 'white' }}
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? 'Saving...'
                    : groupDialogMode === 'create'
                      ? 'Create Group'
                      : 'Save Changes'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          title='Delete community group?'
          desc={
            <div className='space-y-2 text-sm'>
              <p>
                This will permanently delete <span className='font-medium'>{deleteTarget?.name || 'this group'}</span>.
              </p>
              <p className='text-xs text-muted-foreground'>Confirm unlocks in {deleteCountdown}s.</p>
            </div>
          }
          destructive
          disabled={deleteCountdown > 0}
          isLoading={deleteMutation.isPending}
          confirmText={deleteCountdown > 0 ? `Delete (${deleteCountdown}s)` : 'Delete Group'}
          handleConfirm={() => {
            if (!deleteTarget || deleteCountdown > 0) return
            deleteMutation.mutate(deleteTarget.id)
          }}
        />
      </Main>
    </>
  )
}
