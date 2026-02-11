'use client'

import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { showSubmittedData } from '@/lib/show-submitted-data'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { UserDTO } from '@/api/types/auth'

type UserSuspendDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentRow: UserDTO
}

export function UsersSuspendDialog({
  open,
  onOpenChange,
  currentRow,
}: UserSuspendDialogProps) {
  const [value, setValue] = useState('')

  const handleSuspend = () => {
    if (value.trim() !== currentRow.id) return

    onOpenChange(false)
    showSubmittedData(currentRow, 'The following user has been suspended:')
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      handleConfirm={handleSuspend}
      disabled={value.trim() !== currentRow.id}
      title={
        <span className='text-destructive'>
          <AlertTriangle
            className='me-1 inline-block stroke-destructive'
            size={18}
          />{' '}
          Suspend User
        </span>
      }
      desc={
        <div className='space-y-4'>
          <p className='mb-2'>
            Are you sure you want to suspend{' '}
            <span className='font-bold'>{currentRow.id}</span>?
            <br />
            This action will permanently remove the user with the role of{' '}
            <span className='font-bold'>
              {currentRow.role.toUpperCase()}
            </span>{' '}
            from the system. This cannot be undone.
          </p>

          <Label className='my-2'>
            User ID:
            <Input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder='Enter user ID to confirm suspension.'
            />
          </Label>

          <Alert variant='destructive'>
            <AlertTitle>Warning!</AlertTitle>
            <AlertDescription>
              Please be careful, this operation can not be rolled back.
            </AlertDescription>
          </Alert>
        </div>
      }
      confirmText='Suspend'
      destructive
    />
  )
}
