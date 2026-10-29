// src/routes/_authenticated/payments/products.tsx

import { createFileRoute } from '@tanstack/react-router'
import { ProductPaymentsPage } from '@/features/payments/products'

export const Route = createFileRoute('/_authenticated/payments/products')({
    component: ProductPaymentsPage,
})