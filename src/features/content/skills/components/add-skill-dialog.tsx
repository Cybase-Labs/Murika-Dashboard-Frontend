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
import { useState } from 'react'
import { useQueryClient } from "@tanstack/react-query";
import { addSkill } from '@/api/portfolio'
import { EStatus } from '@/api/types/common'
import { SelectDropdown } from '@/components/select-dropdown'
import { useCreativeCategories } from '@/context/creative-categories-provider'

const formSchema = z.object({
    name: z.string().min(2, 'Skill name must be at least 2 characters long.'),
    category_id: z.uuid({ error: 'Choose a valid category for this skill.' }),
    description: z.string().optional(),
})

type AddSkillForm = z.infer<typeof formSchema>

type AddSkillDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
}

export const AddSkillDialog = ({ open, onOpenChange }: AddSkillDialogProps) => {
    const [submitting, setSubmitting] = useState(false)
    const queryClient = useQueryClient()
    const { creativeCategories } = useCreativeCategories()
    const form = useForm<AddSkillForm>({
        resolver: zodResolver(formSchema),
        defaultValues: { name: '', description: '', category_id: '' },
    })

    const onSubmit = (values: AddSkillForm) => {
        setSubmitting(true)
        addSkill({
            skill_name: values.name,
            description: values.description,
            category_id: values.category_id,
            skill_status: EStatus.ACTIVE,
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
                console.error('Error creating skill:', error)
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
                        Add Skill
                    </DialogTitle>
                    <DialogDescription>
                        Create a new skill to categorize your content.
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
                                            placeholder='Add a description for this skill'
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
                        Add Skill <Plus />
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}