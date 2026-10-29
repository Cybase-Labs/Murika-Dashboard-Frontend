import { apiClient } from './client'
import type {
  AccountCreationOverviewPointDTO,
  DashboardStatsDTO,
  JobsApplicationsOverviewPointDTO,
  StatsGrouping,
  StatsRangeParams,
  StatsTimeRange,
} from './types/stats'
import type { ResBodyDTO } from './types/response'

type StatsOverviewResponse<T> = ResBodyDTO<T[]> & {
  grouping: StatsGrouping
  time_range: StatsTimeRange
}

export async function getDashboardStats(params: StatsRangeParams): Promise<ResBodyDTO<DashboardStatsDTO>> {
  return apiClient
    .get('/v1/stats/dashboard', { params })
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}

export async function getAccountCreationOverview(
  params: StatsRangeParams & { grouping: StatsGrouping }
): Promise<StatsOverviewResponse<AccountCreationOverviewPointDTO>> {
  return apiClient
    .get('/v1/stats/account-creation-overview', { params })
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}

export async function getJobsApplicationsOverview(
  params: StatsRangeParams & { grouping: StatsGrouping }
): Promise<StatsOverviewResponse<JobsApplicationsOverviewPointDTO>> {
  return apiClient
    .get('/v1/stats/jobs-applications-overview', { params })
    .then((response) => response.data)
    .catch((error) => {
      throw error
    })
}
