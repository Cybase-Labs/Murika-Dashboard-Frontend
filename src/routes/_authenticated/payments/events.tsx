// src/routes/_authenticated/payments/events.tsx

import { createFileRoute } from '@tanstack/react-router'
import { EventStreamPaymentsPage } from '@/features/payments/events'

export const Route = createFileRoute('/_authenticated/payments/events')({
    component: EventStreamPaymentsPage,
})
