import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { toast } from "sonner";
import { Button } from '@/components/ui/button'
import React, { useEffect } from 'react'
import { getResourceById } from '@/api/resources'
import { getRouteApi } from '@tanstack/react-router'
import { ResourceDTO } from '@/api/types/resources'
import { FileIcon, ImageIcon, LoaderIcon, UserIcon } from 'lucide-react'
import { formatDate } from 'date-fns'
import { filesBaseURL } from '@/api/client'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

const route = getRouteApi("/_authenticated/content/resources/$resourceId/")

export function ViewResourcePage() {
    const navigate = route.useNavigate()
    const { resourceId } = route.useParams()
    const [loading, setLoading] = React.useState(true)
    const [resource, setResource] = React.useState<ResourceDTO | null>(null)


    useEffect(() => {
        if (resourceId) {
            getResourceById(resourceId)
                .then(async (response) => {
                    const resource = response.data
                    setResource(resource)
                })
                .catch((error) => {
                    console.error('Error fetching resource:', error)
                    toast.error('Failed to load resource. Please try again.')
                    navigate({ href: '/content/resources', replace: true })
                }).finally(() => {
                    setLoading(false)
                });
        }
    }, [resourceId])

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
                        {resource && <h1 className='text-sm font-semibold tracking-tight'>{formatDate(resource.createdAt, 'MMMM d, yyyy')}</h1>}
                    </div>
                    <div className='flex flex-row justify-end items-center gap-3 p-4 md:p-6'>
                        <Button type='button' variant='outline' onClick={() => navigate({ href: '/content/resources' })}>
                            Go Back
                        </Button>
                        {resource && (
                            <Button type='button' onClick={() => navigate({ href: 'edit' })}>
                                Edit
                            </Button>
                        )}
                    </div>
                </div>
                {loading ? (
                    <div className='min-h-70 flex flex-col justify-center items-center'>
                        <LoaderIcon className='animate-spin' size={24} />
                    </div>
                ) : resource ? (
                    <div className='flex flex-col gap-6'>
                        <div className='grid grid-cols-1 md:grid-cols-2 gap-8'>
                            <div className='flex flex-col gap-6'>
                                <h1 className='text-2xl font-semibold tracking-tight uppercase'>
                                    {resource.title}
                                </h1>
                                {resource.subtitle && <h2 className='text-md text-gray-900 dark:text-gray-300'>
                                    {resource.subtitle}
                                </h2>}
                                <div className='flex flex-row items-center justify-start gap-x-4'>
                                    <div className='flex justify-center items-center bg-gray-200 rounded-full w-16 h-16'>
                                        <UserIcon className='text-gray-500' size={34} />
                                    </div>
                                    <div>
                                        <p className='text-sm font-medium text-gray-900 dark:text-gray-300'>Written by Murika Team</p>
                                        <p className='text-sm text-gray-500'>{formatDate(resource.publishedAt ?? resource.createdAt, 'MMMM d, yyyy')}</p>
                                    </div>
                                </div>
                                <div>
                                    <h3 className='text-md font-semibold text-gray-900 dark:text-gray-300 mb-2'>Attachments</h3>
                                    {resource.attachments?.length > 0 ? (
                                        <div className='flex flex-col gap-2'>
                                            {resource.attachments.map(attachment => (
                                                <a download={attachment.fileName} key={attachment.id} href={`${filesBaseURL}/v1/files/stream/id/${attachment.fileId}`} className='flex flex-row items-center justify-between p-4 border rounded-md bg-muted hover:bg-gray-100 dark:hover:bg-gray-700 transition'>
                                                    <div className='flex flex-row items-center gap-x-4'>
                                                        <div className='flex justify-center items-center bg-gray-200 rounded-full w-12 h-12'>
                                                            <FileIcon className='text-gray-500' size={24} />
                                                        </div>
                                                        <p className='text-sm font-medium text-gray-900 dark:text-gray-300'>{attachment.fileName}</p>
                                                    </div>
                                                    <Button variant='default' size='sm'>View</Button>
                                                </a>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className='text-sm text-gray-500'>No attachments available.</p>
                                    )}
                                </div>
                            </div>
                            <div>
                                <Avatar className='object-cover w-full min-h-120! rounded-md overflow-hidden border'>
                                    <AvatarImage src={`${filesBaseURL}/v1/files/stream/id/${resource.coverImageId || ''}`} alt={resource.title} className='object-cover w-full h-full' />
                                    <AvatarFallback className='min-w-full min-h-full'>
                                        <div className='object-cover w-full h-full bg-gray-100 dark:bg-gray-800 rounded-md flex justify-center items-center'>
                                            <ImageIcon className='text-gray-200 w-1/3 h-1/3' />
                                        </div>
                                    </AvatarFallback>
                                </Avatar>
                            </div>
                        </div>
                        <div className='prose dark:prose-invert lg:max-w-11/12 my-6 mx-auto' dangerouslySetInnerHTML={{ __html: resource.content ?? '' }} />
                        <div className=''>
                            <h3 className='text-md font-semibold text-gray-900 dark:text-gray-300 mb-2 uppercase'>Resource details</h3>
                            <div className='w-full border rounded-md p-4'>
                                {resource.categories?.length > 0 && (
                                    <div className='mb-4'>
                                        <h4 className='font-medium mb-2'>Categories</h4>
                                        {resource.categories.map(category => <Badge key={category.id} variant='outline' className='text-sm mr-2'>{category.name}</Badge>)}
                                    </div>
                                )}
                                {resource.tags?.length > 0 && (
                                    <div>
                                        <h4 className='font-medium mb-2'>Tags</h4>
                                        {resource.tags.map(tag => <Badge key={tag.id} variant='outline' className='text-sm mr-2'>{tag.name}</Badge>)}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div>Resource not found.</div>
                )}
            </Main>
        </>
    )
}
