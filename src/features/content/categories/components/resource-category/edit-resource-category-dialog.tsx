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
import { useState, useEffect } from 'react'
import { useQueryClient } from "@tanstack/react-query"
import { ResourceCategoryDTO } from "@/api/types/resources"
import { updateResourceCategory } from '@/api/resources'
import { Upload, X } from "lucide-react"
import { toast } from "sonner"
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
import React from 'react'
import { getFileInfo, uploadFile } from '@/api/files'
import { EFileType } from '@/api/types/files'
import { filesBaseURL } from '@/api/client'

const formSchema = z.object({
    name: z.string().min(2, 'Category name must be at least 2 characters long.').optional(),
    description: z.string().min(3, 'Category description must be at least 3 characters long.').optional(),
    iconFile: z.array(
        z.object({
            id: z.uuid({ error: 'Invalid icon image.' }),
            originalName: z.string().min(1, 'Icon image original name is required.'),
            fileName: z.string().min(1, 'Icon image file name is required.'),
            fileSize: z.number().min(0, 'Icon image file size must be a positive number.'),
            mimeType: z.string().min(1, 'Icon image MIME type is required.'),
            url: z.string().min(1, 'Icon image URL is required.'),
        }, { error: 'Icon image is required.' }),
        { error: 'Icon image must be a list of files.' }),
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
            iconFile: [],
            parentId: currentRow.parentId || undefined,
        },
    })

    useEffect(() => {
        if (currentRow.iconFileId) {
            (async () => {
                form.setValue('iconFile', [{
                    id: currentRow.iconFileId!,
                    originalName: currentRow.iconFileName || '',
                    fileName: currentRow.iconFileName || '',
                    fileSize: 0,
                    mimeType: 'image/' + currentRow.iconFileName?.split('.')?.pop() || 'png',
                    url: `${filesBaseURL}/v1/files/stream/id/${currentRow.iconFileId}`,
                }])
                const file = await getFileInfo(currentRow.iconFileId!)
                if (file) {
                    form.setValue('iconFile', [{
                        id: currentRow.iconFileId!,
                        originalName: file.originalName,
                        fileName: file.filename,
                        fileSize: file.fileSize,
                        mimeType: file.mimeType,
                        url: `${filesBaseURL}/v1/files/stream/id/${file.id}`,
                    }])
                } else {
                    console.error("Error retrieving icon file");
                    form.resetField('iconFile', { defaultValue: [] })
                }
            })()
        }
    }, [currentRow.iconFileId, currentRow.iconFileName])

    const onSubmit = (values: FormType) => {
        updateResourceCategory(
            currentRow.id,
            {
                name: values.name && values.name.trim() !== '' ? values.name : undefined,
                description: values.description && values.description.trim() !== '' ? values.description : undefined,
                iconFileId: values.iconFile && values.iconFile.length > 0 ? values.iconFile[0].id : undefined,
                parentId: values.parentId && values.parentId.trim() !== '' ? values.parentId : undefined,
            })
            .then(async () => {
                form.reset()
                await queryClient.invalidateQueries({
                    queryKey: ['data', 'resource-categories'],
                    refetchType: 'all',
                })
                onOpenChange(false)
            })
            .catch((error) => {
                console.error('Error updating category:', error)
            })
            .finally(() => {
                setSubmitting(false)
            })
    }

    const onUploadIcon: NonNullable<FileUploadProps["onUpload"]> = React.useCallback(
        async (files, { onProgress, onSuccess, onError }) => {
            try {
                // Process each file individually
                const uploadPromises = files.map(async (rawFile) => {
                    try {
                        onProgress(rawFile, 10);
                        const uploadedFile = await uploadFile(rawFile.file!, EFileType.OTHER);
                        onProgress(rawFile, 100);
                        form.setValue('iconFile', [{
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

    const onFileReject = React.useCallback((file: UploadedFileDTO, message: string) => {
        toast(message, {
            description: `"File ${file.originalName}" has been rejected`,
        });
    }, []);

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
                        <FormField
                            control={form.control}
                            name='iconFile'
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Image</FormLabel>
                                    <FormControl>
                                        <FileUpload
                                            value={field.value}
                                            onValueChange={(value) => form.setValue('iconFile', value)}
                                            onUpload={onUploadIcon}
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