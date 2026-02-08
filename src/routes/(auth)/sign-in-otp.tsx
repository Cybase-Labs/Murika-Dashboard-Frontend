import { SignInOtp } from '@/features/auth/otp/sign-in-otp'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/(auth)/sign-in-otp')({
  component: SignInOtp,
})
