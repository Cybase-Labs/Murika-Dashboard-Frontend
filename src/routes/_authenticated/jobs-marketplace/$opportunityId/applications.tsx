import { createFileRoute } from '@tanstack/react-router'
import { OpportunityApplicationsPage } from '@/features/jobs-marketplace/opportunity-applications-page'

export const Route = createFileRoute('/_authenticated/jobs-marketplace/$opportunityId/applications')({
  component: OpportunityApplicationsPage,
})
