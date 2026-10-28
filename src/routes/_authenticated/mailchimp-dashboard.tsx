import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { MailchimpHome } from '@/features/mailchimp-home'

const mailchimpSearchSchema = z.object({
  tab: z.enum(['home', 'campaigns', 'audience']).default('home').catch('home'),
  page: z
    .enum(['overview', 'create', 'editor', 'templates', 'details', 'analytics'])
    .default('overview')
    .catch('overview'),
  campaignId: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/mailchimp-dashboard')({
  validateSearch: mailchimpSearchSchema,
  component: MailchimpHome,
})
