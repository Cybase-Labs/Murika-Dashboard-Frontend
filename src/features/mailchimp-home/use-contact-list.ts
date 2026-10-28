import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { contactListApi } from '@/api/contact-list'

export function useAudienceSelection() {
  const [selectedId, setSelectedId] = useState(() => {
    try {
      return sessionStorage.getItem('murika-contact-audience') || ''
    } catch {
      return ''
    }
  })
  const audiences = useQuery({
    queryKey: ['contact-list', 'audiences'],
    queryFn: ({ signal }) => contactListApi.audiences(signal),
    retry: false,
  })
  const options = audiences.data ?? []
  const audienceId = options.some((item) => item.id === selectedId)
    ? selectedId
    : options.length === 1
      ? options[0].id
      : ''

  function selectAudience(id: string) {
    setSelectedId(id)
    try {
      sessionStorage.setItem('murika-contact-audience', id)
    } catch {
      /* Selection remains available in this session. */
    }
  }

  return { audiences, options, audienceId, selectAudience }
}

export function useContactList(
  search: string,
  archived: 'ACTIVE' | 'ARCHIVED' = 'ACTIVE'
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
    ],
    queryFn: ({ signal }) =>
      contactListApi.contacts(audienceId, debouncedSearch, signal, archived),
    enabled: !!audienceId,
    retry: false,
  })
  const stats = useQuery({
    queryKey: ['contact-list', audienceId, 'stats'],
    queryFn: ({ signal }) => contactListApi.stats(audienceId, signal),
    enabled: !!audienceId,
    retry: false,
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
