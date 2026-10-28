import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  ChevronDown,
  Copy,
  House,
  Mail,
  Megaphone,
  Menu,
  PanelLeftClose,
  Search,
  Trash2,
  UsersRound,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { AudienceManagementPage } from './audience-management'
import { AudienceContacts } from './contacts'
import './mailchimp.css'
import { useMailchimpNavigation } from './navigation'
import { AudienceTags } from './tags'

type Campaign = { id: string; name: string; subject: string; body: string }
type View =
  | 'Home'
  | 'Campaigns'
  | 'Audience'
  | 'Tags'
  | 'Analytics'
  | 'AudienceSettings'
  | 'AudienceFields'
  | 'AudienceGroups'
const pagePaths = {
  Home: '/mailchimp-dashboard',
  Audience: '/mailchimp-dashboard/audience/contacts',
  Tags: '/mailchimp-dashboard/audience/tags',
  AudienceSettings: '/mailchimp-dashboard/audience/settings',
  AudienceFields: '/mailchimp-dashboard/audience/fields',
  AudienceGroups: '/mailchimp-dashboard/audience/groups',
} as const
type Detail = { title: string; description: string } | null

const initialCampaigns: Campaign[] = [
  { id: 'draft-1', name: 'Untitled', subject: '', body: '' },
  { id: 'draft-2', name: 'Email Campaign - Mar...', subject: '', body: '' },
  { id: 'draft-3', name: 'Untitled', subject: '', body: '' },
]
const navigation = [
  { label: 'Home', icon: House },
  { label: 'Campaigns', icon: Megaphone },
  { label: 'Audience', icon: UsersRound },
] as const

function BotFiltered() {
  return (
    <span className='mc-bot-filtered'>
      <i />
      Bot filtered data
    </span>
  )
}

function ActionMenu({
  label,
  children,
  className = '',
  ariaLabel,
}: {
  label: ReactNode
  children: ReactNode
  className?: string
  ariaLabel?: string
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type='button'
          aria-label={ariaLabel}
          className={`mc-button ${className}`}
        >
          {label}
          <ChevronDown size={16} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='mc-menu'>
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function readCampaigns(): Campaign[] {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem('murika-mailchimp-drafts') || 'null'
    )
    if (
      Array.isArray(saved) &&
      saved.every(
        (item) =>
          item &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.subject === 'string' &&
          typeof item.body === 'string'
      )
    )
      return saved
  } catch {
    /* Start with the reference drafts when local storage is unavailable. */
  }
  return initialCampaigns
}

