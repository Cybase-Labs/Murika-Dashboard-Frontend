import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Upload, X } from "lucide-react";
import { toast } from "sonner";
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
import {
    FileUpload,
    FileUploadDropzone,
    FileUploadTrigger,
    FileUploadList,
    FileUploadItem,
    FileUploadItemPreview,
    FileUploadItemMetadata,
    FileUploadItemProgress,
    FileUploadItemDelete,
    FileUploadProps,
    UploadedFileDTO,
} from "@/components/ui/file-upload";
import { Textarea } from '@/components/ui/textarea'
import React, { useState, Fragment, useEffect } from 'react'
import { useQueryClient } from "@tanstack/react-query";
import { getResourceById, updateResource } from '@/api/resources'
import { useResourceTags } from '@/context/resource-tags-provider'
import { RichTextEditor } from '@/components/editor'
import { getRouteApi } from '@tanstack/react-router'
import { useResourceCategories } from '@/context/resource-categories-provider'
import { getFileInfo, uploadFile } from '@/api/files'
import { EFileType } from '@/api/types/files'
import { filesBaseURL } from '@/api/client'

const formSchema = z.object({
    title: z.string().min(10, 'Title must be at least 10 characters long.'),
    subtitle: z.string().min(3, 'Subtitle must be at least 3 characters long.').optional(),
    content: z.string().min(20, 'Content must be at least 20 characters long.'),
    tags: z.array(z.string()),
    coverImage: z.array(
        z.object({
            id: z.uuid({ error: 'Invalid cover image.' }),
            originalName: z.string().min(1, 'Cover image original name is required.'),
            fileName: z.string().min(1, 'Cover image file name is required.'),
            fileSize: z.number().min(0, 'Cover image file size must be a positive number.'),
            mimeType: z.string().min(1, 'Cover image MIME type is required.'),
            url: z.string().min(1, 'Cover image URL is required.'),
        }, { error: 'Cover image is required.' }),
        { error: 'Cover image must be an array of files.' }).min(1, 'Cover image is required.'),
    categoryIds: z.array(z.uuid({ error: 'Invalid category' })).min(1, 'At least one category must be selected.'),
    attachedFiles: z.array(
        z.object({
            id: z.uuid({ error: 'Invalid attached file.' }),
            originalName: z.string().min(1, 'Attached file original name is required.'),
            fileName: z.string().min(1, 'Attached file file name is required.'),
            fileSize: z.number().min(0, 'Attached file file size must be a positive number.'),
            mimeType: z.string().min(1, 'Attached file MIME type is required.'),
            url: z.string().min(1, 'Attached file URL is required.'),
        }, { error: 'File attachment is required.' })
        , { error: 'Attachments must be an array of files.' }),
});

type FormType = z.infer<typeof formSchema>;

const route = getRouteApi("/_authenticated/content/resources/$resourceId/edit")

