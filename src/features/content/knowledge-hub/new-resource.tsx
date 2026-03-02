import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'

import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form'
import {
    Combobox,
    ComboboxChip,
    ComboboxChips,
    ComboboxChipsInput,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxItem,
    ComboboxList,
    ComboboxValue,
    useComboboxAnchor,
} from "@/components/ui/combobox"
import { Textarea } from '@/components/ui/textarea'
import { useState, Fragment } from 'react'
import { useQueryClient } from "@tanstack/react-query";
import { createResource } from '@/api/resources'
import { useResourceTags } from '@/context/resource-tags-provider'
import { RichTextEditor } from '@/components/editor'
import { getRouteApi } from '@tanstack/react-router'
import { useResourceCategories } from '@/context/resource-categories-provider'

const formSchema = z.object({
    title: z.string().min(10, 'Title must be at least 10 characters long.'),
    subtitle: z.string().min(3, 'Subtitle must be at least 3 characters long.').optional(),
    content: z.string().min(20, 'Content must be at least 20 characters long.'),
    tags: z.array(z.string()),
    coverImageId: z.uuid({ error: 'Invalid cover image.' }).optional(),
    categoryIds: z.array(z.uuid({ error: 'Invalid category' })).min(1, 'At least one category must be selected.'),
    fileAttachmentIds: z.array(z.uuid({ error: 'Invalid file attachment' })),
});

type FormType = z.infer<typeof formSchema>;

const route = getRouteApi("/_authenticated/content/knowledge-hub/new-resource")

