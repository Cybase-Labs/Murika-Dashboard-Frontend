import { VerificationCenterPage } from '@/features/verification-center/verification-center-page'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/verification-center/')({
  component: VerificationCenterPage,
})
