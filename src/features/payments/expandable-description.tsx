import { useState } from 'react'

type ExpandableDescriptionProps = {
  text?: string | null
  fallback?: string
  threshold?: number
}

export function ExpandableDescription({
  text,
  fallback = 'No description added yet.',
  threshold = 96,
}: ExpandableDescriptionProps) {
  const [expanded, setExpanded] = useState(false)
  const value = text?.trim() || fallback
  const canExpand = value.length > threshold

  return (
    <div className='max-w-lg text-xs leading-5 text-muted-foreground'>
      <span className={expanded ? undefined : 'line-clamp-2'}>
        {value}
        {!expanded && canExpand ? '...' : ''}
      </span>

      {canExpand ? (
        <button
          type='button'
          className='mt-0.5 inline-flex text-xs font-semibold text-foreground underline-offset-4 hover:underline'
          onClick={(event) => {
            event.stopPropagation()
            setExpanded((current) => !current)
          }}
        >
          {expanded ? 'Show less' : 'Show more'}
        </button>
      ) : null}
    </div>
  )
}