export function MailchimpHome({
  view: routeView = 'Home',
}: {
  view?:
    | 'Home'
    | 'Audience'
    | 'Tags'
    | 'AudienceSettings'
    | 'AudienceFields'
    | 'AudienceGroups'
}) {
  const navigate = useNavigate()
  const navigationState = useMailchimpNavigation()
  const { search, setSearch } = navigationState
  const view: View = routeView === 'Home' ? navigationState.view : routeView
  function navigateTo(next: View) {
    if (
      next === 'Home' ||
      next === 'Audience' ||
      next === 'Tags' ||
      next === 'AudienceSettings' ||
      next === 'AudienceFields' ||
      next === 'AudienceGroups'
    ) {
      void navigate({ to: pagePaths[next] })
    } else {
      navigationState.setView(next)
      if (routeView !== 'Home') void navigate({ to: pagePaths.Home })
    }
  }
  const [showDrafts, setShowDrafts] = useState(true)
  const [period, setPeriod] = useState('Last 30 days')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [campaigns, setCampaigns] = useState<Campaign[]>(readCampaigns)
  const [editor, setEditor] = useState<Campaign | null>(null)
  const [detail, setDetail] = useState<Detail>(null)
  const [pendingDelete, setPendingDelete] = useState<Campaign | null>(null)
  const isAudienceView = [
    'Audience',
    'Tags',
    'AudienceSettings',
    'AudienceFields',
    'AudienceGroups',
  ].includes(view)

  const filteredCampaigns = showDrafts
    ? campaigns.filter((campaign) =>
        campaign.name.toLowerCase().includes(search.toLowerCase())
      )
    : []

  function updateCampaigns(next: Campaign[]) {
    setCampaigns(next)
    try {
      localStorage.setItem('murika-mailchimp-drafts', JSON.stringify(next))
    } catch {
      /* Drafts remain available for this session. */
    }
  }

  function createEmail() {
    setEditor({ id: crypto.randomUUID(), name: '', subject: '', body: '' })
  }

  function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor) return
    const saved = { ...editor, name: editor.name.trim() || 'Untitled' }
    const exists = campaigns.some((campaign) => campaign.id === saved.id)
    updateCampaigns(
      exists
        ? campaigns.map((campaign) =>
            campaign.id === saved.id ? saved : campaign
          )
        : [saved, ...campaigns]
    )
    setEditor(null)
    setShowDrafts(true)
    toast.success('Email draft saved')
  }

  function closeNavigation() {
    setSidebarOpen(false)
    setSearch('')
  }

  const audience = (
    <section
      className='mc-card mc-audience'
      aria-labelledby='mc-audience-title'
    >
      <div className='mc-card-heading'>
        <h2 id='mc-audience-title'>Audience</h2>
        <button
          className='mc-button mc-button-small'
          onClick={() => navigateTo('Analytics')}
        >
          Audience analytics
          <ArrowRight size={17} />
        </button>
      </div>
      <div className='mc-audience-metric mc-audience-total'>
        <span
          className='mc-metric-label'
          title='The total number of contacts in your audience'
        >
          Total contacts
        </span>
        <div>
          <strong>135</strong>
          <span>–</span>
        </div>
      </div>
      <div className='mc-audience-metric mc-audience-growth'>
        <span
          className='mc-metric-label'
          title='New subscribers minus unsubscribed contacts during the selected period'
        >
          Net subscriber growth
        </span>
        <div>
          <strong>0</strong>
          <span>–</span>
        </div>
      </div>
      <div className='mc-audience-rule' />
    </section>
  )

  const campaignTable = (
    <section
      className='mc-card mc-campaigns'
      aria-labelledby='mc-campaigns-title'
    >
      <div className='mc-campaigns-heading'>
        <h2 id='mc-campaigns-title'>
          {view === 'Campaigns' ? 'All campaigns' : 'Recent campaigns'}
        </h2>
        <BotFiltered />
        <div className='mc-campaign-controls'>
          <label className='mc-draft-control'>
            Show drafts
            <button
              type='button'
              role='switch'
              aria-label='Show drafts'
              aria-checked={showDrafts}
              className='mc-switch'
              onClick={() => setShowDrafts(!showDrafts)}
            >
              <span />
            </button>
          </label>
          <span className='mc-email-tag'>Email</span>
        </div>
        {view === 'Home' && (
          <button
            className='mc-button mc-button-small mc-all-campaigns'
            onClick={() => navigateTo('Campaigns')}
          >
            All campaigns
            <ArrowRight size={17} />
          </button>
        )}
      </div>
      <div className='mc-table-scroll'>
        <table className='mc-table'>
          <thead>
            <tr>
              <th scope='col'>Name</th>
              <th scope='col'>Status</th>
              <th scope='col'>Recipients</th>
              <th scope='col'>Open rate</th>
              <th scope='col'>Click rate</th>
              <th scope='col'>
                <span className='mc-visually-hidden'>Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredCampaigns.map((campaign) => (
              <tr key={campaign.id}>
                <td>
                  <button
                    className='mc-campaign-name'
                    onClick={() => setEditor({ ...campaign })}
                  >
                    <Mail size={16} />
                    <span title={campaign.name}>{campaign.name}</span>
                  </button>
                </td>
                <td>
                  <span className='mc-status'>Draft</span>
                </td>
                <td>--</td>
                <td>--</td>
                <td>--</td>
                <td>
                  <div className='mc-split-button'>
                    <button
                      className='mc-button mc-button-small'
                      onClick={() => setEditor({ ...campaign })}
                    >
                      Edit
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          className='mc-button mc-button-small mc-row-menu'
                          aria-label={`More actions for ${campaign.name}`}
                        >
                          <ChevronDown size={16} />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align='end' className='mc-menu'>
                        <DropdownMenuItem
                          onSelect={() => {
                            updateCampaigns([
                              {
                                ...campaign,
                                id: crypto.randomUUID(),
                                name: `${campaign.name} (copy)`,
                              },
                              ...campaigns,
                            ])
                            toast.success('Campaign duplicated')
                          }}
                        >
                          <Copy />
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => setPendingDelete(campaign)}
                        >
                          <Trash2 />
                          Delete draft
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filteredCampaigns.length && (
          <div className='mc-table-empty'>
            <Mail size={25} />
            <strong>
              {search ? 'No matching campaigns' : 'No campaigns to show'}
            </strong>
            <span>
              {search
                ? 'Try a different campaign name.'
                : showDrafts
                  ? 'Create an email to get started.'
                  : 'Turn on Show drafts to see your draft campaigns.'}
            </span>
          </div>
        )}
      </div>
    </section>
  )

  const snapshot = (
    <section
      className='mc-card mc-snapshot'
      aria-labelledby='mc-snapshot-title'
    >
      <div className='mc-card-heading'>
        <div className='mc-snapshot-title'>
          <h2 id='mc-snapshot-title'>Marketing snapshot</h2>
          <BotFiltered />
        </div>
        <button
          className='mc-button mc-button-small'
          onClick={() => navigateTo('Analytics')}
        >
          Marketing dashboard
          <ArrowRight size={17} />
        </button>
      </div>
      <div className='mc-snapshot-empty'>
        <strong>No emails yet</strong>
        <p>There is no data available for the filters provided.</p>
        <button className='mc-button' onClick={createEmail}>
          Create email
        </button>
      </div>
    </section>
  )

  return (
    <div className={cn('mc-app', sidebarCollapsed && 'mc-sidebar-collapsed')}>
      <a
        className='mc-skip-link'
        href={view === 'Audience' ? '#mc-contacts-main' : '#mc-main'}
      >
        Skip to content
      </a>
      <header className='mc-topbar'>
        <div className='mc-brand'>
          <button
            className='mc-icon-button mc-mobile-menu'
            aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={sidebarOpen}
            aria-controls='mc-sidebar'
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Menu />
          </button>
          <Link
            className='mc-logo'
            aria-label='Murika home'
            to={pagePaths.Home}
            onClick={() => navigationState.setView('Home')}
          >
            <span className='mc-wordmark'>murika</span>
          </Link>
        </div>
        <div className='mc-search'>
          <Search size={21} />
          <input
            aria-label='Search campaigns'
            placeholder='Search...'
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              if (view !== 'Home' && view !== 'Campaigns')
                navigateTo('Campaigns')
            }}
          />
          {search && (
            <button
              className='mc-icon-button'
              aria-label='Clear search'
              onClick={() => setSearch('')}
            >
              <X size={16} />
            </button>
          )}
        </div>
        <div className='mc-topbar-actions'>
          <button
            className='mc-icon-button mc-invite'
            aria-label='Invite a team member'
            onClick={() =>
              setDetail({
                title: 'Invite your team',
                description:
                  'Manage your Mailchimp account and team permissions from your account settings.',
              })
            }
          >
            <UsersRound size={21} />
            <span>+</span>
          </button>
          <button
            className='mc-button mc-expert-help'
            onClick={() =>
              setDetail({
                title: 'Live expert help',
                description:
                  'Get help with your campaigns, audience, and account from the Mailchimp support team.',
              })
            }
          >
            <i />
            Live expert help
          </button>
          <div className='mc-admin-profile'>
            <ProfileDropdown />
          </div>
        </div>
      </header>
      {sidebarOpen && (
        <button
          className='mc-sidebar-overlay'
          aria-label='Close navigation'
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        id='mc-sidebar'
        className={cn('mc-sidebar', sidebarOpen && 'mc-sidebar-open')}
        aria-label='Main navigation'
      >
        <nav>
          {navigation.map(({ label, icon: Icon }) => {
            const content = (
              <>
                <Icon
                  size={20}
                  strokeWidth={1.65}
                  fill={
                    label === 'Home' && view === 'Home'
                      ? 'currentColor'
                      : 'none'
                  }
                />
                <span>{label}</span>
              </>
            )
            const className = cn(
              'mc-nav-item',
              (label === view || (label === 'Audience' && isAudienceView)) &&
                'mc-nav-active'
            )
            return label === 'Audience' ? (
              <Link
                key={label}
                to={pagePaths.Audience}
                className={className}
                aria-current={isAudienceView ? 'page' : undefined}
                aria-expanded={isAudienceView}
                aria-controls='mc-audience-tags-nav'
                title={label}
                onClick={closeNavigation}
              >
                {content}
              </Link>
            ) : (
              <button
                key={label}
                className={className}
                aria-current={label === view ? 'page' : undefined}
                title={label}
                onClick={() => {
                  closeNavigation()
                  navigateTo(label)
                }}
              >
                {content}
              </button>
            )
          })}
          {isAudienceView && (
            <Link
              to={pagePaths.Tags}
              id='mc-audience-tags-nav'
              className={cn(
                'mc-nav-item mc-tags-nav',
                view === 'Tags' && 'mc-nav-active'
              )}
              aria-current={view === 'Tags' ? 'page' : undefined}
              onClick={closeNavigation}
            >
              <span>Tags</span>
            </Link>
          )}
        </nav>
        <button
          className='mc-collapse mc-icon-button'
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        >
          <PanelLeftClose size={21} />
        </button>
      </aside>
      <div className='mc-workspace'>
        {view === 'Tags' && <AudienceTags />}
        {view === 'AudienceSettings' && (
          <AudienceManagementPage page='settings' />
        )}
        {view === 'AudienceFields' && <AudienceManagementPage page='fields' />}
        {view === 'AudienceGroups' && <AudienceManagementPage page='groups' />}
        {view === 'Audience' && (
          <AudienceContacts
            onAnalytics={() => navigateTo('Analytics')}
            onManageTags={() => navigateTo('Tags')}
            onImport={() =>
              void navigate({ to: '/mailchimp-dashboard/audience/import' })
            }
            onAudiencePage={(page) =>
              navigateTo(
                page === 'settings'
                  ? 'AudienceSettings'
                  : page === 'fields'
                    ? 'AudienceFields'
                    : 'AudienceGroups'
              )
            }
          />
        )}
        {!isAudienceView && (
          <>
            <div className='mc-pagebar'>
              <h1>{view}</h1>
              <div className='mc-page-actions'>
                <ActionMenu
                  className='mc-date-select'
                  label={
                    <>
                      <span>{period}</span>
                      <CalendarDays size={19} />
                    </>
                  }
                >
                  {[
                    'Last 7 days',
                    'Last 30 days',
                    'Last 90 days',
                    'This year',
                  ].map((option) => (
                    <DropdownMenuItem
                      key={option}
                      onSelect={() => setPeriod(option)}
                    >
                      {option}
                      {period === option && (
                        <Check size={15} className='mc-selected-check' />
                      )}
                    </DropdownMenuItem>
                  ))}
                </ActionMenu>
                <span className='mc-action-divider' />
                <ActionMenu label='Quick actions'>
                  <DropdownMenuItem onSelect={createEmail}>
                    <Mail />
                    Create email
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigateTo('Campaigns')}>
                    <Megaphone />
                    View campaigns
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigateTo('Audience')}>
                    <UsersRound />
                    View audience
                  </DropdownMenuItem>
                </ActionMenu>
                <button
                  className='mc-button mc-button-primary'
                  onClick={createEmail}
                >
                  Create email
                </button>
              </div>
            </div>
            <main id='mc-main' className='mc-main'>
              {(view === 'Home' || view === 'Analytics') && snapshot}
              {view === 'Home' && (
                <div className='mc-overview-grid'>
                  {audience}
                  {campaignTable}
                </div>
              )}
              {view === 'Campaigns' && campaignTable}
              {view === 'Analytics' && (
                <div className='mc-analytics-note'>
                  <BarChart3 size={22} />
                  <div>
                    <h2>Your next campaign starts here</h2>
                    <p>
                      Once an email has been sent, its performance will appear
                      in your marketing snapshot.
                    </p>
                  </div>
                  <button className='mc-button' onClick={createEmail}>
                    Create email
                  </button>
                </div>
              )}
              {view === 'Home' && (
                <section
                  className='mc-card mc-next-panel'
                  aria-label='Marketing resources'
                >
                  <div className='mc-next-panel-inner'>
                    <h2>Make your next big move</h2>
                    <p>
                      Bring your ideas to life with your next email campaign.
                    </p>
                    <button className='mc-button' onClick={createEmail}>
                      Create email
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </section>
              )}
            </main>
          </>
        )}
      </div>
      <Dialog
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open) setEditor(null)
        }}
      >
        <DialogContent className='mc-dialog'>
          <DialogHeader>
            <DialogTitle>
              {campaigns.some((campaign) => campaign.id === editor?.id)
                ? 'Edit email'
                : 'Create email'}
            </DialogTitle>
            <DialogDescription>
              Build your email and save it as a draft.
            </DialogDescription>
          </DialogHeader>
          {editor && (
            <form className='mc-editor-form' onSubmit={saveDraft}>
              <label>
                Campaign name
                <input
                  autoFocus
                  value={editor.name}
                  placeholder='Untitled'
                  onChange={(event) =>
                    setEditor({ ...editor, name: event.target.value })
                  }
                  maxLength={150}
                />
              </label>
              <label>
                Subject line
                <input
                  value={editor.subject}
                  placeholder='Give your email a subject'
                  onChange={(event) =>
                    setEditor({ ...editor, subject: event.target.value })
                  }
                  maxLength={200}
                />
              </label>
              <label>
                Email content
                <textarea
                  value={editor.body}
                  placeholder='What would you like to share with your audience?'
                  onChange={(event) =>
                    setEditor({ ...editor, body: event.target.value })
                  }
                  rows={7}
                />
              </label>
              <div className='mc-dialog-actions'>
                <button
                  className='mc-button'
                  type='button'
                  onClick={() => setEditor(null)}
                >
                  Cancel
                </button>
                <button className='mc-button mc-button-primary' type='submit'>
                  Save draft
                </button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) setDetail(null)
        }}
      >
        <DialogContent className='mc-dialog'>
          <DialogHeader>
            <DialogTitle>{detail?.title}</DialogTitle>
            <DialogDescription>{detail?.description}</DialogDescription>
          </DialogHeader>
          <p className='mc-detail-note'>
            Connect with your live account to use this feature in Mailchimp.
          </p>
          <div className='mc-dialog-actions'>
            <button className='mc-button' onClick={() => setDetail(null)}>
              Close
            </button>
            <a
              className='mc-button mc-button-primary'
              href='https://login.mailchimp.com/'
              target='_blank'
              rel='noreferrer'
            >
              Open Mailchimp
              <ArrowRight size={16} />
            </a>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null)
        }}
      >
        <DialogContent className='mc-dialog'>
          <DialogHeader>
            <DialogTitle>Delete draft?</DialogTitle>
            <DialogDescription>
              “{pendingDelete?.name}” will be removed from your saved drafts.
            </DialogDescription>
          </DialogHeader>
          <div className='mc-dialog-actions'>
            <button
              className='mc-button'
              onClick={() => setPendingDelete(null)}
            >
              Cancel
            </button>
            <button
              className='mc-button mc-button-danger'
              onClick={() => {
                updateCampaigns(
                  campaigns.filter(
                    (campaign) => campaign.id !== pendingDelete?.id
                  )
                )
                setPendingDelete(null)
                toast.success('Draft deleted')
              }}
            >
              Delete draft
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
