// src/routes/_authenticated/payments/videos.tsx

import { createFileRoute } from '@tanstack/react-router'
import { VideoPaymentsPage } from '@/features/payments/videos'

export const Route = createFileRoute('/_authenticated/payments/videos')({
    component: VideoPaymentsPage,
})