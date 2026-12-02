import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Loader2, Mail, Tag, UsersRound } from 'lucide-react'
import { contactListApi, contactReadError } from '@/api/contact-list'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

function formatDate(value: string) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function contactDisplayName(first: string, last: string, email: string) {
  const name = [first, last].filter(Boolean).join(' ').trim()
  if (name) return name

  const emailName = email
    .split('@')[0]
    .replace(/[._+-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return emailName
    ? emailName
        .split(' ')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')
    : 'Name unavailable'
}

export function AudienceTagDetails({
  tagId,
  onBack,
}: {
  tagId: string
  onBack: () => void
}) {
  const detail = useQuery({
    queryKey: ['contact-list', 'tag', tagId],
    queryFn: ({ signal }) => contactListApi.tag(tagId, signal),
    retry: false,
  })
  const tagContacts = useQuery({
    queryKey: ['contact-list', 'tag', tagId, 'contacts'],
    queryFn: ({ signal }) => contactListApi.tagContacts(tagId, signal),
    retry: false,
  })
  const tagName =
    typeof detail.data?.name === 'string' && detail.data.name
      ? detail.data.name
      : 'Tag details'

  return (
    <section className='space-y-5' aria-label='Tag details'>
      <div className='flex items-start gap-3'>
        <Button
          type='button'
          variant='outline'
          size='icon'
          aria-label='Back to audience tags'
          onClick={onBack}
        >
          <ArrowLeft />
        </Button>
        <div className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary'>
          <Tag className='size-4' />
        </div>
        <div>
          <h2 className='text-xl font-semibold tracking-tight'>{tagName}</h2>
          <p className='mt-1 text-sm text-muted-foreground'>
            Contact details and every contact currently assigned to this tag.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <h3 className='font-medium'>Tag information</h3>
        </CardHeader>
        <CardContent>
          {detail.isPending ? (
            <div className='flex items-center gap-2 py-4 text-sm text-muted-foreground'>
              <Loader2 className='size-4 animate-spin' />
              Loading tag…
            </div>
          ) : detail.isError ? (
            <div className='space-y-3 py-2'>
              <p role='alert' className='text-sm text-destructive'>
                {contactReadError(detail.error)}
              </p>
              <Button
                variant='outline'
                size='sm'
                onClick={() => void detail.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : (
            <dl className='grid gap-4 rounded-lg border bg-muted/20 p-4 text-sm sm:grid-cols-2'>
              {[
                ['Name', detail.data?.name],
                [
                  'Contacts',
                  typeof detail.data?.contactCount === 'number'
                    ? detail.data.contactCount.toLocaleString()
                    : undefined,
                ],
                ['Description', detail.data?.description],
                ['Color', detail.data?.color],
                ['Created', detail.data?.created_at ?? detail.data?.createdAt],
              ]
                .filter(([, value]) => typeof value === 'string' && value)
                .map(([label, value]) => (
                  <div
                    key={String(label)}
                    className='grid gap-1 sm:grid-cols-[120px_1fr]'
                  >
                    <dt className='font-medium'>{String(label)}</dt>
                    <dd className='text-muted-foreground'>{String(value)}</dd>
                  </div>
                ))}
            </dl>
          )}
        </CardContent>
      </Card>

      <Card className='overflow-hidden py-0'>
        <CardHeader className='flex-row items-center justify-between gap-3 border-b bg-muted/20 px-4 py-3'>
          <div className='flex items-center gap-2'>
            <UsersRound className='size-4' />
            <h3 className='font-medium'>Contacts in this tag</h3>
          </div>
          {!tagContacts.isPending && !tagContacts.isError && (
            <Badge variant='secondary'>
              {(tagContacts.data ?? []).length.toLocaleString()}
            </Badge>
          )}
        </CardHeader>

        <CardContent className='px-0'>
          {tagContacts.isPending ? (
            <div className='flex items-center justify-center gap-2 px-4 py-16 text-sm text-muted-foreground'>
              <Loader2 className='size-4 animate-spin' />
              Loading contacts…
            </div>
          ) : tagContacts.isError ? (
            <div className='space-y-3 px-4 py-12 text-center'>
              <p role='alert' className='text-sm text-destructive'>
                {contactReadError(tagContacts.error)}
              </p>
              <Button
                variant='outline'
                size='sm'
                onClick={() => void tagContacts.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : tagContacts.data?.length ? (
            <div className='overflow-x-auto'>
              <Table>
                <TableHeader>
                  <TableRow className='bg-muted/20 hover:bg-muted/20'>
                    <TableHead>Contact</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Added</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tagContacts.data.map((contact) => (
                    <TableRow key={contact.id || contact.email}>
                      <TableCell className='font-medium'>
                        {contactDisplayName(
                          contact.first,
                          contact.last,
                          contact.email
                        )}
                      </TableCell>
                      <TableCell>
                        <span className='inline-flex items-center gap-2'>
                          <Mail className='size-3.5 text-muted-foreground' />
                          {contact.email}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant='outline'>
                          {contact.status || 'Unknown'}
                        </Badge>
                      </TableCell>
                      <TableCell className='text-muted-foreground'>
                        {formatDate(contact.added)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className='px-4 py-16 text-center text-sm text-muted-foreground'>
              No contacts are assigned to this tag yet.
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
