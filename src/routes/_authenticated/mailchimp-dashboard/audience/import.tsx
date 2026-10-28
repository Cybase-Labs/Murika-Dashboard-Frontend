import { createFileRoute } from '@tanstack/react-router'
import { ContactImportPage } from '@/features/mailchimp-home/import-contacts'

export const Route = createFileRoute(
  '/_authenticated/mailchimp-dashboard/audience/import'
)({
  component: ContactImportPage,
})
