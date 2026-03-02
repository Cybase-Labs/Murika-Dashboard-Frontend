import { AlertTriangle } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { useState } from 'react'
import { useQueryClient } from "@tanstack/react-query";
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Label } from '@/components/ui/label'
import { CreativeSupporterCategoryDTO } from "@/api/types/portfolio"
import { deleteCreativeSupporterCategory } from '@/api/portfolio';

type DialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    currentRow: CreativeSupporterCategoryDTO
}

export const DeleteSupporterCategoryDialog = ({ open, onOpenChange, currentRow }: DialogProps) => {
    const [submitting, setSubmitting] = useState(false)
    const queryClient = useQueryClient()
    const [value, setValue] = useState('')

    const handleDelete = () => {
        if (value.trim() !== currentRow.category_name) return

        deleteCreativeSupporterCategory(currentRow.id)
            .then(() => {
                onOpenChange(false)
                queryClient.invalidateQueries({
                    queryKey: ['data', 'creative-supporter-categories'],
                    refetchType: 'all',
                })
            })
            .catch((error) => {
                console.error('Error deleting category:', error)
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
            disabled={value.trim() !== currentRow.category_name || submitting}
            title={
                <span className='text-destructive'>
                    <AlertTriangle
                        className='me-1 inline-block stroke-destructive'
                        size={18}
                    />{' '}
                    Delete Category
                </span>
            }
            desc={
                <div className='space-y-4 text-gray-900 dark:text-white'>
                    <p className='mb-4'>
                        Are you sure you want to delete{' '}
                        <span className='font-bold'>{currentRow.category_name}</span>?
                        <br />
                        {currentRow.description && (
                            <>
                                This action will permanently remove the category with the description of{' '}
                                <span className='font-bold'>
                                    {currentRow.description}
                                </span>{' '}
                                from the system. This cannot be undone.
                            </>
                        )}
                    </p>
                    <Label className='mt-6 mb-2' htmlFor={currentRow.id}>
                        Enter category name to confirm deletion.
                    </Label>
                    <Input
                        id={currentRow.id}
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        placeholder=''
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
