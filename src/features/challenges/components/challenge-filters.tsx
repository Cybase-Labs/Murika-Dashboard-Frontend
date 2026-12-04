import type { ReactNode } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { ChallengeRef, FilterOption } from './challenge-filter-options'

interface ChallengeFiltersProps {
  search?: ReactNode
  challenges?: ChallengeRef[]
  challengeId?: string
  onChallengeIdChange?: (id: string) => void
  status?: string
  onStatusChange?: (status: string) => void
  statusOptions?: FilterOption[]
  allStatusesLabel?: string
  featured?: boolean
  onFeaturedChange?: (featured: boolean) => void
  extraFilters?: ReactNode
  className?: string
}

/**
 * Single-row filter toolbar shared by all challenge pages: optional search,
 * challenge picker, status select and featured select. Everything stays
 * visible; no collapsed "more filters" row.
 */
export function ChallengeFilters({
  search,
  challenges,
  challengeId = 'all',
  onChallengeIdChange,
  status = 'all',
  onStatusChange,
  statusOptions = [],
  allStatusesLabel = 'All statuses',
  featured = false,
  onFeaturedChange,
  extraFilters,
  className,
}: ChallengeFiltersProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center',
        className
      )}
    >
      {search ? (
        <div className='w-full sm:min-w-[220px] sm:max-w-[320px] sm:flex-1'>
          {search}
        </div>
      ) : null}

      {onChallengeIdChange ? (
        <Select value={challengeId} onValueChange={onChallengeIdChange}>
          <SelectTrigger
            aria-label='Filter by challenge'
            className='h-10 w-full rounded-xl sm:w-[200px]'
          >
            <SelectValue placeholder='All challenges' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All Challenges</SelectItem>
            {challenges?.map((challenge) => (
              <SelectItem key={challenge.id} value={challenge.id}>
                {challenge.title ?? challenge.id}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}

      {onStatusChange ? (
        <Select value={status} onValueChange={onStatusChange}>
          <SelectTrigger
            aria-label='Filter by status'
            className='h-10 w-full rounded-xl sm:w-[180px]'
          >
            <SelectValue placeholder={allStatusesLabel} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>{allStatusesLabel}</SelectItem>
            {statusOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}

      {onFeaturedChange ? (
        <Select
          value={featured ? 'featured' : 'all'}
          onValueChange={(value) => onFeaturedChange(value === 'featured')}
        >
          <SelectTrigger
            aria-label='Filter by featured status'
            className='h-10 w-full rounded-xl sm:w-[170px]'
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All challenges</SelectItem>
            <SelectItem value='featured'>Featured only</SelectItem>
          </SelectContent>
        </Select>
      ) : null}

      {extraFilters}
    </div>
  )
}
