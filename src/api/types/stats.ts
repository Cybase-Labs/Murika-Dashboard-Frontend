export type StatsTimeRange = 'TODAY' | 'LAST_7_DAYS' | 'LAST_30_DAYS' | 'CUSTOM'

export type StatsGrouping = 'DAILY' | 'WEEKLY' | 'MONTHLY'

export interface StatsRangeParams {
  time_range?: StatsTimeRange
  start_date?: string
  end_date?: string
}

export interface DashboardStatsDTO {
  user_growth: {
    new_creatives: number
    new_supporters: number
    new_supporter_companies: number
    new_clients: number
    new_hubs: number
    active_users: number
    verified_creatives: number
  }
  marketplace_activity: {
    new_jobs_posted: number
    applications_submitted: number
    jobs_pending_approval: number
  }
  content: {
    profiles_completed: number
    new_portfolio_items: number
    knowledge_hub_content: number
    new_events_created: number
  }
  time_range?: StatsTimeRange
  start_date?: string
  end_date?: string
}

export interface AccountCreationOverviewPointDTO {
  date: string
  label: string
  creatives: number
  hubs: number
  supporters: number
  clients: number
}

export interface JobsApplicationsOverviewPointDTO {
  date: string
  label: string
  total_jobs: number
  pending_jobs: number
  approved_jobs: number
  applications: number
}
