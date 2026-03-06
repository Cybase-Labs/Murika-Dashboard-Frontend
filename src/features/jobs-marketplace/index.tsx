import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { hardDeleteOpportunity } from '@/api/opportunities'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function JobsMarketplacePage() {
  const [opportunityId, setOpportunityId] = useState('')
  const [confirmText, setConfirmText] = useState('')

  const hardDeleteMutation = useMutation({
    mutationFn: hardDeleteOpportunity,
    onSuccess: () => {
      toast.success('Opportunity permanently deleted.')
      setOpportunityId('')
      setConfirmText('')
    },
  })

  const canDelete = opportunityId.trim().length > 0 && confirmText.trim() === 'DELETE'

  const handleHardDelete = () => {
    if (!canDelete) {
      toast.error('Enter opportunity ID and type DELETE to confirm.')
      return
    }
    hardDeleteMutation.mutate(opportunityId.trim())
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
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div>
          <h1 className='text-lg font-semibold tracking-tight'>Marketplace</h1>
          <p className='text-foreground mt-1 text-sm'>
            Admin actions for opportunities and moderation workflows.
          </p>
        </div>

        <Card className='max-w-2xl'>
          <CardHeader>
            <CardTitle>Hard Delete Opportunity</CardTitle>
            <CardDescription>
              Permanently deletes an opportunity using <code>/api/v1/opportunities/{'{id}'}/hard</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            <div className='space-y-2'>
              <Label htmlFor='opportunity-id'>Opportunity ID</Label>
              <Input
                id='opportunity-id'
                placeholder='Enter opportunity id'
                value={opportunityId}
                onChange={(e) => setOpportunityId(e.target.value)}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='confirm-delete'>Type DELETE to confirm</Label>
              <Input
                id='confirm-delete'
                placeholder='DELETE'
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
              />
            </div>
            <Button
              variant='destructive'
              disabled={!canDelete || hardDeleteMutation.isPending}
              onClick={handleHardDelete}
            >
              {hardDeleteMutation.isPending ? 'Deleting...' : 'Hard Delete'}
            </Button>
          </CardContent>
        </Card>
      </Main>
    </>
  )
}
