import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getCommunityReports, removeCommunityReportedPost, updateCommunityReportStatus } from '@/api/community'
import type { CommunityReportDTO, CommunityReportStatus } from '@/api/types/community'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CheckCircle2, Loader2, MessageSquareWarning, Trash2 } from 'lucide-react'

const PALETTE = ['#f71849', '#f98d21', '#fed41e', '#aee50b', '#9867f6', '#582898'] as const
const REMOVE_CONFIRM_SECONDS = 5

const getStatusColor = (status?: CommunityReportStatus) => {
  if (status === 'RESOLVED') return PALETTE[3]
  if (status === 'REVIEWED') return PALETTE[4]
  return PALETTE[0]
}

const formatShortDate = (isoDate?: string) => {
  if (!isoDate) return 'N/A'
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return 'N/A'
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date)
}

export function CommunityReportsPage() {
  const queryClient = useQueryClient()
  const invalidateCommunityQueries = () => {
    queryClient.invalidateQueries({
      predicate: (query) =>
        query.queryKey.some((part) => String(part).toLowerCase().includes('community')) ||
        (query.queryKey[0] === 'dashboard' &&
          query.queryKey.some((part) => String(part).toLowerCase().includes('stats'))),
    })
  }
  const [statusFilter, setStatusFilter] = useState<'ALL' | CommunityReportStatus>('PENDING')
  const [removeTarget, setRemoveTarget] = useState<CommunityReportDTO | null>(null)
  const [removeCountdown, setRemoveCountdown] = useState(0)

  const reportsQuery = useQuery({
    queryKey: ['community-reports', statusFilter],
    queryFn: () =>
      getCommunityReports({
        page: 1,
        limit: 20,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      }),
  })

  const updateStatusMutation = useMutation({
    mutationFn: ({ reportId, status }: { reportId: string; status: CommunityReportStatus }) =>
      updateCommunityReportStatus(reportId, status),
    onSuccess: () => {
      toast.success('Report status updated')
      invalidateCommunityQueries()
    },
  })

  const removePostMutation = useMutation({
    mutationFn: removeCommunityReportedPost,
    onSuccess: () => {
      toast.success('Reported post removed')
      setRemoveTarget(null)
      invalidateCommunityQueries()
    },
  })

  useEffect(() => {
    const message =
      (reportsQuery.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (updateStatusMutation.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message ||
      (removePostMutation.error as { response?: { data?: { message?: string } } } | null)?.response?.data?.message
    if (message) toast.error(message)
  }, [reportsQuery.error, updateStatusMutation.error, removePostMutation.error])

  useEffect(() => {
    if (!removeTarget) {
      setRemoveCountdown(0)
      return
    }
    setRemoveCountdown(REMOVE_CONFIRM_SECONDS)
    const timer = setInterval(() => {
      setRemoveCountdown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [removeTarget])

  const reports = useMemo(() => {
    const rows = reportsQuery.data?.data ?? []
    return rows
      .slice()
      .sort((a, b) => new Date(String(b.created_at || '')).getTime() - new Date(String(a.created_at || '')).getTime())
  }, [reportsQuery.data?.data])

  return (
    <>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-4 bg-gradient-to-b from-background to-muted/20 sm:gap-6'>
        <div className='flex items-center justify-between gap-3'>
          <div>
            <h1 className='text-xl font-bold tracking-tight sm:text-2xl'>Community Reports</h1>
            <p className='text-xs text-muted-foreground sm:text-sm'>
              Review reports, resolve moderation cases, and remove violating posts.
            </p>
          </div>
          <div className='flex items-center gap-1 rounded-full border border-border/60 bg-background/70 p-1'>
            {(['ALL', 'PENDING', 'REVIEWED', 'RESOLVED'] as const).map((status) => (
              <Button
                key={status}
                size='sm'
                variant='ghost'
                className='h-7 px-2 text-[10px]'
                style={{
                  color: statusFilter === status ? 'white' : 'var(--muted-foreground)',
                  backgroundColor: statusFilter === status ? PALETTE[0] : 'transparent',
                }}
                onClick={() => setStatusFilter(status)}
              >
                {status}
              </Button>
            ))}
          </div>
        </div>

        <Card className='border-border/60 bg-gradient-to-b from-background to-muted/20 shadow-sm'>
          <CardHeader className='border-b bg-background/60'>
            <div className='flex items-center gap-2'>
              <div className='rounded-lg p-1.5 text-white shadow-sm' style={{ backgroundColor: PALETTE[0] }}>
                <MessageSquareWarning size={14} />
              </div>
              <div>
                <CardTitle className='text-base'>Reports Queue</CardTitle>
              </div>
            </div>
          </CardHeader>
          <CardContent className='p-0'>
            {reportsQuery.isLoading ? (
              <div className='flex items-center gap-2 px-4 py-8 text-sm text-muted-foreground'>
                <Loader2 className='h-4 w-4 animate-spin' />
                Loading reports...
              </div>
            ) : reports.length === 0 ? (
              <div className='px-4 py-8 text-sm text-muted-foreground'>No reports found for this filter.</div>
            ) : (
              <ul className='divide-y divide-border/40'>
                {reports.map((report) => (
                  <li key={report.id} className='px-4 py-3 hover:bg-muted/30'>
                    <div className='flex items-start justify-between gap-3'>
                      <div className='min-w-0'>
                        <p className='truncate text-sm font-medium'>{report.post_title || report.reason || 'Reported post'}</p>
                        <p className='mt-0.5 line-clamp-2 text-xs text-muted-foreground'>
                          {report.post_excerpt || report.reason || 'No details provided'}
                        </p>
                        <div className='mt-1.5 flex items-center gap-2'>
                          <Badge
                            variant='outline'
                            className='border-transparent px-2 py-0 text-[10px] text-white'
                            style={{ backgroundColor: getStatusColor(report.status) }}
                          >
                            {report.status}
                          </Badge>
                          <span className='text-[10px] text-muted-foreground'>{formatShortDate(report.created_at)}</span>
                        </div>
                      </div>
                      <div className='flex gap-1'>
                        {report.status !== 'RESOLVED' && (
                          <Button
                            size='sm'
                            variant='ghost'
                            className='h-7 px-2 text-[10px]'
                            style={{ color: PALETTE[4] }}
                            disabled={updateStatusMutation.isPending}
                            onClick={() => updateStatusMutation.mutate({ reportId: report.id, status: 'RESOLVED' })}
                          >
                            <CheckCircle2 size={11} className='mr-1' />
                            Resolve
                          </Button>
                        )}
                        <Button
                          size='sm'
                          variant='ghost'
                          className='h-7 px-2 text-[10px]'
                          style={{ color: PALETTE[0] }}
                          disabled={removePostMutation.isPending}
                          onClick={() => setRemoveTarget(report)}
                        >
                          <Trash2 size={11} className='mr-1' />
                          Remove Post
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <ConfirmDialog
          open={Boolean(removeTarget)}
          onOpenChange={(open) => {
            if (!open) setRemoveTarget(null)
          }}
          title='Remove reported post?'
          desc={
            <div className='space-y-2 text-sm'>
              <p>
                This removes the reported post from report{' '}
                <span className='font-medium'>{removeTarget?.id || 'selected report'}</span>.
              </p>
              <p className='text-xs text-muted-foreground'>Confirm unlocks in {removeCountdown}s.</p>
            </div>
          }
          destructive
          disabled={removeCountdown > 0}
          isLoading={removePostMutation.isPending}
          confirmText={removeCountdown > 0 ? `Remove (${removeCountdown}s)` : 'Remove Post'}
          handleConfirm={() => {
            if (!removeTarget || removeCountdown > 0) return
            removePostMutation.mutate(removeTarget.id)
          }}
        />
      </Main>
    </>
  )
}
