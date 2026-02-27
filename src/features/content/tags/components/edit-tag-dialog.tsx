import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ResourceTagDTO } from '@/api/types/resources'
import { updateResourceTag } from '@/api/resources'
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react'

const formSchema = z.object({
    name: z.string().min(2, 'Tag name must be at least 2 characters long.'),
    description: z.string().min(2, 'Tag description must be at least 2 characters long.').optional(),
})

type EditTagForm = z.infer<typeof formSchema>

type EditTagDialogProps = {
    open: boolean
    currentRow: ResourceTagDTO
    onOpenChange: (open: boolean) => void
}

export const EditTagDialog = ({ open, currentRow, onOpenChange }: EditTagDialogProps) => {
    const [submitting, setSubmitting] = useState(false)
    const queryClient = useQueryClient()
    const form = useForm<EditTagForm>({
        resolver: zodResolver(formSchema),
        defaultValues: { name: currentRow.name, description: currentRow.description || '' },
    })

    const onSubmit = (values: EditTagForm) => {
        updateResourceTag(
            currentRow.id,
            values.name,
            values.description && values.description.trim() !== '' ? values.description : undefined
        )
            .then(() => {
                form.reset()
                onOpenChange(false)
                queryClient.invalidateQueries({
                    queryKey: ['data', 'resource-tags'],
                    refetchType: 'all',
                })
            })
            .catch((error) => {
                console.error('Error updating tag:', error)
            })
            .finally(() => {
                setSubmitting(false)
            })
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(state) => {
                form.reset()
                onOpenChange(state)
            }}
        >
            <DialogContent className='sm:max-w-md'>
                <DialogHeader className='text-start'>
                    <DialogTitle className='flex items-center gap-2'>
                        Edit Tag
                    </DialogTitle>
                    <DialogDescription>
                        Update the details of an existing tag.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form
                        id='user-invite-form'
                        onSubmit={form.handleSubmit(onSubmit)}
                        className='space-y-4'
                    >
                        <FormField
                            control={form.control}
                            name='name'
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Name</FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder='eg: Important'
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name='description'
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Description (optional)</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            className='resize-none'
                                            placeholder='Add a description for this tag (optional)'
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </form>
                </Form>
                <DialogFooter className='gap-y-2'>
                    <DialogClose asChild>
                        <Button variant='outline'>Cancel</Button>
                    </DialogClose>
                    <Button type='submit' form='user-invite-form' disabled={submitting}>
                        Edit Tag <Plus />
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}