export function NewResourcePage() {
    const navigate = route.useNavigate()
    const tagsAnchor = useComboboxAnchor()
    const categoriesAnchor = useComboboxAnchor()
    const [submitting, setSubmitting] = useState(false)
    const queryClient = useQueryClient()
    const form = useForm<FormType>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            title: '',
            subtitle: undefined,
            content: '',
            tags: [],
            coverImageId: undefined,
            categoryIds: [],
            fileAttachmentIds: [],
        },
    })
    const { resourceTags } = useResourceTags()
    const { resourceCategories } = useResourceCategories()

    const onSubmit = (values: FormType) => {
        setSubmitting(true)
        createResource({
            title: values.title,
            subtitle: values.subtitle && values.subtitle.trim() !== '' ? values.subtitle : undefined,
            content: values.content,
            tags: values.tags,
            coverImageId: values.coverImageId ?? undefined,
            categoryIds: values.categoryIds,
            fileAttachmentIds: values.fileAttachmentIds,
        })
            .then(() => {
                form.reset()
                queryClient.invalidateQueries({
                    queryKey: ['data', 'resources'],
                    refetchType: 'all',
                })
                navigate({ href: '/content/knowledge-hub', replace: true })
            })
            .catch((error) => {
                console.error('Error creating resource:', error)
            })
            .finally(() => {
                setSubmitting(false)
            })
    }

    const getCategoryName = (id: string) => {
        //find through categories and subcategories to find the category with the given id and return its name, otherwise return the id
        const category = resourceCategories.flatMap(category => [category, ...(category.children || [])]).find(category => category.id === id);
        return category ? category.name : id;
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
            <Main>
                <div className='mb-4 flex items-center justify-between space-y-2 px-2'>
                    <div>
                        <h1 className='text-lg font-bold tracking-tight'>New Resource</h1>
                        <p className='text-foreground mt-1 text-sm'>
                            Create a new resource for the knowledge hub.
                        </p>
                    </div>
                    <div className='flex flex-row justify-end items-center gap-3 p-4 md:p-6'>
                        <Button type='button' variant='outline'>Back</Button>
                        <Button type='submit' form='add-resource-form' disabled={submitting}>
                            Submit
                        </Button>
                    </div>
                </div>
                <div>
                    <Form {...form}>
                        <form
                            id='add-resource-form'
                            onSubmit={form.handleSubmit(onSubmit)}
                            className='space-y-4 h-full overflow-y-auto px-2'
                        >
                            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-x-6'>
                                <div className='flex flex-col space-y-4'>
                                    <FormField
                                        control={form.control}
                                        name='title'
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Title</FormLabel>
                                                <FormControl>
                                                    <Textarea
                                                        className='resize-none'
                                                        placeholder='Add a title'
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name='tags'
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Tags</FormLabel>
                                                <FormControl>
                                                    <Combobox
                                                        multiple
                                                        autoHighlight
                                                        items={resourceTags.map(tag => tag.name)}
                                                        value={field.value}
                                                        onValueChange={field.onChange}
                                                    >
                                                        <ComboboxChips ref={tagsAnchor} className="w-full">
                                                            <ComboboxValue>
                                                                {(values) => (
                                                                    <Fragment>
                                                                        {values.map((value: string) => (
                                                                            <ComboboxChip key={value}>{value}</ComboboxChip>
                                                                        ))}
                                                                        <ComboboxChipsInput className='min-h-8' placeholder='Choose tags' />
                                                                    </Fragment>
                                                                )}
                                                            </ComboboxValue>
                                                        </ComboboxChips>
                                                        <ComboboxContent anchor={tagsAnchor}>
                                                            <ComboboxEmpty>No items found.</ComboboxEmpty>
                                                            <ComboboxList>
                                                                {(item) => (
                                                                    <ComboboxItem key={item} value={item}>
                                                                        {item}
                                                                    </ComboboxItem>
                                                                )}
                                                            </ComboboxList>
                                                        </ComboboxContent>
                                                    </Combobox>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name='subtitle'
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Subtitle</FormLabel>
                                                <FormControl>
                                                    <Textarea
                                                        className='resize-none field-sizing-fixed'
                                                        placeholder='Add a subtitle'
                                                        rows={6}
                                                        {...field}
                                                        value={field.value ?? ''}
                                                        onChange={e => field.onChange(e.target.value !== '' ? e.target.value : undefined)}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                <div className='flex flex-col space-y-4'>
                                    <FormField
                                        control={form.control}
                                        name='categoryIds'
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Categories</FormLabel>
                                                <FormControl>
                                                    <Combobox
                                                        multiple
                                                        autoHighlight
                                                        items={field.value.length > 0 ? resourceCategories.filter(category => field.value.includes(category.id) || (category.children && category.children.some(sub => field.value.includes(sub.id)))).flatMap(category => [category.id, ...(category.children || []).map(sub => sub.id)]) : resourceCategories.map(category => category.id)}
                                                        value={field.value}
                                                        onValueChange={field.onChange}
                                                    >
                                                        <ComboboxChips ref={categoriesAnchor} className="w-full">
                                                            <ComboboxValue>
                                                                {(values) => (
                                                                    <Fragment>
                                                                        {values.map((value: string) => (
                                                                            <ComboboxChip key={value}>{getCategoryName(value)}</ComboboxChip>
                                                                        ))}
                                                                        <ComboboxChipsInput className='min-h-10' placeholder='Select categories' />
                                                                    </Fragment>
                                                                )}
                                                            </ComboboxValue>
                                                        </ComboboxChips>
                                                        <ComboboxContent anchor={categoriesAnchor}>
                                                            <ComboboxEmpty>No items found.</ComboboxEmpty>
                                                            <ComboboxList>
                                                                {(item) => (
                                                                    <ComboboxItem key={item} value={item}>
                                                                        {getCategoryName(item)}
                                                                    </ComboboxItem>
                                                                )}
                                                            </ComboboxList>
                                                        </ComboboxContent>
                                                    </Combobox>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>
                            <FormField
                                control={form.control}
                                name='content'
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Content</FormLabel>
                                        <FormControl>
                                            <div className='min-h-125 z-50'>
                                                <RichTextEditor
                                                    value={field.value}
                                                    onEditorChange={(content) => field.onChange(content)}
                                                    initialValue='<p>Type...</p>'
                                                />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </form>
                    </Form>
                </div>
            </Main>
        </>
    )
}
