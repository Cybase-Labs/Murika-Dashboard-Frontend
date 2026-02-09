import { ResetPasswordOtp } from '@/features/auth/otp/reset-password-otp'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/(auth)/reset-password-otp')({
  component: ResetPasswordOtp,
})
