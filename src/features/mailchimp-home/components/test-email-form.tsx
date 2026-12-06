import { useId, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function parseTestEmails(value: string) {
  return value
    .split(/[,;\n]+/)
    .map((entry) => entry.trim())
    .filter(Boolean)
}

function invalidEmails(emails: string[]) {
  return emails.filter((email) => !EMAIL_PATTERN.test(email))
}

export function TestEmailForm({
  emailTitle,
  onSend,
  onClose,
  disabledMessage,
}: {
  emailTitle?: string
  onSend?: (emails: string[]) => Promise<void>
  onClose: () => void
  disabledMessage?: string
}) {
  const inputId = useId()
  const [value, setValue] = useState('')
  const [status, setStatus] = useState<'form' | 'sent'>('form')
  const [sending, setSending] = useState(false)
  const [showErrors, setShowErrors] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  const emails = parseTestEmails(value)
  const invalid = invalidEmails(emails)
  const canSend =
    Boolean(onSend) && emails.length > 0 && invalid.length === 0 && !sending

  async function handleSend() {
    setShowErrors(true)
    if (!onSend || emails.length === 0 || invalid.length > 0) return
    setSending(true)
    setSendError(null)
    try {
      await onSend(emails)
      setStatus('sent')
    } catch {
      setSendError('Test email could not be sent. Please try again.')
    } finally {
      setSending(false)
    }
  }

  if (status === 'sent') {
    return (
      <div className='space-y-6'>
        <p className='text-sm leading-6 text-foreground'>
          Your recipients should receive your test email
          {emailTitle ? `, ${emailTitle},` : ''} shortly. If recipients reply to
          your email, their feedback will show up in the comments tab.
        </p>
        <div className='flex flex-wrap justify-end gap-2'>
          <Button
            type='button'
            variant='outline'
            onClick={() => {
              setStatus('form')
              setShowErrors(false)
            }}
          >
            Send another test email
          </Button>
          <Button type='button' onClick={onClose}>
            Ok
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className='space-y-5'>
      <div className='space-y-2'>
        <Label htmlFor={inputId}>Send a test to</Label>
        <Input
          id={inputId}
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setSendError(null)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              void handleSend()
            }
          }}
          placeholder='you@example.com, teammate@example.com'
          autoFocus={Boolean(onSend)}
          autoComplete='off'
        />
        <p className='text-xs text-muted-foreground'>
          Use commas to separate multiple emails.
        </p>
        {showErrors && invalid.length > 0 && (
          <p role='alert' className='text-xs text-destructive'>
            Check {invalid.length === 1 ? 'this address' : 'these addresses'}:{' '}
            {invalid.join(', ')}
          </p>
        )}
        {sendError && (
          <p role='alert' className='text-xs text-destructive'>
            {sendError}
          </p>
        )}
        {disabledMessage && (
          <p className='text-xs text-muted-foreground'>{disabledMessage}</p>
        )}
      </div>
      <div className='flex flex-wrap justify-end gap-2'>
        <Button
          type='button'
          variant='outline'
          onClick={onClose}
          disabled={sending}
        >
          Cancel
        </Button>
        <Button
          type='button'
          onClick={() => void handleSend()}
          disabled={!canSend}
        >
          {sending && <LoaderCircle className='animate-spin' />}
          Send test
        </Button>
      </div>
    </div>
  )
}
