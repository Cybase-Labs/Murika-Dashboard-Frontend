import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { contactListApi } from '@/api/contact-list'
import { ensureDefaultAudience } from '@/api/default-audience'

export const MARKETING_TAGS_QUERY_KEY = ['marketing', 'tags'] as const

export function useMarketingTags(audienceId?: string, enabled = true) {
  return useQuery({
    queryKey: MARKETING_TAGS_QUERY_KEY,
    queryFn: ({ signal }) => contactListApi.tags(signal),
    select: (tags) =>
      audienceId
        ? tags.filter((tag) => !tag.audienceId || tag.audienceId === audienceId)
        : tags,
    enabled,
    retry: false,
  })
}

export function useAudienceSelection() {
  const audiences = useQuery({
    queryKey: ['contact-list', 'audiences'],
    queryFn: async () => {
      const audience = await ensureDefaultAudience()
      return [{ id: audience.id, name: audience.name }]
    },
    retry: false,
  })
  const options = audiences.data ?? []
  const audienceId = options[0]?.id ?? ''

  function selectAudience(id: string) {
    // The marketing workspace intentionally uses one canonical audience.
    // Keep the function for existing consumers that reset local page state.
    void id
  }

  return { audiences, options, audienceId, selectAudience }
}

export function useContactList(
  search: string,
  archived: 'ACTIVE' | 'ARCHIVED' = 'ACTIVE',
  page = 1,
  limit = 50
) {
  const { audiences, options, audienceId, selectAudience } =
    useAudienceSelection()
  const [debouncedSearch, setDebouncedSearch] = useState(search)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])
  const contacts = useQuery({
    queryKey: [
      'contact-list',
      audienceId,
      'contacts',
      debouncedSearch,
      archived,
      page,
      limit,
    ],
    queryFn: ({ signal }) =>
      contactListApi.contactsPage(
        audienceId,
        debouncedSearch,
        page,
        limit,
        signal,
        archived
      ),
    enabled: !!audienceId,
    retry: false,
    refetchOnMount: 'always',
  })
  const stats = useQuery({
    queryKey: ['contact-list', audienceId, 'stats'],
    queryFn: ({ signal }) => contactListApi.stats(audienceId, signal),
    enabled: !!audienceId,
    retry: false,
    refetchOnMount: 'always',
  })
  return {
    audiences,
    options,
    audienceId,
    selectAudience,
    contacts,
    stats,
    searching: search !== debouncedSearch,
  }
}
