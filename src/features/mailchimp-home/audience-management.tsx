import { useState, type FormEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { Plus, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAudienceSelection } from './use-contact-list'

type AudienceManagementPageName = 'settings' | 'fields' | 'groups'
type GroupOption = { id: number; value: string }
type Group = {
  name: string
  type: string
  options: string[]
}

const contactsPath = '/mailchimp-dashboard/audience/contacts' as const
const defaultFields = [
  { label: 'Email Address', type: 'Email', merge: '*|EMAIL|* OR *|MERGE0|*' },
  { label: 'First Name', type: 'Text', merge: '*|FNAME|* OR *|MERGE1|*' },
  { label: 'Last Name', type: 'Text', merge: '*|LNAME|* OR *|MERGE2|*' },
  { label: 'Address', type: 'Address', merge: '*|ADDRESS|* OR *|MERGE3|*' },
  { label: 'Phone Number', type: 'Phone', merge: '*|PHONE|* OR *|MERGE4|*' },
  { label: 'Birthday', type: 'Birthday', merge: '*|BIRTHDAY|* OR *|MERGE5|*' },
  { label: 'Company', type: 'Text', merge: '*|COMPANY|* OR *|MERGE6|*' },
]

export function AudienceManagementPage({
  page,
}: {
  page: AudienceManagementPageName
}) {
  const { options, audienceId } = useAudienceSelection()
  const audience = options.find((item) => item.id === audienceId)
  const [createGroupOpen, setCreateGroupOpen] = useState(false)
  const [groupType, setGroupType] = useState('Checkboxes')
  const [groupName, setGroupName] = useState('')
  const [groupOptions, setGroupOptions] = useState<GroupOption[]>([
    { id: 1, value: '' },
  ])
  const [groups, setGroups] = useState<Group[]>([])
  const [createFieldOpen, setCreateFieldOpen] = useState(false)

  function addGroupOption() {
    setGroupOptions((previous) => [
      ...previous,
      {
        id: Math.max(0, ...previous.map((option) => option.id)) + 1,
        value: '',
      },
    ])
  }

  function submitGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = groupName.trim()
    const values = groupOptions
      .map((option) => option.value.trim())
      .filter(Boolean)
    if (!name || !values.length) return
    setGroups((previous) => [
      ...previous,
      { name, type: groupType, options: values },
    ])
    setCreateGroupOpen(false)
    setGroupName('')
    setGroupType('Checkboxes')
    setGroupOptions([{ id: 1, value: '' }])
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
        {page === 'fields' ? (
          <button
            className='mc-button mc-button-primary'
            onClick={() => setCreateFieldOpen(true)}
          >
            Create a new field
          </button>
        ) : page === 'groups' ? (
          <button
            className='mc-button mc-button-primary'
            onClick={() => setCreateGroupOpen(true)}
          >
            Create group
          </button>
        ) : null}
      </header>

      {page === 'settings' && (
        <main className='mc-audience-settings-content'>
          <section className='mc-audience-settings-card'>
            <div className='mc-audience-setting-row'>
              <span>Audience name</span>
              <strong>{audience?.name ?? 'Select an audience'}</strong>
              <button
                className='mc-audience-text-action'
                disabled
                title='Audience settings are not connected for editing yet.'
              >
                Edit
              </button>
            </div>
            <Link
              className='mc-audience-setting-row mc-audience-setting-link'
              to='/mailchimp-dashboard/audience/fields'
            >
              <span>Audience fields and merge tags</span>
              <strong>Edit audience fields</strong>
              <span aria-hidden='true'>→</span>
            </Link>
            <div className='mc-audience-setting-row'>
              <span>Webhooks</span>
              <span />
              <span className='mc-audience-muted'>Not configured</span>
            </div>
            <div className='mc-audience-setting-row'>
              <span>Google Analytics on archive pages</span>
              <span />
              <button
                className='mc-audience-text-action'
                disabled
                title='Audience settings are not connected for editing yet.'
              >
                Edit
              </button>
            </div>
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
          <h2>Email settings (audience-wide defaults)</h2>
          <section className='mc-audience-settings-card'>
            {[
              'Default from email address',
              'Default from name',
              'Required email footer content',
              'Subscriber notification emails',
              'Email campaign URL',
              'Archive Bar',
              'Email Beamer',
            ].map((label) => (
              <div className='mc-audience-setting-row' key={label}>
                <span>{label}</span>
                <span className='mc-audience-muted'>Not configured</span>
                <button
                  className='mc-audience-text-action'
                  disabled
                  title='Audience settings are not connected for editing yet.'
                >
                  {label === 'Archive Bar' || label === 'Email Beamer'
                    ? 'Manage'
                    : 'Edit'}
                </button>
              </div>
            ))}
          </section>
          <p className='mc-audience-management-note'>
            Audience settings are shown for reference. Editing these settings is
            not connected yet.
          </p>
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
                <th>Default merge tag value</th>
                <th aria-label='Actions' />
              </tr>
            </thead>
            <tbody>
              {defaultFields.map((field) => (
                <tr key={field.label}>
                  <td>{field.label}</td>
                  <td>{field.type}</td>
                  <td>{field.merge}</td>
                  <td />
                  <td>
                    {field.label !== 'Email Address' && (
                      <button
                        className='mc-button mc-audience-field-menu'
                        aria-label={`Actions for ${field.label}`}
                        onClick={() => setCreateFieldOpen(true)}
                      >
                        ⋮
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </main>
      )}

      {page === 'groups' && (
        <main className='mc-audience-groups-content'>
          {groups.length ? (
            <div className='mc-audience-groups-list'>
              {groups.map((group) => (
                <article key={group.name}>
                  <h2>{group.name}</h2>
                  <p>{group.type}</p>
                  <ul>
                    {group.options.map((option) => (
                      <li key={option}>{option}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          ) : (
            <section className='mc-audience-groups-empty'>
              <div>
                <h2>Create your first group</h2>
                <p>
                  Your groups will appear here. They allow the people who
                  receive your marketing to tell you what they’re interested in.
                </p>
                <ul>
                  <li>Let your contacts tell you what messages they want</li>
                  <li>Personalize your marketing to match their preferences</li>
                </ul>
                <button
                  className='mc-button mc-button-primary'
                  onClick={() => setCreateGroupOpen(true)}
                >
                  Create group
                </button>
              </div>
              <div className='mc-audience-groups-art' aria-hidden='true'>
                <span>● ● ●</span>
                <span>● ● ●</span>
              </div>
            </section>
          )}
          <p className='mc-audience-management-note'>
            Groups are currently a local UI preview and are not saved to the
            backend.
          </p>
        </main>
      )}

      <Dialog open={createGroupOpen} onOpenChange={setCreateGroupOpen}>
        <DialogContent className='mc-dialog mc-audience-create-group-dialog'>
          <DialogHeader>
            <DialogTitle>Create group</DialogTitle>
            <DialogDescription className='sr-only'>
              Set the group type, category, and selectable options.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitGroup}>
            <fieldset>
              <legend>Group type</legend>
              <p>How should we show group options on your signup form?</p>
              {[
                ['Checkboxes', 'Contacts may select more than one.'],
                ['Radio buttons', 'Contacts may only select one.'],
                ['Dropdown', 'Contacts may only select one.'],
                ['Hidden', "Don't show this group on my signup form."],
              ].map(([value, description]) => (
                <label className='mc-audience-group-type' key={value}>
                  <input
                    type='radio'
                    name='groupType'
                    value={value}
                    checked={groupType === value}
                    onChange={() => setGroupType(value)}
                  />
                  <span>
                    {value}
                    <small>{description}</small>
                  </span>
                </label>
              ))}
            </fieldset>
            <label className='mc-audience-group-name'>
              Group category
              <input
                value={groupName}
                onChange={(event) => setGroupName(event.target.value)}
                placeholder='Favorite Ice Cream'
                required
              />
            </label>
            <fieldset className='mc-audience-group-options'>
              <legend>Group options</legend>
              {groupOptions.map((option, index) => (
                <div key={option.id}>
                  <span aria-hidden='true'>⠿</span>
                  <input
                    aria-label={`Group option ${index + 1}`}
                    value={option.value}
                    onChange={(event) =>
                      setGroupOptions((previous) =>
                        previous.map((item) =>
                          item.id === option.id
                            ? { ...item, value: event.target.value }
                            : item
                        )
                      )
                    }
                    placeholder='Strawberry'
                    required={index === 0}
                  />
                  {groupOptions.length > 1 && (
                    <button
                      type='button'
                      className='mc-button'
                      aria-label={`Remove option ${index + 1}`}
                      onClick={() =>
                        setGroupOptions((previous) =>
                          previous.filter((item) => item.id !== option.id)
                        )
                      }
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type='button'
                className='mc-audience-add-option'
                onClick={addGroupOption}
              >
                <Plus size={16} /> Add option
              </button>
            </fieldset>
            <footer>
              <button
                type='button'
                className='mc-button'
                onClick={() => setCreateGroupOpen(false)}
              >
                Cancel
              </button>
              <button type='submit' className='mc-button mc-button-primary'>
                Create group
              </button>
            </footer>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={createFieldOpen} onOpenChange={setCreateFieldOpen}>
        <DialogContent className='mc-dialog'>
          <DialogHeader>
            <DialogTitle>
              {page === 'fields'
                ? 'Create a new field'
                : 'Edit audience setting'}
            </DialogTitle>
            <DialogDescription>
              This editor is a UI preview. Audience fields and settings are not
              saved to the backend yet.
            </DialogDescription>
          </DialogHeader>
          <label className='mc-audience-group-name'>
            Field label
            <input placeholder='Enter a field label' />
          </label>
          <label className='mc-audience-group-name'>
            Data type
            <select defaultValue='Text'>
              <option>Text</option>
              <option>Number</option>
              <option>Date</option>
              <option>Address</option>
              <option>Phone</option>
            </select>
          </label>
          <footer>
            <button
              className='mc-button'
              onClick={() => setCreateFieldOpen(false)}
            >
              Cancel
            </button>
            <button
              className='mc-button mc-button-primary'
              onClick={() => setCreateFieldOpen(false)}
            >
              Done
            </button>
          </footer>
        </DialogContent>
      </Dialog>
    </section>
  )
}
