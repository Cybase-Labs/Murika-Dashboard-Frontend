import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import React, { useEffect, useMemo, useState } from 'react'
import { getResourceById } from '@/api/resources'
import { getRouteApi } from '@tanstack/react-router'
import { ResourceDTO } from '@/api/types/resources'
import { FileIcon, ImageIcon, LoaderIcon, UserIcon } from 'lucide-react'
import { formatDate } from 'date-fns'
import { filesBaseURL } from '@/api/client'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { sanitizeHtml } from '@/lib/sanitize-html'

const route = getRouteApi('/_authenticated/content/resources/$resourceId/')

type LinkPreview = {
    url: string
    title: string
    description?: string
    siteName: string
    image?: string
    hasRichPreview: boolean
}

const getHostName = (url: string) => {
    try {
        return new URL(url).hostname.replace(/^www\./, '')
    } catch {
        return url
    }
}

const buildFallbackPreview = (url: string): LinkPreview => ({
    url,
    title: url,
    siteName: getHostName(url),
    hasRichPreview: false,
})

const parseLinksFromHtml = (rawHtml: string): string[] => {
    if (!rawHtml || typeof window === 'undefined') return []

    const parser = new DOMParser()
    const doc = parser.parseFromString(rawHtml, 'text/html')
    const links = Array.from(doc.querySelectorAll('a[href]'))
        .map((anchor) => anchor.getAttribute('href')?.trim() ?? '')
        .filter((href) => /^https?:\/\//i.test(href))

    return Array.from(new Set(links))
}

const escapeHtml = (value: string): string =>
    value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')

async function fetchLinkPreview(url: string): Promise<LinkPreview> {
    try {
        const endpoint = `https://noembed.com/embed?url=${encodeURIComponent(url)}`
        const response = await fetch(endpoint)

        if (!response.ok) {
            return buildFallbackPreview(url)
        }

        const payload = (await response.json()) as {
            title?: string
            provider_name?: string
            author_name?: string
            thumbnail_url?: string
            error?: string
        }

        if (payload.error) {
            return buildFallbackPreview(url)
        }

        const title = payload.title?.trim() || url
        const siteName = payload.provider_name?.trim() || payload.author_name?.trim() || getHostName(url)

        return {
            url,
            title,
            siteName,
            image: payload.thumbnail_url,
            description: undefined,
            hasRichPreview: !!payload.title || !!payload.thumbnail_url || !!payload.provider_name,
        }
    } catch {
        return buildFallbackPreview(url)
    }
}

const ArticleContent = ({ html }: { html: string }) => {
    const safeHtml = useMemo(() => sanitizeHtml(html), [html])
    const links = useMemo(() => parseLinksFromHtml(safeHtml), [safeHtml])
    const [previewMap, setPreviewMap] = useState<Record<string, LinkPreview>>({})

    useEffect(() => {
        if (!links.length) {
            setPreviewMap({})
            return
        }

        let cancelled = false

        Promise.all(links.map((link) => fetchLinkPreview(link))).then((results) => {
            if (!cancelled) {
                setPreviewMap(
                    results.reduce<Record<string, LinkPreview>>((acc, preview) => {
                        acc[preview.url] = preview
                        return acc
                    }, {})
                )
            }
        })

        return () => {
            cancelled = true
        }
    }, [links])

    const articleHtmlWithInlinePreviews = useMemo(() => {
        if (!safeHtml || typeof window === 'undefined') return safeHtml

        const parser = new DOMParser()
        const doc = parser.parseFromString(safeHtml, 'text/html')

        doc.querySelectorAll('a[href]').forEach((anchor) => {
            const href = anchor.getAttribute('href')?.trim() ?? ''

            if (!/^https?:\/\//i.test(href)) return

            const preview = previewMap[href]

            if (!preview || !preview.hasRichPreview) return

            const card = doc.createElement('div')
            card.className = 'not-prose my-3 rounded-md border bg-card p-3'

            card.innerHTML = `
                <a href="${escapeHtml(preview.url)}" target="_blank" rel="noopener noreferrer" class="block no-underline">
                    <div style="display:flex;align-items:flex-start;gap:12px;">
                        ${preview.image ? `<img src="${escapeHtml(preview.image)}" alt="${escapeHtml(preview.title)}" style="width:64px;height:64px;object-fit:cover;border-radius:6px;" loading="lazy" />` : ''}
                        <div style="min-width:0;flex:1;">
                            <p style="margin:0;font-size:14px;font-weight:600;line-height:1.3;color:inherit;">${escapeHtml(preview.title)}</p>
                            <p style="margin:4px 0 0 0;font-size:12px;opacity:0.8;">${escapeHtml(preview.siteName)}</p>
                        </div>
                    </div>
                </a>
            `

            anchor.parentNode?.insertBefore(card, anchor)
            anchor.remove()
        })

        return doc.body.innerHTML
    }, [safeHtml, previewMap])

    return (
        <div className='space-y-6'>
            <div
                className='prose dark:prose-invert lg:max-w-11/12 mx-auto [&_a]:font-medium [&_a]:text-sky-700 [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-sky-500 dark:[&_a]:text-sky-300 dark:[&_a:hover]:text-sky-200'
                dangerouslySetInnerHTML={{ __html: articleHtmlWithInlinePreviews }}
            />
        </div>
    )
}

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
                })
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
                    <div className='flex flex-row items-center justify-end gap-3 p-4 md:p-6'>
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
                    <div className='min-h-70 flex flex-col items-center justify-center'>
                        <LoaderIcon className='animate-spin' size={24} />
                    </div>
                ) : resource ? (
                    <div className='flex flex-col gap-6'>
                        <div className='grid grid-cols-1 gap-8 md:grid-cols-2'>
                            <div className='flex flex-col gap-6'>
                                <h1 className='text-2xl font-semibold tracking-tight uppercase'>
                                    {resource.title}
                                </h1>
                                {resource.subtitle && <h2 className='text-md text-gray-900 dark:text-gray-300'>
                                    {resource.subtitle}
                                </h2>}
                                <div className='flex flex-row items-center justify-start gap-x-4'>
                                    <div className='flex h-16 w-16 items-center justify-center rounded-full bg-gray-200'>
                                        <UserIcon className='text-gray-500' size={34} />
                                    </div>
                                    <div>
                                        <p className='text-sm font-medium text-gray-900 dark:text-gray-300'>Written by Murika Team</p>
                                        <p className='text-sm text-gray-500'>{formatDate(resource.publishedAt ?? resource.createdAt, 'MMMM d, yyyy')}</p>
                                    </div>
                                </div>
                                <div>
                                    <h3 className='text-md mb-2 font-semibold text-gray-900 dark:text-gray-300'>Attachments</h3>
                                    {resource.attachments?.length > 0 ? (
                                        <div className='flex flex-col gap-2'>
                                            {resource.attachments.map((attachment) => (
                                                <a
                                                    download={attachment.fileName}
                                                    key={attachment.id}
                                                    href={`${filesBaseURL}/v1/files/stream/id/${attachment.fileId}`}
                                                    className='flex flex-row items-center justify-between rounded-md border bg-muted p-4 transition hover:bg-gray-100 dark:hover:bg-gray-700'
                                                >
                                                    <div className='flex flex-row items-center gap-x-4'>
                                                        <div className='flex h-12 w-12 items-center justify-center rounded-full bg-gray-200'>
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
                                <Avatar className='min-h-120! w-full overflow-hidden rounded-md border object-cover'>
                                    <AvatarImage src={`${filesBaseURL}/v1/files/stream/id/${resource.coverImageId || ''}`} alt={resource.title} className='h-full w-full object-cover' />
                                    <AvatarFallback className='min-h-full min-w-full'>
                                        <div className='flex h-full w-full items-center justify-center rounded-md bg-gray-100 object-cover dark:bg-gray-800'>
                                            <ImageIcon className='h-1/3 w-1/3 text-gray-200' />
                                        </div>
                                    </AvatarFallback>
                                </Avatar>
                            </div>
                        </div>
                        <ArticleContent html={resource.content ?? ''} />
                        <div>
                            <h3 className='text-md mb-2 font-semibold uppercase text-gray-900 dark:text-gray-300'>Resource details</h3>
                            <div className='w-full rounded-md border p-4'>
                                {resource.categories?.length > 0 && (
                                    <div className='mb-4'>
                                        <h4 className='mb-2 font-medium'>Categories</h4>
                                        {resource.categories.map((category) => <Badge key={category.id} variant='outline' className='mr-2 text-sm'>{category.name}</Badge>)}
                                    </div>
                                )}
                                {resource.tags?.length > 0 && (
                                    <div>
                                        <h4 className='mb-2 font-medium'>Tags</h4>
                                        {resource.tags.map((tag) => <Badge key={tag.id} variant='outline' className='mr-2 text-sm'>{tag.name}</Badge>)}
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
