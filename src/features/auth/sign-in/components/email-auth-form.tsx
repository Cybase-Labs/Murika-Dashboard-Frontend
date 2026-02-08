import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { Loader2, LogIn } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { usernameLogin } from '@/api/auth';
import { IconPassword } from '@/assets/brand-icons/icon-password'
import { GoogleAuthButton } from './google-auth-button'

const formSchema = z.object({
  username: z.email({
    error: (iss) => (iss.input === '' ? 'Please enter your email' : undefined),
  }),
})

interface EmailAuthFormProps extends React.HTMLAttributes<HTMLFormElement> {
}

export function EmailAuthForm({
  className,
  ...props
}: EmailAuthFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
    },
  })

  function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)

    toast.promise(usernameLogin(data.username).then(response=> {
      if(!response.data?.sessionId) {
        throw new Error('Failed to initiate login. Please try again.')
      }
      return response
    }), {
      loading: 'Signing in...',
      success: () => {
        setIsLoading(false)

        const targetPath = '/sign-in-otp'
        navigate({ to: targetPath, replace: true })

        return `Signin OTP sent to ${data.username}`
      },
      error: () => {
        setIsLoading(false)
        return 'Failed to sign in. Please try again.'
      },
    })
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('grid gap-3', className)}
        {...props}
      >
        <FormField
          control={form.control}
          name='username'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder='name@example.com' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button className='mt-2' disabled={isLoading}>
          {isLoading ? <Loader2 className='animate-spin' /> : <LogIn />}
          Sign in
        </Button>

        <div className='relative my-2'>
          <div className='absolute inset-0 flex items-center'>
            <span className='w-full border-t' />
          </div>
          <div className='relative flex justify-center text-xs uppercase'>
            <span className='bg-background px-2 text-muted-foreground'>
              Or continue with
            </span>
          </div>
        </div>

        <div className='grid grid-cols-2 gap-2'>
          <Link to='/sign-in'>
            <Button variant='outline' type='button' disabled={isLoading}>
              <IconPassword className='h-4 w-4' /> Password Sign-in
            </Button>
          </Link>
          <GoogleAuthButton disabled={isLoading} />
        </div>
      </form>
    </Form>
  )
}
