import { useEffect, useState } from 'react'
import { format, isValid, parseISO } from 'date-fns'
import type { DateRange } from 'react-day-picker'
import { CalendarIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

type ProfileDateFilterProps = {
  from?: string
  to?: string
  onChange: (range: { from?: string; to?: string }) => void
}

function parseDate(value?: string) {
  if (!value) return undefined
  const parsed = parseISO(value)
  return isValid(parsed) ? parsed : undefined
}

export function ProfileDateFilter({
  from,
  to,
  onChange,
}: ProfileDateFilterProps) {
  const [open, setOpen] = useState(false)
  const [range, setRange] = useState<DateRange | undefined>(() => ({
    from: parseDate(from),
    to: parseDate(to),
  }))

  useEffect(() => {
    setRange({ from: parseDate(from), to: parseDate(to) })
  }, [from, to])

  const hasValue = Boolean(from || to)
  const label = hasValue
    ? `${range?.from ? format(range.from, 'MMM d, yyyy') : 'Any'} - ${
        range?.to ? format(range.to, 'MMM d, yyyy') : 'Any'
      }`
    : 'Created date'

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          size='sm'
          className='h-8 justify-start gap-2 border-dashed font-normal'
        >
          <CalendarIcon className='size-4' />
          {label}
          {hasValue && (
            <span
              role='button'
              tabIndex={0}
              aria-label='Clear date filter'
              className='ml-1 rounded-sm p-0.5 text-muted-foreground hover:text-foreground'
              onClick={(event) => {
                event.stopPropagation()
                setRange(undefined)
                onChange({})
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  event.stopPropagation()
                  setRange(undefined)
                  onChange({})
                }
              }}
            >
              <XIcon className='size-3.5' />
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-auto p-0' align='start'>
        <Calendar
          mode='range'
          numberOfMonths={2}
          defaultMonth={range?.from}
          selected={range}
          disabled={{ after: new Date() }}
          onSelect={(nextRange) => {
            setRange(nextRange)
            if (!nextRange?.from) {
              onChange({})
              return
            }
            if (nextRange.to) {
              onChange({
                from: format(nextRange.from, 'yyyy-MM-dd'),
                to: format(nextRange.to, 'yyyy-MM-dd'),
              })
              setOpen(false)
            }
          }}
        />
        <div className='flex items-center justify-between border-t px-3 py-2'>
          <p className='text-xs text-muted-foreground'>
            Filters profiles by created date
          </p>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            className='h-7 px-2 text-xs'
            onClick={() => {
              setRange(undefined)
              onChange({})
              setOpen(false)
            }}
          >
            Clear
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
