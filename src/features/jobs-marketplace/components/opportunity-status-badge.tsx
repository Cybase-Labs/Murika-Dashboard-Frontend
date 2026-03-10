import { EOpportunityStatus } from '@/api/types/opportunities'
import { Badge } from '@/components/ui/badge'

type OpportunityStatusBadgeProps = {
  status?: string
}

const formatEnumLabel = (value?: string) =>
  value
    ? value
        .split('_')
        .join(' ')
        .toLowerCase()
        .replace(/\b\w/g, (char: string) => char.toUpperCase())
    : 'N/A'

const statusPillClass = (status?: string) => {
  switch (status) {
    case EOpportunityStatus.PUBLISHED:
      return 'border-emerald-300 bg-emerald-100/70 text-emerald-900'
    case EOpportunityStatus.CLOSED:
      return 'border-amber-300 bg-amber-100/70 text-amber-900'
    case EOpportunityStatus.DRAFT:
      return 'border-slate-300 bg-slate-100/80 text-slate-800'
    case EOpportunityStatus.REMOVED:
      return 'border-rose-300 bg-rose-100/70 text-rose-900'
    default:
      return 'border-muted-foreground/20 bg-muted text-muted-foreground'
  }
}

export function OpportunityStatusBadge({ status }: OpportunityStatusBadgeProps) {
  return (
    <Badge variant='outline' className={statusPillClass(status)}>
      {formatEnumLabel(status ?? 'N/A')}
    </Badge>
  )
}
