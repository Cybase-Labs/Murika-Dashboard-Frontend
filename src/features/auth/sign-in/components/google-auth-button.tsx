import { googleLogin } from "@/api/auth"
import { IconGoogle } from "@/assets/brand-icons"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth-store"
import { useNavigate } from "@tanstack/react-router"
import { toast } from 'sonner'

interface GoogleAuthFormButtonProps extends React.HTMLAttributes<HTMLButtonElement> {
  redirectTo?: string,
  disabled?: boolean
}

export function GoogleAuthButton({
  className,
  redirectTo,
  ...props
}: GoogleAuthFormButtonProps) {
  const navigate = useNavigate()
  const {auth} = useAuthStore()

    const submitGoogleLogin = (accessToken: string) => {
        googleLogin(accessToken)
        .then(res => {
            if (res.data?.token && res.data?.user.role.toLowerCase() === 'admin') {
                auth.setAccessToken(res.data.token);
                auth.setUser({
                    id: res.data.user.id,
                    email: res.data.user.email,
                    name: '',
                    role: [res.data.user.role],
                    exp: new Date(Date.now() + 24 * 60 * 60 * 1000) // Assuming token is valid for 1 day
                });
                toast.success(`Welcome back, ${res.data.user.email}!`);
                navigate({ to: redirectTo || '/', replace: true });
            } else {
                toast.error('You do not have the necessary permissions.');
            }
        })
        .catch(error => {
            console.error('Google login error:', error);
            toast.error('Google Sign-In failed. Please try again.');
        });
    };
  
    const handleGoogleLogin = () => {
        // Initialize Google Sign-In
        if (typeof window !== 'undefined' && (window as any).google) {
        const clientId = import.meta.env.VITE_PUBLIC_GOOGLE_CLIENT_ID || '';
        try {
            // Use OAuth2 token client to open a popup chooser and get an access token
            const tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
                client_id: clientId,
                scope: 'openid email profile',
                callback: (tokResponse: any) => {
                    if (tokResponse && tokResponse.access_token) {
                        console.log(tokResponse, "tok response")
                        // send the access token to backend for verification/login
                        // Note: OAuth2 access_token doesn't contain email directly
                        // Email will be extracted from backend response in onSuccess
                        submitGoogleLogin(tokResponse.access_token);
                    } else {
                        toast.error('Google Sign-In failed. Please try again.');
                    }
                },
            });

            // Request an access token; this opens the popup chooser
            tokenClient.requestAccessToken();
        } catch (err) {
            // Fallback to id.initialize + prompt if oauth2 is not available
            (window as any).google.accounts.id.initialize({
                client_id: import.meta.env.VITE_PUBLIC_GOOGLE_CLIENT_ID || '',
                callback: handleGoogleCallback,
            });
            (window as any).google.accounts.id.prompt();
        }
        }
    };

    const handleGoogleCallback = (response: any) => {
        if (response.credential) {
            submitGoogleLogin(response.credential);
        } else {
            toast.error('Google Sign-In failed. Please try again.');
        }
    };

    return (
        <Button variant='outline' type='button' disabled={props.disabled} onClick={handleGoogleLogin} className={cn('w-full', className)} {...props}>
            <IconGoogle className='h-4 w-4' /> Google
        </Button>
    )
}