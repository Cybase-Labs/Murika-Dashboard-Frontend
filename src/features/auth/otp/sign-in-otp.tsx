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
import { verifyLoginOTP } from '@/api/auth'
import { useAuthStore } from '@/stores/auth-store'
import { toast } from 'sonner'

export function SignInOtp() {
  const { auth } = useAuthStore()
  const navigate = useNavigate()

  const onSubmit = async (otp: string) => {
    await verifyLoginOTP(otp)
    .then((response) => {
      if(response.data?.token && response.data?.user && response.data?.user.role.toLowerCase() === 'admin') {
        auth.setAccessToken(response.data.token);
        auth.setUser({
          id: response.data.user.id,
          name: '',
          email: response.data.user.email,
          role: [response.data.user.role],
          exp: new Date(response.data.refreshTokenExpiry),
        });
        toast.success(`Welcome back, ${response.data.user.email}!`);
        navigate({ to: '/', replace: true });
      } else {
        toast.error('OTP verification failed. Please try again.');
      }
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
            Sign In OTP Verification
          </CardTitle>
          <CardDescription>
            Please enter the authentication code. We have sent the
            authentication code to your email.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OtpForm submit={onSubmit} />
        </CardContent>
        <CardFooter>
          <p className='px-8 text-center text-sm text-muted-foreground'>
            Haven't received it?{' '}
            <Link
              to='/email-sign-in'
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