export function EditResourcePage() {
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
            categoryIds: [],
            coverImage: [],
            attachedFiles: [],
        },
    })
    const { resourceId } = route.useParams()
    const { resourceTags } = useResourceTags()
    const { resourceCategories } = useResourceCategories()


    useEffect(() => {
        if (resourceId) {
            getResourceById(resourceId)
                .then(async (response) => {
                    const resource = response.data
                    form.setValue('title', resource.title)
                    form.setValue('subtitle', resource.subtitle ?? undefined)
                    form.setValue('content', resource.content || '')
                    form.setValue('tags', resource.tags?.map(tag => tag.name) || [])
                    if (resource.coverImageId) {
                        const coverImageName = resource.coverImageUrl?.split("?")[0]?.split('/').pop() || 'cover-image'
                        form.setValue('coverImage', [{
                            id: resource.coverImageId,
                            originalName: coverImageName,
                            fileName: coverImageName,
                            fileSize: 0,
                            mimeType: 'image/' + coverImageName?.split('.')?.pop() || 'png',
                            url: `${filesBaseURL}/v1/files/stream/id/${resource.coverImageId}`,
                        }])
                        const file = await getFileInfo(resource.coverImageId)
                        if (file) {
                            form.setValue('coverImage', [{
                                id: resource.coverImageId,
                                originalName: file.originalName,
                                fileName: file.filename,
                                fileSize: file.fileSize,
                                mimeType: file.mimeType,
                                url: `${filesBaseURL}/v1/files/stream/id/${resource.coverImageId}`,
                            }])
                        } else {
                            console.error("Error retrieving cover image file");
                            form.resetField('coverImage', { defaultValue: [] })
                        }
                    }
                    if (resource.categories !== null && resource.categories.length > 0) {
                        form.setValue('categoryIds', resource.categories.map(category => category.id))
                    }
                    if (resource.attachments !== null && resource.attachments.length > 0) {
                        form.setValue('attachedFiles', resource.attachments.map(attachment => ({
                            id: attachment.fileId,
                            originalName: attachment.fileName,
                            fileName: attachment.fileName,
                            fileSize: 0,
                            mimeType: 'application/octet-stream',
                            url: `${filesBaseURL}/v1/files/stream/id/${attachment.fileId}`,
                        })))
                        const attachedFiles = await Promise.all(resource.attachments.map(async (attachment) => {
                            const file = await getFileInfo(attachment.fileId)
                            if (file) {
                                return {
                                    id: attachment.fileId,
                                    originalName: attachment.fileName,
                                    fileName: attachment.fileName,
                                    fileSize: file.fileSize,
                                    mimeType: file.mimeType,
                                    url: `${filesBaseURL}/v1/files/stream/id/${attachment.fileId}`,
                                }
                            } else {
                                console.error(`Error retrieving attached file with id ${attachment.fileId}`);
                                return null;
                            }
                        }))
                        form.setValue('attachedFiles', attachedFiles.filter((file): file is NonNullable<typeof file> => file !== null))
                    }
                })
                .catch((error) => {
                    console.error('Error fetching resource:', error)
                    toast.error('Failed to load resource. Please try again.')
                    navigate({ href: '/content/resources', replace: true })
                })
        }
    }, [resourceId])

    const onSubmit = (values: FormType) => {
        setSubmitting(true)
        updateResource(resourceId, {
            title: values.title,
            subtitle: values.subtitle && values.subtitle.trim() !== '' ? values.subtitle : undefined,
            content: values.content,
            tags: values.tags,
            coverImageId: values.coverImage.length > 0 ? values.coverImage[0].id : undefined,
            categoryIds: values.categoryIds,
            fileAttachmentIds: values.attachedFiles.map(file => file.id),
        })
            .then(async () => {
                form.reset()
                await queryClient.invalidateQueries({
                    queryKey: ['data', 'resources'],
                    refetchType: 'all',
                })
                navigate({ href: `/content/resources/${resourceId}`, replace: true })
            })
            .catch((error) => {
                console.error('Error updating resource:', error)
            })
            .finally(() => {
                setSubmitting(false)
            })
    }

    const getCategoryName = (id: string) => {
        const category = resourceCategories.flatMap(category => [category, ...(category.children || [])]).find(category => category.id === id);
        return category ? category.name : id;
    }

    const onUploadCoverImage: NonNullable<FileUploadProps["onUpload"]> = React.useCallback(
        async (files, { onProgress, onSuccess, onError }) => {
            try {
                // Process each file individually
                const uploadPromises = files.map(async (rawFile) => {
                    try {
                        onProgress(rawFile, 10);
                        const uploadedFile = await uploadFile(rawFile.file!, EFileType.OTHER);
                        onProgress(rawFile, 100);
                        form.setValue('coverImage', [{
                            id: uploadedFile.id,
                            originalName: uploadedFile.originalName,
                            fileName: uploadedFile.filename,
                            fileSize: uploadedFile.fileSize,
                            mimeType: uploadedFile.mimeType,
                            url: `${filesBaseURL}/v1/files/stream/id/${uploadedFile.id}`,
                        }]);
                        onSuccess(rawFile);
                    } catch (error) {
                        onError(
                            rawFile,
                            error instanceof Error ? error : new Error("Upload failed"),
                        );
                    }
                });

                // Wait for all uploads to complete
                await Promise.all(uploadPromises);
            } catch (error) {
                // This handles any error that might occur outside the individual upload processes
                console.error("Unexpected error during upload:", error);
            }
        },
        [],
    );

    const onUploadAttachments: NonNullable<FileUploadProps["onUpload"]> = React.useCallback(
        async (files, { onProgress, onSuccess, onError }) => {
            try {
                // Process each file individually
                const uploadPromises = files.map(async (rawFile) => {
                    try {
                        onProgress(rawFile, 30);
                        const uploadedFile = await uploadFile(rawFile.file!, EFileType.OTHER);
                        onProgress(rawFile, 100);

                        const currentFiles = form.getValues('attachedFiles');
                        const updatedFiles = currentFiles.map(existingFile => {
                            if (existingFile.id === rawFile.id) {
                                return {
                                    id: uploadedFile.id,
                                    originalName: uploadedFile.originalName,
                                    fileName: uploadedFile.filename,
                                    fileSize: uploadedFile.fileSize,
                                    mimeType: uploadedFile.mimeType,
                                    url: `${filesBaseURL}/v1/files/stream/id/${uploadedFile.id}`,
                                    file: rawFile.file,
                                };
                            }
                            return existingFile;
                        });
                        form.setValue('attachedFiles', updatedFiles, { shouldValidate: true });

                        onSuccess(rawFile);
                    } catch (error) {
                        onError(
                            rawFile,
                            error instanceof Error ? error : new Error("Upload failed"),
                        );
                    }
                });

                // Wait for all uploads to complete
                await Promise.all(uploadPromises);
            } catch (error) {
                // This handles any error that might occur outside the individual upload processes
                console.error("Unexpected error during upload:", error);
            }
        },
        [],
    );

    const onFileReject = React.useCallback((file: UploadedFileDTO, message: string) => {
        toast(message, {
            description: `"File ${file.originalName}" has been rejected`,
        });
    }, []);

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
                        <Button type='button' variant='outline' onClick={() => navigate({ href: '/content/resources' })}>
                            Go Back
                        </Button>
                        <Button type='submit' form='add-resource-form' disabled={submitting}>
                            Submit
                        </Button>
                    </div>
                </div>
                <div className='pb-6'>
                    <Form {...form}>
                        <form
                            id='add-resource-form'
                            onSubmit={form.handleSubmit(onSubmit)}
                            className='space-y-4 w-full h-full overflow-y-auto px-2'
                        >
                            <div className='flex flex-col md:flex-row justify-between gap-y-4 w-full'>
                                <div className='w-[calc(50%-1%)] max-w-[calc(50%-1%)] min-w-[calc(50%-1%)] flex flex-col space-y-4'>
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
                                <div className='w-[calc(50%-1%)] max-w-[calc(50%-1%)] min-w-[calc(50%-1%)] flex flex-col space-y-4'>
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
                                    <FormField
                                        control={form.control}
                                        name='coverImage'
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Cover Image</FormLabel>
                                                <FormControl>
                                                    <FileUpload
                                                        value={field.value}
                                                        onValueChange={(value) => form.setValue('coverImage', value)}
                                                        onUpload={onUploadCoverImage}
                                                        onFileReject={onFileReject}
                                                        maxFiles={1}
                                                        className="w-full **:max-w-full overflow-hidden"
                                                        accept="image/jpeg, image/png, image/jpg, image/webp"
                                                        multiple>
                                                        <FileUploadDropzone>
                                                            <div className="flex flex-col items-center gap-1 text-center">
                                                                <div className="flex items-center justify-center rounded-full border p-2.5">
                                                                    <Upload className="size-6 text-muted-foreground" />
                                                                </div>
                                                                <p className="font-medium text-sm">Drag & drop files here</p>
                                                                <p className="text-muted-foreground text-xs">
                                                                    Or click to browse (max 1 file, 5MB)
                                                                </p>
                                                            </div>
                                                            <FileUploadTrigger asChild>
                                                                <Button variant="outline" size="sm" className="mt-2 w-fit">
                                                                    Browse files
                                                                </Button>
                                                            </FileUploadTrigger>
                                                        </FileUploadDropzone>
                                                        <FileUploadList>
                                                            {field.value?.map((file, index) => (
                                                                <FileUploadItem key={index} value={file}>
                                                                    <div className="w-full flex items-center justify-between gap-2">
                                                                        <FileUploadItemPreview />
                                                                        <FileUploadItemMetadata className='min-w-8/12 max-w-8/12' />
                                                                        <FileUploadItemDelete asChild>
                                                                            <Button variant="ghost" size="icon" className="size-7">
                                                                                <X />
                                                                            </Button>
                                                                        </FileUploadItemDelete>
                                                                    </div>
                                                                    <FileUploadItemProgress />
                                                                </FileUploadItem>
                                                            ))}
                                                        </FileUploadList>
                                                    </FileUpload>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>
                            <FormField
                                control={form.control}
                                name='attachedFiles'
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Attachments</FormLabel>
                                        <FormControl>
                                            <FileUpload
                                                value={field.value}
                                                onValueChange={(value) => {
                                                    console.log("Attachments changed:", value);
                                                    form.setValue('attachedFiles', value)
                                                }}
                                                onUpload={onUploadAttachments}
                                                onFileReject={onFileReject}
                                                maxFiles={10}
                                                className="w-full"
                                                accept="application/pdf, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document, text/plain, image/jpeg, image/png, image/webp"
                                                multiple>
                                                <FileUploadDropzone>
                                                    <div className="flex flex-col items-center gap-1 text-center">
                                                        <div className="flex items-center justify-center rounded-full border p-2.5">
                                                            <Upload className="size-6 text-muted-foreground" />
                                                        </div>
                                                        <p className="font-medium text-sm">Drag & drop files here</p>
                                                        <p className="text-muted-foreground text-xs">
                                                            Or click to browse (max 10 file, 5MB each)
                                                        </p>
                                                    </div>
                                                    <FileUploadTrigger asChild>
                                                        <Button variant="outline" size="sm" className="mt-2 w-fit">
                                                            Browse files
                                                        </Button>
                                                    </FileUploadTrigger>
                                                </FileUploadDropzone>
                                                <FileUploadList>
                                                    {field.value?.map((file, index) => (
                                                        <FileUploadItem key={index} value={file}>
                                                            <div className="w-full flex items-center justify-between gap-2">
                                                                <FileUploadItemPreview />
                                                                <FileUploadItemMetadata className='min-w-8/12 max-w-8/12' />
                                                                <FileUploadItemDelete asChild>
                                                                    <Button variant="ghost" size="icon" className="size-7">
                                                                        <X />
                                                                    </Button>
                                                                </FileUploadItemDelete>
                                                            </div>
                                                            <FileUploadItemProgress />
                                                        </FileUploadItem>
                                                    ))}
                                                </FileUploadList>
                                            </FileUpload>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name='content'
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Content</FormLabel>
                                        <FormControl>
                                            <div className='min-h-170 z-50'>
                                                <RichTextEditor
                                                    value={field.value}
                                                    onEditorChange={(content) => field.onChange(content)}
                                                    initialValue={undefined}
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
