import { Megaphone, Pencil, Star } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { Challenge } from '../api'
import { CHALLENGE_STATUS_OPTIONS } from './challenge-filter-options'
import { RowActionsMenu, type RowAction } from './row-actions-menu'

const statusStyles: Record<Challenge['status'], string> = {
  DRAFT: 'bg-muted text-muted-foreground',
  PUBLISHED:
    'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  ARCHIVED: 'bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
}

export function ChallengeListCard({
  challenge,
  getCategoryName,
  onEdit,
  actions,
}: {
  challenge: Challenge
  getCategoryName: (category: Challenge['categories'][number]) => string
  onEdit: () => void
  actions: RowAction[]
}) {
  const categories = [...(challenge.categories ?? [])].sort(
    (a, b) => a.display_order - b.display_order
  )
  const briefCount = categories.reduce(
    (total, category) => total + (category.briefs?.length ?? 0),
    0
  )
  const status =
    CHALLENGE_STATUS_OPTIONS.find((option) => option.value === challenge.status)
      ?.label ?? challenge.status
  const prize =
    challenge.prize_amount == null
      ? 'TBD'
      : `${Number(challenge.prize_amount).toLocaleString()} ${challenge.prize_currency || 'RWF'}`

  return (
    <article className='flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs'>
      <div className='relative grid aspect-[3/1] max-h-44 min-h-28 place-items-center overflow-hidden border-b bg-muted'>
        <Megaphone
          aria-hidden='true'
          className='size-9 text-muted-foreground/50'
        />
        {challenge.cover_image_url && (
          <img
            src={challenge.cover_image_url}
            alt=''
            loading='lazy'
            onError={(event) => {
              event.currentTarget.hidden = true
            }}
            className='absolute inset-0 size-full object-cover'
          />
        )}
      </div>

      <div className='flex flex-1 flex-col gap-4 p-4 sm:p-5'>
        <div>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge
              variant='secondary'
              className={cn('rounded-full', statusStyles[challenge.status])}
            >
              <span
                aria-hidden='true'
                className='size-1.5 rounded-full bg-current'
              />
              {status}
            </Badge>
            {challenge.is_featured && (
              <Badge variant='outline' className='rounded-full'>
                <Star aria-hidden='true' className='fill-current' />
                Featured
              </Badge>
            )}
          </div>
          <h2 className='mt-3 text-lg leading-snug font-semibold tracking-tight wrap-anywhere sm:text-xl'>
            {challenge.title}
          </h2>
          <p className='mt-1 text-sm text-muted-foreground capitalize'>
            {challenge.type.toLowerCase().replace(/_/g, ' ')}
          </p>
        </div>

        <div>
          <p className='mb-2 text-xs font-medium text-muted-foreground'>
            Categories
          </p>
          {categories.length ? (
            <ul aria-label='Categories' className='flex flex-wrap gap-1.5'>
              {categories.map((category) => (
                <li key={category.id} className='max-w-full min-w-0'>
                  <Badge
                    variant='outline'
                    className='max-w-full justify-start text-left wrap-anywhere whitespace-normal'
                  >
                    {getCategoryName(category)}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className='text-sm text-muted-foreground'>No categories yet</p>
          )}
        </div>
      </div>

      <footer className='flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t bg-muted/30 px-4 py-3 sm:px-5'>
        <dl className='flex flex-wrap gap-x-5 gap-y-2'>
          <div>
            <dt className='text-xs text-muted-foreground'>Prize</dt>
            <dd className='text-sm font-semibold tabular-nums'>{prize}</dd>
          </div>
          <div>
            <dt className='text-xs text-muted-foreground'>Briefs</dt>
            <dd className='text-sm font-semibold tabular-nums'>{briefCount}</dd>
          </div>
        </dl>
        <div className='flex items-center gap-2'>
          <Button
            type='button'
            variant='outline'
            size='sm'
            id={`edit-challenge-${challenge.id}`}
            aria-label={`Edit ${challenge.title}`}
            onClick={onEdit}
          >
            <Pencil aria-hidden='true' />
            Edit
          </Button>
          <RowActionsMenu
            actions={actions}
            triggerLabel={`More actions for ${challenge.title}`}
          />
        </div>
      </footer>
    </article>
  )
}
