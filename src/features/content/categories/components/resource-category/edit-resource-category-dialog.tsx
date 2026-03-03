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
} from "@/components/ui/file-upload";
import React from 'react'
import { deleteFile, uploadFile } from '@/api/files'
import { EFileType } from '@/api/types/files'

const formSchema = z.object({
    name: z.string().min(2, 'Category name must be at least 2 characters long.').optional(),
    description: z.string().min(3, 'Category description must be at least 3 characters long.').optional(),
    iconFileId: z.uuid({ error: 'Invalid Icon image.' }).optional(),
    iconFile: z.array(z.instanceof(File)).min(1, 'Icon file is required.').optional(),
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
            iconFile: undefined,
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

    const onUploadIcon: NonNullable<FileUploadProps["onUpload"]> = React.useCallback(
        async (files, { onProgress, onSuccess, onError }) => {
            const acceptedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
            try {
                if (files.length > 1) {
                    onError(files[0], new Error('Only one icon is allowed.'));
                    return;
                }
                // Validate file types
                for (const file of files) {
                    if (!acceptedTypes.includes(file.type)) {
                        onError(file, new Error('Invalid file type. Only JPEG, PNG, GIF, and WEBP are allowed.'));
                        return;
                    }
                }
                // Process each file individually
                const uploadPromises = files.map(async (file) => {
                    try {
                        onProgress(file, 10);
                        const uploadedFile = await uploadFile(file, EFileType.OTHER);
                        onProgress(file, 100);
                        try {
                            const previousIconFileId = form.getValues('iconFileId');
                            if (previousIconFileId && previousIconFileId !== uploadedFile.id) {
                                await deleteFile(previousIconFileId);
                            }
                        } catch (error) {
                            console.error("Error deleting previous icon file:", error);
                        }
                        form.setValue('iconFileId', uploadedFile.id);
                        onSuccess(file);
                    } catch (error) {
                        onError(
                            file,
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

    const onFileReject = React.useCallback((file: File, message: string) => {
        toast(message, {
            description: `"${file.name.length > 20 ? `${file.name.slice(0, 20)}...` : file.name}" has been rejected`,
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
                                    <FormLabel>Icon Image</FormLabel>
                                    <FormControl>
                                        <FileUpload
                                            value={field.value}
                                            onValueChange={field.onChange}
                                            onUpload={onUploadIcon}
                                            onFileReject={onFileReject}
                                            maxFiles={1}
                                            className="w-full"
                                            multiple
                                        >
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
                                                    <FileUploadItem key={index} value={file} className="flex-col">
                                                        <div className="flex w-full items-center gap-2">
                                                            <FileUploadItemPreview />
                                                            <FileUploadItemMetadata />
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