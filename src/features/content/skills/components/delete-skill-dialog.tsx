'use client'

import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { useQueryClient } from '@tanstack/react-query'
import { SkillDTO } from '@/api/types/portfolio'
import { updateSkill } from '@/api/portfolio'
import { EStatus } from '@/api/types/common'

type DeleteSkillDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    currentRow: SkillDTO
}

export function DeleteSkillDialog({
    open,
    onOpenChange,
    currentRow,
}: DeleteSkillDialogProps) {
    const [submitting, setSubmitting] = useState(false)
    const queryClient = useQueryClient()
    const [value, setValue] = useState('')

    const handleDelete = () => {
        if (value.trim() !== currentRow.skill_name) return

        updateSkill(currentRow.id, {
            is_active: false,
            skill_status: EStatus.DELETED,
        })
            .then(() => {
                onOpenChange(false)
                queryClient.invalidateQueries({
                    queryKey: ['data', 'skills'],
                    refetchType: 'all',
                })
            })
            .catch((error) => {
                console.error('Error deleting skill:', error)
            })
            .finally(() => {
                setSubmitting(false)
            })
    }

    return (
        <ConfirmDialog
            open={open}
            onOpenChange={onOpenChange}
            handleConfirm={handleDelete}
            disabled={value.trim() !== currentRow.skill_name || submitting}
            title={
                <span className='text-destructive'>
                    <AlertTriangle
                        className='me-1 inline-block stroke-destructive'
                        size={18}
                    />{' '}
                    Delete Skill
                </span>
            }
            desc={
                <div className='space-y-4'>
                    <p className='mb-4'>
                        Are you sure you want to delete{' '}
                        <span className='font-bold'>{currentRow.skill_name}</span>?
                        <br />
                        {currentRow.description && (
                            <>
                                This action will permanently remove the skill with the description of{' '}
                                <span className='font-bold'>
                                    {currentRow.description}
                                </span>{' '}
                                from the system. This cannot be undone.
                            </>
                        )}
                    </p>
                    <Label className='my-2' htmlFor={currentRow.id}>
                        Skill Name
                    </Label>
                    <Input
                        id={currentRow.id}
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        placeholder='Enter skill name to confirm deletion.'
                    />

                    <Alert variant='destructive'>
                        <AlertTitle>Warning!</AlertTitle>
                        <AlertDescription>
                            Please be careful, this operation can not be rolled back.
                        </AlertDescription>
                    </Alert>
                </div>
            }
            confirmText='delete'
            destructive
        />
    )
}
