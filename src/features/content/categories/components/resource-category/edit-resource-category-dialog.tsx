import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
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
import { useState } from 'react'
import { useQueryClient } from "@tanstack/react-query"
import { ResourceCategoryDTO } from "@/api/types/resources"
import { updateResourceCategory } from '@/api/resources'

const formSchema = z.object({
    name: z.string().min(2, 'Category name must be at least 2 characters long.').optional(),
    description: z.string().optional(),
    iconFileId: z.string().optional(),
    parentId: z.string().optional()
})

type FormType = z.infer<typeof formSchema>

type DialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    currentRow: ResourceCategoryDTO
}

export const EditResourceCategoryDialog = ({ open, currentRow, onOpenChange }: DialogProps) => {
    const [submitting, setSubmitting] = useState(false)
    const queryClient = useQueryClient()
    const form = useForm<FormType>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: currentRow.name || undefined,
            description: currentRow.description || undefined,
            iconFileId: currentRow.iconFileId || undefined,
            parentId: currentRow.parentId || undefined,
        },
    })

    const onSubmit = (values: FormType) => {
        updateResourceCategory(
            currentRow.id,
            {
                name: values.name && values.name.trim() !== '' ? values.name : undefined,
                description: values.description && values.description.trim() !== '' ? values.description : undefined,
                iconFileId: values.iconFileId && values.iconFileId.trim() !== '' ? values.iconFileId : undefined,
                parentId: values.parentId && values.parentId.trim() !== '' ? values.parentId : undefined,
            })
            .then(() => {
                form.reset()
                onOpenChange(false)
                queryClient.invalidateQueries({
                    queryKey: ['data', 'resource-categories'],
                    refetchType: 'all',
                })
            })
            .catch((error) => {
                console.error('Error updating category:', error)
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
                        Edit Resource Category
                    </DialogTitle>
                    <DialogDescription>
                        Update resource category.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form
                        id='edit-resource-category-form'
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
                                            placeholder='Finance'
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
                                            placeholder='Add a description'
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
                    <Button type='submit' form='edit-resource-category-form' disabled={submitting}>
                        Submit
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}