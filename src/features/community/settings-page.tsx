import { useEffect, useState } from 'react'
import { isAxiosError } from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  createCommunityGroupCreationSettings,
  deleteCommunityGroupCreationSettings,
  getCommunityGroupCreationSettings,
  updateCommunityGroupCreationSettings,
} from '@/api/community'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Loader2, SlidersHorizontal, Trash2 } from 'lucide-react'

const PALETTE = ['#f71849', '#f98d21', '#fed41e', '#aee50b', '#9867f6', '#582898'] as const

export function CommunitySettingsPage() {
  const queryClient = useQueryClient()
  const [allowAllUsersToCreateGroups, setAllowAllUsersToCreateGroups] = useState(true)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)

  const invalidateCommunityQueries = () => {
    queryClient.invalidateQueries({
      predicate: (query) =>
        query.queryKey.some((part) => String(part).toLowerCase().includes('community')) ||
        (query.queryKey[0] === 'dashboard' &&
          query.queryKey.some((part) => String(part).toLowerCase().includes('stats'))),
    })
  }

  const settingsQuery = useQuery({
    queryKey: ['community-group-creation-settings'],
    queryFn: async () => {
      try {
        const response = await getCommunityGroupCreationSettings()
        return response.data ?? null
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          return null
        }
        throw error
      }
    },
  })

  const createMutation = useMutation({
    mutationFn: createCommunityGroupCreationSettings,
    onSuccess: () => {
      toast.success('Community settings created')
      invalidateCommunityQueries()
    },
  })

  const updateMutation = useMutation({
    mutationFn: updateCommunityGroupCreationSettings,
    onSuccess: () => {
      toast.success('Community settings updated')
      invalidateCommunityQueries()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteCommunityGroupCreationSettings,
    onSuccess: () => {
      toast.success('Community settings deleted')
      setDeleteConfirmOpen(false)
      queryClient.setQueryData(['community-group-creation-settings'], null)
      invalidateCommunityQueries()
    },
    onError: (error) => {
      if (isAxiosError(error) && error.response?.status === 404) {
        toast.success('Community settings already removed')
        setDeleteConfirmOpen(false)
        queryClient.setQueryData(['community-group-creation-settings'], null)
        invalidateCommunityQueries()
        return
      }
    },
  })

  useEffect(() => {
    const message =
      (settingsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (createMutation.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (updateMutation.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (deleteMutation.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message
    if (message) toast.error(message)
  }, [settingsQuery.error, createMutation.error, updateMutation.error, deleteMutation.error])

  useEffect(() => {
    if (!settingsQuery.data) return
    setAllowAllUsersToCreateGroups(Boolean(settingsQuery.data.allow_all_users_to_create_groups))
  }, [settingsQuery.data])

  const hasExistingSettings = Boolean(settingsQuery.data)
  const isSaving = createMutation.isPending || updateMutation.isPending
  const isBusy = isSaving || deleteMutation.isPending

  const handleSaveSettings = () => {
    const payload = {
      allow_all_users_to_create_groups: allowAllUsersToCreateGroups,
    }

    if (hasExistingSettings) {
      updateMutation.mutate(payload)
      return
    }

    createMutation.mutate(payload)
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
            <h1 className='text-xl font-bold tracking-tight sm:text-2xl'>Community Settings</h1>
            <p className='text-xs text-muted-foreground sm:text-sm'>
              Configure who can create community groups.
            </p>
          </div>
          <Badge
            variant='outline'
            className='border-transparent px-3 py-1 text-[11px] text-white'
            style={{ backgroundColor: hasExistingSettings ? PALETTE[3] : PALETTE[1] }}
          >
            {hasExistingSettings ? 'Configured' : 'Not Configured'}
          </Badge>
        </div>

        <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm'>
          <CardHeader className='border-b bg-background/60'>
            <div className='flex items-center gap-2'>
              <div className='rounded-lg p-1.5 text-white shadow-sm' style={{ backgroundColor: PALETTE[4] }}>
                <SlidersHorizontal size={14} />
              </div>
              <div>
                <CardTitle className='text-base'>Group Creation Policy</CardTitle>
                <CardDescription>
                  Admin-only controls for enabling open group creation.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className='space-y-4 pt-4'>
            {settingsQuery.isLoading ? (
              <div className='flex items-center gap-2 text-sm text-muted-foreground'>
                <Loader2 className='h-4 w-4 animate-spin' />
                Loading community settings...
              </div>
            ) : (
              <>
                {!hasExistingSettings && (
                  <div className='rounded-lg border border-dashed bg-background/60 p-4 text-sm'>
                    <p className='font-medium'>No settings record exists yet.</p>
                    <p className='mt-1 text-xs text-muted-foreground'>
                      Use the toggle below and click Create Settings to send the payload for the first record.
                    </p>
                  </div>
                )}

                <div className='flex items-start justify-between gap-4 rounded-lg border bg-muted/20 p-4'>
                  <div>
                    <Label htmlFor='allow-all-users' className='text-sm font-medium'>
                      Allow all users to create groups
                    </Label>
                    <p className='mt-1 text-xs text-muted-foreground'>
                      When disabled, only admins can create community groups.
                    </p>
                  </div>
                  <Switch
                    id='allow-all-users'
                    checked={allowAllUsersToCreateGroups}
                    onCheckedChange={setAllowAllUsersToCreateGroups}
                    disabled={isBusy}
                  />
                </div>

                <div className='flex flex-wrap items-center gap-2'>
                  <Button variant='outline' onClick={() => settingsQuery.refetch()} disabled={isBusy}>
                    Refresh
                  </Button>
                  <Button
                    onClick={handleSaveSettings}
                    disabled={isBusy}
                    style={{ backgroundColor: PALETTE[4], color: 'white' }}
                  >
                    {isSaving && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
                    {hasExistingSettings ? 'Save Changes' : 'Create Settings'}
                  </Button>
                  <Button
                    variant='ghost'
                    className='text-red-500 hover:text-red-600'
                    disabled={!hasExistingSettings || isBusy}
                    onClick={() => setDeleteConfirmOpen(true)}
                  >
                    <Trash2 size={14} className='mr-1' />
                    Delete Settings
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <ConfirmDialog
          open={deleteConfirmOpen}
          onOpenChange={setDeleteConfirmOpen}
          title='Delete community settings?'
          desc='This removes the saved group creation policy configuration.'
          destructive
          isLoading={deleteMutation.isPending}
          confirmText='Delete Settings'
          handleConfirm={() => deleteMutation.mutate()}
        />
      </Main>
    </>
  )
}
