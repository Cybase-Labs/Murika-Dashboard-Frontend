import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

export type ChallengeStatusValue =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'CLOSED'
  | 'ARCHIVED'
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'WITHDRAWN'
  | 'SUBMITTED'
  | 'EVALUATED'
  | 'AWARDED'
  | 'NOT_AWARDED'

export interface StatusPillOption {
  value: string
  label: string
}

export const CHALLENGE_STATUS_PILLS: StatusPillOption[] = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'ARCHIVED', label: 'Archived' },
]

export const APPLICATION_STATUS_PILLS: StatusPillOption[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'WITHDRAWN', label: 'Withdrawn' },
]

export const SUBMISSION_STATUS_PILLS: StatusPillOption[] = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'EVALUATED', label: 'Evaluated' },
  { value: 'AWARDED', label: 'Awarded' },
  { value: 'NOT_AWARDED', label: 'Not Awarded' },
]

export interface ChallengeRef {
  id: string
  title?: string
  status?: string
  is_featured?: boolean
}

/** Returns true when `challenge` matches the given challenge-status / featured filters ('all' = no filter). */
export function matchesChallengeFilters(
  challenge: ChallengeRef | null | undefined,
  challengeStatus: string,
  featured: boolean
): boolean {
  if (!challenge) return false
  if (challengeStatus !== 'all' && challenge.status !== challengeStatus) {
    return false
  }
  if (featured && !challenge.is_featured) return false
  return true
}

interface ChallengeFilterBarProps {
  challenges?: ChallengeRef[]
  challengeId: string
  onChallengeIdChange: (id: string) => void
  status: string
  onStatusChange: (status: string) => void
  statusOptions: StatusPillOption[]
  featured?: boolean
  onFeaturedChange?: (featured: boolean) => void
  search?: ReactNode
  className?: string
}

/**
 * Challenge picker + status pills (+ optional Featured chip) shared by the
 * applications / submissions / evaluations / awards pages. Challenge status
 * and featured filtering is applied client-side against the loaded challenges.
 */
export function ChallengeFilterBar({
  challenges,
  challengeId,
  onChallengeIdChange,
  status,
  onStatusChange,
  statusOptions,
  featured = false,
  onFeaturedChange,
  search,
  className,
}: ChallengeFilterBarProps) {
  return (
    <div className={cn('space-y-3', className)}>
      <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
        {search}
        <Select value={challengeId} onValueChange={onChallengeIdChange}>
          <SelectTrigger className='h-10 w-full rounded-xl sm:w-[220px]'>
            <SelectValue placeholder='Filter by challenge' />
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
      </div>
      <StatusFilterPills
        options={statusOptions}
        value={status}
        onChange={onStatusChange}
        showFeatured={!!onFeaturedChange}
        featured={featured}
        onFeaturedChange={onFeaturedChange}
      />
    </div>
  )
}

interface StatusFilterPillsProps {
  options: StatusPillOption[]
  value: string
  onChange: (value: string) => void
  showFeatured?: boolean
  featured?: boolean
  onFeaturedChange?: (featured: boolean) => void
  className?: string
}

export function StatusFilterPills({
  options,
  value,
  onChange,
  showFeatured = false,
  featured = false,
  onFeaturedChange,
  className,
}: StatusFilterPillsProps) {
  const renderPill = (
    key: string,
    label: string,
    active: boolean,
    onClick: () => void,
    extra?: { 'aria-pressed'?: boolean }
  ) => (
    <Button
      key={key}
      type='button'
      variant={active ? 'default' : 'outline'}
      size='sm'
      className='h-9 rounded-full px-4 text-sm font-medium'
      onClick={onClick}
      {...extra}
    >
      {label}
    </Button>
  )

  return (
    <div
      className={cn('flex flex-wrap items-center gap-2', className)}
      role='group'
      aria-label='Status filters'
    >
      {renderPill('all', 'All', value === 'all', () => onChange('all'))}
      {options.map((option) =>
        renderPill(option.value, option.label, value === option.value, () =>
          onChange(option.value)
        )
      )}
      {showFeatured &&
        renderPill(
          'featured',
          'Featured',
          featured,
          () => onFeaturedChange?.(!featured),
          { 'aria-pressed': featured }
        )}
    </div>
  )
}
