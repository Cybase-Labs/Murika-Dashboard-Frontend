import { Link, useNavigate } from '@tanstack/react-router'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AuthLayout } from '../auth-layout'
import { OtpForm } from './components/otp-form'
import { confirmResetPassword } from '@/api/auth'
import { useAuthStore } from '@/stores/auth-store'
import { toast } from 'sonner'
import { Label } from '@/components/ui/label'
import { PasswordInput } from '@/components/password-input'
import { useState } from 'react'

export function ResetPasswordOtp() {
  const { auth } = useAuthStore()
  const navigate = useNavigate()
  const [newPassword, setNewPassword] = useState({
    value: '',
    message: '',
  })
  const [confirmPassword, setConfirmPassword] = useState({
    value: '',
    message: '',
  })

  const handlePasswordChange = (value: string, type: 'new' | 'confirm') => {
    if (type === 'new') {
      setNewPassword({ value, message: '' })
      if (confirmPassword.value && value !== confirmPassword.value) {
        setConfirmPassword((prev) => ({ ...prev, message: 'Passwords do not match' }))
      } else if (value.length < 6) {
        setNewPassword((prev) => ({ ...prev, message: 'Password must be at least 6 characters' }))
      } else {
        setNewPassword((prev) => ({ ...prev, message: '' }))
      }
    } else {
      setConfirmPassword({ value, message: '' })
      if (newPassword.value && value !== newPassword.value) {
        setConfirmPassword((prev) => ({ ...prev, message: 'Passwords do not match' }))
      } else {
        setConfirmPassword((prev) => ({ ...prev, message: '' }))
      }
    }
  }

  const onSubmit = async (otp: string) => {
    await confirmResetPassword(otp, newPassword.value)
    .then(() => {
      auth.reset()
      toast.success('Password reset successful! Please sign in with your new password.');
      navigate({ to: '/sign-in', replace: true });
    })
    .catch((error) => {
      console.error('OTP verification failed:', error)
      toast.error('OTP verification failed. Please try again.')
    });
  }
  return (
    <AuthLayout>
      <Card className='gap-4'>
        <CardHeader>
          <CardTitle className='text-base tracking-tight'>
            Reset Password
          </CardTitle>
          <CardDescription className='mb-3'>
            Use the authentication code to reset your password. Please enter the new password and confirm it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Label htmlFor='newPassword' className='mb-2 text-gray-600'>New password</Label>
          <PasswordInput id='newPassword' placeholder='*****' className={newPassword.message ? 'mb-2' : 'mb-3'} value={newPassword.value} onChange={(e) => handlePasswordChange(e.target.value, 'new')} />
          {newPassword.message && <Label className='mb-3 text-sm text-red-500'>{newPassword.message}</Label>}
          <Label htmlFor='confirmPassword' className='mb-2 text-gray-600'>Confirm password</Label>
          <PasswordInput id='confirmPassword' placeholder='*****' className={confirmPassword.message ? 'mb-2' : 'mb-6'} value={confirmPassword.value} onChange={(e) => handlePasswordChange(e.target.value, 'confirm')} />
          {confirmPassword.message && <Label className='mb-6 text-sm text-red-500'>{confirmPassword.message}</Label>}
          <CardDescription className='mb-3'>
            Please enter the authentication code. We have sent the
            authentication code to your email.
          </CardDescription>
          <OtpForm id='otp' submit={onSubmit} />
        </CardContent>
        <CardFooter>
          <p className='px-8 text-center text-sm text-muted-foreground'>
            Haven't received it?{' '}
            <Link
              to='/forgot-password'
              className='underline underline-offset-4 hover:text-primary'
            >
              Resend a new code.
            </Link>
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}
