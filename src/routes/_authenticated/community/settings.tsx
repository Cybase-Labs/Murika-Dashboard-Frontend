import { createFileRoute } from '@tanstack/react-router'
import { CommunitySettingsPage } from '@/features/community/settings-page'

export const Route = createFileRoute('/_authenticated/community/settings')({
  component: CommunitySettingsPage,
})
