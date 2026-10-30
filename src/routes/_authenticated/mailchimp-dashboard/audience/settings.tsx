import { createFileRoute } from '@tanstack/react-router'
import { AudienceManagementPage } from '@/features/mailchimp-home/audience-management'
import { AudiencePageShell } from '@/features/mailchimp-home/audience-page-shell'

export const Route = createFileRoute(
  '/_authenticated/mailchimp-dashboard/audience/settings'
)({
  component: () => (
    <AudiencePageShell>
      <AudienceManagementPage page='settings' />
    </AudiencePageShell>
  ),
})
