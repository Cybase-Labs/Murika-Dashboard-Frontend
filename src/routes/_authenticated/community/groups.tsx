import { createFileRoute } from '@tanstack/react-router'
import { CommunityGroupsPage } from '@/features/community/groups-page'

export const Route = createFileRoute('/_authenticated/community/groups')({
  component: CommunityGroupsPage,
})
