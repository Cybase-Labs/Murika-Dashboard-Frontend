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
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react'
import { SkillDTO } from '@/api/types/portfolio'
import { updateSkill } from '@/api/portfolio'
import { SelectDropdown } from '@/components/select-dropdown'
import { useCreativeCategories } from '@/context/creative-categories-provider'

const formSchema = z.object({
    name: z.string().min(2, 'Skill name must be at least 2 characters long.'),
    category_id: z.uuid({ error: 'Choose a valid category for this skill.' }),
    description: z.string().min(2, 'Skill description must be at least 2 characters long.').optional(),
})

type EditSkillForm = z.infer<typeof formSchema>

type EditSkillDialogProps = {
    open: boolean
    currentRow: SkillDTO
    onOpenChange: (open: boolean) => void
}

export const EditSkillDialog = ({ open, currentRow, onOpenChange }: EditSkillDialogProps) => {
    const [submitting, setSubmitting] = useState(false)
    const queryClient = useQueryClient()
    const { creativeCategories } = useCreativeCategories()
    const form = useForm<EditSkillForm>({
        resolver: zodResolver(formSchema),
        defaultValues: { name: currentRow.skill_name, description: currentRow.description || '', category_id: currentRow.category_id },
    })

    const onSubmit = (values: EditSkillForm) => {
        updateSkill(
            currentRow.id, {
            skill_name: values.name,
            description: values.description && values.description.trim() !== '' ? values.description : undefined,
            category_id: values.category_id
        })
            .then(() => {
                form.reset()
                onOpenChange(false)
                queryClient.invalidateQueries({
                    queryKey: ['data', 'skills'],
                    refetchType: 'all',
                })
            })
            .catch((error) => {
                console.error('Error updating skill:', error)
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
                        Edit Skill
                    </DialogTitle>
                    <DialogDescription>
                        Update the details of an existing skill.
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
                            name='category_id'
                            render={({ field }) => (
                                <FormItem className='w-full'>
                                    <FormLabel>Category</FormLabel>
                                    <SelectDropdown
                                        defaultValue={field.value}
                                        onValueChange={field.onChange}
                                        placeholder='Select a category'
                                        className='w-full'
                                        items={creativeCategories.map((category) => ({
                                            label: category.category_name || category.category_slug,
                                            value: category.id,
                                        }))}
                                    />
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
                        Edit Skill <Plus />
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}