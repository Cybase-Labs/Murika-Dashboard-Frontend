import { Button } from '@/components/ui/button'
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
