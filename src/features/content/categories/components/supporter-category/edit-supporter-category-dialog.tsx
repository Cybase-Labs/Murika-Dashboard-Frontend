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
import { CreativeSupporterCategoryDTO } from "@/api/types/portfolio"
import { updateCreativeSupporterCategory } from '@/api/portfolio'

const formSchema = z.object({
    category_name: z.string().min(2, 'Category name must be at least 2 characters long.').optional(),
    description: z.string().optional(),
    category_color: z.string().optional(),
})

type FormType = z.infer<typeof formSchema>

type DialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    currentRow: CreativeSupporterCategoryDTO
}

export const EditSupporterCategoryDialog = ({ open, currentRow, onOpenChange }: DialogProps) => {
    const [submitting, setSubmitting] = useState(false)
    const queryClient = useQueryClient()
    const form = useForm<FormType>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            category_name: currentRow.category_name || undefined,
            description: currentRow.description || undefined,
            category_color: currentRow.category_color || undefined,
        },
    })

    const onSubmit = (values: FormType) => {
        updateCreativeSupporterCategory(
            currentRow.id,
            {
                category_name: values.category_name && values.category_name.trim() !== '' ? values.category_name.trim() : undefined,
                description: values.description && values.description.trim() !== '' ? values.description.trim() : undefined,
                category_color: values.category_color && values.category_color.trim() !== '' ? values.category_color.trim() : undefined,
            })
            .then(() => {
                form.reset()
                onOpenChange(false)
                queryClient.invalidateQueries({
                    queryKey: ['data', 'creative-supporter-categories'],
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
                        Edit Creative Supporter Category
                    </DialogTitle>
                    <DialogDescription>
                        Update a creative supporter category.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form
                        id='edit-creative-supporter-category-form'
                        onSubmit={form.handleSubmit(onSubmit)}
                        className='space-y-4'
                    >
                        <FormField
                            control={form.control}
                            name='category_name'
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
                                    <FormLabel>Description</FormLabel>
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
                        <FormField
                            control={form.control}
                            name='category_color'
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Color</FormLabel>
                                    <FormControl>
                                        <Input
                                            type='color'
                                            {...field}
                                            value={field.value ?? '#000000'}
                                            className='h-40'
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
                    <Button type='submit' form='edit-creative-supporter-category-form' disabled={submitting}>
                        Submit
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}