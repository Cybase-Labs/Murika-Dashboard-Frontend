import { useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export type FilterOption = {
  value: string
  label: string
  description?: string
}
export function ContactFilter({
  label,
  options,
  selected,
  onChange,
  searchable = true,
  heading,
  footer,
  onManage,
}: {
  label: string
  options: FilterOption[]
  selected: string[]
  onChange: (values: string[]) => void
  searchable?: boolean
  heading?: string
  footer?: string
  onManage?: () => void
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const visible = options.filter((option) =>
    option.label.toLowerCase().includes(query.toLowerCase())
  )
  return (
    <Popover
      open={open}
      onOpenChange={(value) => {
        setOpen(value)
        if (!value) setQuery('')
      }}
    >
      <PopoverTrigger asChild>
        <button type='button' className='mc-button mc-contact-filter-trigger'>
          {label}
          {selected.length > 0 && (
            <span className='mc-filter-count'>{selected.length}</span>
          )}
          <ChevronDown size={17} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align='start'
        sideOffset={12}
        className='mc-contact-filter-popover'
      >
        {searchable && (
          <label className='mc-filter-search'>
            <Search size={24} />
            <input
              aria-label={`Search ${label.toLowerCase()}`}
              placeholder='Search'
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        )}
        <div className='mc-filter-options'>
          {heading && <p className='mc-filter-heading'>{heading}</p>}
          {visible.map((option) => (
            <label className='mc-filter-option' key={option.value}>
              <input
                type='checkbox'
                checked={selected.includes(option.value)}
                onChange={() =>
                  onChange(
                    selected.includes(option.value)
                      ? selected.filter((value) => value !== option.value)
                      : [...selected, option.value]
                  )
                }
              />
              <span>
                {option.label}
                {option.description && <small>{option.description}</small>}
              </span>
            </label>
          ))}
          {!visible.length && query && (
            <p className='mc-filter-no-results'>No matches found.</p>
          )}
        </div>
        {selected.length > 0 && (
          <button
            type='button'
            className='mc-filter-clear'
            onClick={() => onChange([])}
          >
            Clear selection
          </button>
        )}
        {footer && (
          <button
            className='mc-filter-footer'
            onClick={() => {
              setOpen(false)
              onManage?.()
            }}
          >
            {footer}
          </button>
        )}
      </PopoverContent>
    </Popover>
  )
}
