import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { LoaderCircle, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import {
  createMailchimpContact,
  getOrCreateMailchimpAudienceId,
  type MailchimpAudience,
} from '@/api/mailchimp'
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

const AUTOMATIC_AUDIENCE_VALUE = '__automatic_audience__'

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
  const [consentConfirmed, setConsentConfirmed] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const queryClient = useQueryClient()

  const reset = () => {
    setEmail('')
    setFirstName('')
    setLastName('')
    setAudienceId('')
    setConsentConfirmed(false)
  }

  const changeOpen = (nextOpen: boolean) => {
    if (!nextOpen && !submitting) reset()
    onOpenChange(nextOpen)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)

    try {
      const targetAudienceId = await getOrCreateMailchimpAudienceId(
        audienceId,
        audiences
      )
      await createMailchimpContact({
        email,
        firstName,
        lastName,
        audienceId: targetAudienceId,
        consentProof: {
          formVersion: 'admin-contact-dialog',
          acceptedAt: new Date().toISOString(),
        },
      })
      await queryClient.invalidateQueries({
        queryKey: ['mailchimp', 'audiences'],
      })
      await queryClient.invalidateQueries({
        queryKey: ['contact-list'],
      })
      await queryClient.invalidateQueries({
        queryKey: ['marketing', 'contacts'],
      })
      await queryClient.invalidateQueries({
        queryKey: ['marketing', 'audiences'],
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
            Add a contact to Mailchimp. Murika will select or create an audience
            if you leave it unchanged.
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
              value={audienceId || AUTOMATIC_AUDIENCE_VALUE}
              onValueChange={(value) =>
                setAudienceId(value === AUTOMATIC_AUDIENCE_VALUE ? '' : value)
              }
            >
              <SelectTrigger className='w-full'>
                <SelectValue placeholder='Select automatically' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={AUTOMATIC_AUDIENCE_VALUE}>
                  Select automatically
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
                ? 'Loading audiences… You can still submit.'
                : audiences.length === 0
                  ? 'A Murika audience will be created automatically.'
                  : `Leave this unchanged to use ${audiences[0].name}.`}
            </p>
          </div>

          <label className='flex items-start gap-3 rounded-md border p-3 text-sm'>
            <input
              type='checkbox'
              checked={consentConfirmed}
              onChange={(event) => setConsentConfirmed(event.target.checked)}
              required
              className='mt-0.5 size-4 accent-primary'
            />
            This person gave permission to receive marketing emails. The new
            contact will be saved as subscribed.
          </label>

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => changeOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type='submit'
              disabled={submitting || !email.trim() || !consentConfirmed}
            >
              {submitting && <LoaderCircle className='animate-spin' />}
              Add contact
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
