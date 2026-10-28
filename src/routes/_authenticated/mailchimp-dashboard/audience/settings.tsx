import { createFileRoute } from '@tanstack/react-router'
import { MailchimpHome } from '@/features/mailchimp-home'

export const Route = createFileRoute(
  '/_authenticated/mailchimp-dashboard/audience/settings'
)({
  component: () => <MailchimpHome view='AudienceSettings' />,
})
