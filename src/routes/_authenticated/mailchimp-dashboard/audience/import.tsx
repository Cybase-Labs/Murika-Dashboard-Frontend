import { createFileRoute } from '@tanstack/react-router'
import { AudiencePageShell } from '@/features/mailchimp-home/audience-page-shell'
import { ContactImportPage } from '@/features/mailchimp-home/import-contacts'

export const Route = createFileRoute(
  '/_authenticated/mailchimp-dashboard/audience/import'
)({
  component: () => (
    <AudiencePageShell>
      <ContactImportPage />
    </AudiencePageShell>
  ),
})
