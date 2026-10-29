import { createFileRoute } from '@tanstack/react-router'
import { CommunityReportsPage } from '@/features/community/reports-page'

export const Route = createFileRoute('/_authenticated/community/reports')({
  component: CommunityReportsPage,
})
