import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { LoaderCircle, Tag } from 'lucide-react'
import { toast } from 'sonner'
import {
  createMailchimpTag,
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

type CreateTagDialogProps = {
  audiences: MailchimpAudience[]
  audiencesLoading: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateTagDialog({
  audiences,
  audiencesLoading,
  open,
  onOpenChange,
}: CreateTagDialogProps) {
  const [name, setName] = useState('')
  const [audienceId, setAudienceId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const queryClient = useQueryClient()

  const reset = () => {
    setName('')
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
      const targetAudienceId = await getOrCreateMailchimpAudienceId(
        audienceId,
        audiences
      )
      await createMailchimpTag({
        name,
        audienceId: targetAudienceId,
      })
      await queryClient.invalidateQueries({
        queryKey: ['mailchimp', 'audiences'],
      })
      toast.success('Tag created successfully')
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
            <Tag className='h-5 w-5' />
            Create tag
          </DialogTitle>
          <DialogDescription>
            Create a Mailchimp tag. Murika will select or create an audience if
            you leave it unchanged.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className='space-y-4'>
          <div className='space-y-2'>
            <Label htmlFor='mailchimp-tag-name'>Tag name</Label>
            <Input
              id='mailchimp-tag-name'
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder='VIP'
              required
            />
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

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => changeOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type='submit' disabled={submitting || !name.trim()}>
              {submitting && <LoaderCircle className='animate-spin' />}
              Create tag
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
