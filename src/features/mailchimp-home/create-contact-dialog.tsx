import { useState, type FormEvent } from 'react'
import { LoaderCircle, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { createMailchimpContact, type MailchimpAudience } from '@/api/mailchimp'
import { handleServerError } from '@/lib/handle-server-error'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const DEFAULT_AUDIENCE_VALUE = '__default_audience__'

type CreateContactDialogProps = {
  audiences: MailchimpAudience[]
  audiencesLoading: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateContactDialog({
  audiences,
  audiencesLoading,
  open,
  onOpenChange,
}: CreateContactDialogProps) {
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [audienceId, setAudienceId] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const reset = () => {
    setEmail('')
    setFirstName('')
    setLastName('')
    setAudienceId('')
  }

  const changeOpen = (nextOpen: boolean) => {
    if (!nextOpen && !submitting) reset()
    onOpenChange(nextOpen)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)

    try {
      await createMailchimpContact({
        email,
        firstName,
        lastName,
        audienceId: audienceId || undefined,
      })
      toast.success('Contact created successfully')
      reset()
      onOpenChange(false)
    } catch (error) {
      handleServerError(error)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <UserPlus className='h-5 w-5' />
            Add contact
          </DialogTitle>
          <DialogDescription>
            Add a contact to Mailchimp. Choosing an audience is optional.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className='space-y-4'>
          <div className='space-y-2'>
            <Label htmlFor='mailchimp-contact-email'>Email</Label>
            <Input
              id='mailchimp-contact-email'
              type='email'
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder='contact@example.com'
              required
            />
          </div>

          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='mailchimp-contact-first-name'>First name</Label>
              <Input
                id='mailchimp-contact-first-name'
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                placeholder='Jane'
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='mailchimp-contact-last-name'>Last name</Label>
              <Input
                id='mailchimp-contact-last-name'
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                placeholder='Doe'
              />
            </div>
          </div>

          <div className='space-y-2'>
            <Label>Audience (optional)</Label>
            <Select
              value={audienceId || DEFAULT_AUDIENCE_VALUE}
              onValueChange={(value) =>
                setAudienceId(value === DEFAULT_AUDIENCE_VALUE ? '' : value)
              }
            >
              <SelectTrigger className='w-full'>
                <SelectValue placeholder='Use default audience' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={DEFAULT_AUDIENCE_VALUE}>
                  Use default audience
                </SelectItem>
                {audiences.map((audience) => (
                  <SelectItem key={audience.id} value={audience.id}>
                    {audience.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className='text-xs text-muted-foreground'>
              {audiencesLoading
                ? 'Loading audiences… You can still submit using the default.'
                : 'Leave this unchanged to let the server use the default audience.'}
            </p>
          </div>

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => changeOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type='submit' disabled={submitting || !email.trim()}>
              {submitting && <LoaderCircle className='animate-spin' />}
              Add contact
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
