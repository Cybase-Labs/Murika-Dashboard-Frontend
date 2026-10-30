import { useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { toast } from 'sonner'
import { createAudience, getAudience, updateAudience } from '@/api/campaigns'
import { contactReadError, contactWriteError } from '@/api/contact-list'
import type { CreateAudienceDTO } from '@/api/types/campaigns'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useMarketingTags, useAudienceSelection } from './use-contact-list'

type AudienceManagementPageName = 'settings' | 'fields' | 'groups'
type AudienceFormMode = 'create' | 'edit' | null

const contactsPath = '/mailchimp-dashboard/audience/contacts' as const
const defaultFields = [
  { label: 'First Name', type: 'Text', merge: '{{firstName}}' },
  { label: 'Last Name', type: 'Text', merge: '{{lastName}}' },
  { label: 'Location', type: 'Text', merge: '{{location}}' },
  { label: 'Unsubscribe URL', type: 'System URL', merge: '{{unsubscribeUrl}}' },
]

export function AudienceManagementPage({
  page,
}: {
  page: AudienceManagementPageName
}) {
  const { audiences, options, audienceId, selectAudience } =
    useAudienceSelection()
  const audienceOption = options.find((item) => item.id === audienceId)
  const audienceDetails = useQuery({
    queryKey: ['marketing', 'audience', audienceId],
    queryFn: () => getAudience(audienceId),
    enabled: page === 'settings' && !!audienceId,
    retry: false,
  })
  const audience = audienceDetails.data ?? audienceOption
  const queryClient = useQueryClient()
  const tags = useMarketingTags(audienceId, page === 'groups' && !!audienceId)
  const [audienceFormMode, setAudienceFormMode] =
    useState<AudienceFormMode>(null)
  const [audienceName, setAudienceName] = useState('')
  const [audienceDescription, setAudienceDescription] = useState('')
  const [senderName, setSenderName] = useState('')
  const [senderEmail, setSenderEmail] = useState('')
  const [replyToEmail, setReplyToEmail] = useState('')
  const [audienceError, setAudienceError] = useState('')
  const [savingAudience, setSavingAudience] = useState(false)

  function openAudienceForm(mode: Exclude<AudienceFormMode, null>) {
    setAudienceError('')
    setAudienceName(mode === 'edit' ? (audience?.name ?? '') : '')
    setAudienceDescription(mode === 'edit' ? (audience?.description ?? '') : '')
    setSenderName(mode === 'edit' ? (audience?.defaultSenderName ?? '') : '')
    setSenderEmail(mode === 'edit' ? (audience?.defaultSenderEmail ?? '') : '')
    setReplyToEmail(mode === 'edit' ? (audience?.replyToEmail ?? '') : '')
    setAudienceFormMode(mode)
  }

  function audienceErrorMessage(error: unknown) {
    if (isAxiosError(error)) {
      const response = error.response?.data
      if (response && typeof response === 'object' && 'message' in response) {
        const message = response.message
        if (typeof message === 'string') return message
      }
    }
    return contactWriteError(error)
  }

  async function submitAudience(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingAudience) return
    const payload: CreateAudienceDTO = {
      name: audienceName.trim(),
      description: audienceDescription.trim(),
      defaultSenderName: senderName.trim(),
      defaultSenderEmail: senderEmail.trim(),
      replyToEmail: replyToEmail.trim(),
    }
    setSavingAudience(true)
    setAudienceError('')
    try {
      let audienceId = ''
      if (audienceFormMode === 'edit' && audience) {
        await updateAudience(audience.id, payload)
        audienceId = audience.id
      } else {
        audienceId = (await createAudience(payload)).id
      }
      selectAudience(audienceId)
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['contact-list', 'audiences'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['marketing', 'audiences'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['marketing', 'audience', audienceId],
        }),
      ])
      setAudienceFormMode(null)
      toast.success(
        audienceFormMode === 'edit' ? 'Audience updated.' : 'Audience created.'
      )
    } catch (error) {
      setAudienceError(audienceErrorMessage(error))
    } finally {
      setSavingAudience(false)
    }
  }

  const title =
    page === 'settings'
      ? 'Audience settings'
      : page === 'fields'
        ? 'Audience fields and merge tags'
        : 'Groups'

  return (
    <section className='mc-audience-management'>
      <header className='mc-audience-management-header'>
        <div>
          <nav aria-label='Breadcrumb' className='mc-audience-breadcrumb'>
            <Link to={contactsPath}>Contacts</Link>
            {page !== 'settings' && (
              <>
                <span>/</span>
                {page === 'fields' ? (
                  <Link to='/mailchimp-dashboard/audience/settings'>
                    Audience settings
                  </Link>
                ) : (
                  <span>Groups</span>
                )}
              </>
            )}
          </nav>
          <h1>{title}</h1>
          {audience && (
            <p className='mc-audience-management-current'>{audience.name}</p>
          )}
        </div>
        {page === 'settings' ? (
          <button
            className='mc-button mc-button-primary'
            disabled={
              !!audience &&
              (audienceDetails.isLoading || audienceDetails.isError)
            }
            onClick={() => openAudienceForm(audience ? 'edit' : 'create')}
          >
            {audience
              ? audienceDetails.isLoading
                ? 'Loading audience…'
                : 'Edit audience'
              : 'Create audience'}
          </button>
        ) : null}
      </header>

      {page === 'settings' && (
        <main className='mc-audience-settings-content'>
          {options.length > 1 && (
            <label className='mc-audience-selector'>
              Selected audience
              <select
                value={audienceId}
                onChange={(event) => selectAudience(event.target.value)}
              >
                <option value=''>Choose an audience</option>
                {options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {audiences.isError && (
            <p className='mc-audience-management-note' role='alert'>
              {contactReadError(audiences.error)}{' '}
              <button
                className='mc-audience-text-action'
                onClick={() => void audiences.refetch()}
              >
                Retry
              </button>
            </p>
          )}
          {audienceDetails.isError && (
            <p className='mc-audience-management-note' role='alert'>
              {contactReadError(audienceDetails.error)}{' '}
              <button
                className='mc-audience-text-action'
                onClick={() => void audienceDetails.refetch()}
              >
                Retry audience details
              </button>
            </p>
          )}
          {audiences.isSuccess && !options.length && (
            <p className='mc-audience-management-note'>
              No active audience is available. Create one to start adding
              contacts and preparing campaigns.
            </p>
          )}
          <section className='mc-audience-settings-card'>
            <div className='mc-audience-setting-row'>
              <span>Audience name</span>
              <strong>{audience?.name ?? 'Select an audience'}</strong>
              <span />
            </div>
            <div className='mc-audience-setting-row'>
              <span>Description</span>
              <strong>{audience?.description || '—'}</strong>
              <span />
            </div>
            <div className='mc-audience-setting-row'>
              <span>Default sender</span>
              <strong>
                {audience?.defaultSenderName || '—'}
                {audience?.defaultSenderEmail
                  ? ` <${audience.defaultSenderEmail}>`
                  : ''}
              </strong>
              <span />
            </div>
            <div className='mc-audience-setting-row'>
              <span>Reply-to email</span>
              <strong>{audience?.replyToEmail || '—'}</strong>
              <span />
            </div>
            <Link
              className='mc-audience-setting-row mc-audience-setting-link'
              to='/mailchimp-dashboard/audience/fields'
            >
              <span>Audience fields and merge tags</span>
              <strong>View documented fields</strong>
              <span aria-hidden='true'>→</span>
            </Link>
            <div className='mc-audience-setting-row'>
              <span>Audience ID</span>
              <code>{audienceId || '—'}</code>
              <button
                className='mc-audience-text-action'
                disabled={!audienceId}
                onClick={() => void navigator.clipboard.writeText(audienceId)}
              >
                Copy
              </button>
            </div>
          </section>
        </main>
      )}

      {page === 'fields' && (
        <main className='mc-audience-fields-content'>
          <table>
            <thead>
              <tr>
                <th>Field label</th>
                <th>Data type</th>
                <th>Merge tag</th>
                <th>Availability</th>
              </tr>
            </thead>
            <tbody>
              {defaultFields.map((field) => (
                <tr key={field.label}>
                  <td>{field.label}</td>
                  <td>{field.type}</td>
                  <td>{field.merge}</td>
                  <td>Supported contact data</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className='mc-audience-management-note'>
            These are the personalization tokens documented by the marketing
            API. Custom audience field management is not documented yet.
          </p>
        </main>
      )}

      {page === 'groups' && (
        <main className='mc-audience-groups-content'>
          <section className='mc-audience-groups-empty'>
            <div>
              <h2>Groups are not supported by the marketing API yet</h2>
              <p>
                You can organize contacts with audience tags today. Tags are
                saved on the backend and can be used to target campaigns, but
                they are not signup-form groups.
              </p>
              <Link
                className='mc-button mc-button-primary'
                to='/mailchimp-dashboard/audience/tags'
              >
                Manage audience tags
              </Link>
              {audienceId && (
                <div className='mc-audience-supported-tags'>
                  <h3>Current audience tags</h3>
                  {tags.isPending ? (
                    <p>Loading tags…</p>
                  ) : tags.isError ? (
                    <p role='alert'>
                      {contactReadError(tags.error)}{' '}
                      <button
                        className='mc-audience-text-action'
                        onClick={() => void tags.refetch()}
                      >
                        Retry
                      </button>
                    </p>
                  ) : tags.data?.length ? (
                    <ul>
                      {tags.data.map((tag) => (
                        <li key={tag.id}>{tag.name}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>No tags have been created for this audience yet.</p>
                  )}
                </div>
              )}
            </div>
          </section>
          <p className='mc-audience-management-note'>
            To add native groups and signup-form options, the backend needs a
            dedicated groups API.
          </p>
        </main>
      )}

      <Dialog
        open={audienceFormMode !== null}
        onOpenChange={(open) => {
          if (!open && !savingAudience) setAudienceFormMode(null)
        }}
      >
        <DialogContent className='mc-dialog mc-audience-form-dialog'>
          <DialogHeader>
            <DialogTitle>
              {audienceFormMode === 'edit'
                ? 'Edit audience'
                : 'Create audience'}
            </DialogTitle>
            <DialogDescription>
              The sender email must be authorized by the configured email
              provider.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitAudience}>
            <label className='mc-audience-group-name'>
              Audience name
              <input
                autoFocus
                maxLength={160}
                minLength={2}
                required
                value={audienceName}
                onChange={(event) => setAudienceName(event.target.value)}
              />
            </label>
            <label className='mc-audience-group-name'>
              Description (optional)
              <textarea
                rows={3}
                value={audienceDescription}
                onChange={(event) => setAudienceDescription(event.target.value)}
              />
            </label>
            <label className='mc-audience-group-name'>
              Default sender name
              <input
                required
                value={senderName}
                onChange={(event) => setSenderName(event.target.value)}
              />
            </label>
            <label className='mc-audience-group-name'>
              Default sender email
              <input
                required
                type='email'
                value={senderEmail}
                onChange={(event) => setSenderEmail(event.target.value)}
              />
            </label>
            <label className='mc-audience-group-name'>
              Reply-to email
              <input
                required
                type='email'
                value={replyToEmail}
                onChange={(event) => setReplyToEmail(event.target.value)}
              />
            </label>
            {audienceError && <p role='alert'>{audienceError}</p>}
            <footer>
              <button
                className='mc-button'
                disabled={savingAudience}
                onClick={() => setAudienceFormMode(null)}
                type='button'
              >
                Cancel
              </button>
              <button
                className='mc-button mc-button-primary'
                disabled={savingAudience}
                type='submit'
              >
                {savingAudience
                  ? 'Saving…'
                  : audienceFormMode === 'edit'
                    ? 'Save changes'
                    : 'Create audience'}
              </button>
            </footer>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}
