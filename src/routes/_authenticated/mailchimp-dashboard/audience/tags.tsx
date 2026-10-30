import { createFileRoute } from '@tanstack/react-router'
import { AudiencePageShell } from '@/features/mailchimp-home/audience-page-shell'
import { AudienceTags } from '@/features/mailchimp-home/tags'

export const Route = createFileRoute(
  '/_authenticated/mailchimp-dashboard/audience/tags'
)({
  component: () => (
    <AudiencePageShell>
      <AudienceTags />
    </AudiencePageShell>
  ),
})
