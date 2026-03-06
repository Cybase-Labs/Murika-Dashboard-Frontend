import { JobsMarketplacePage } from '@/features/jobs-marketplace'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/jobs-marketplace/')({
  component: JobsMarketplacePage,
})
