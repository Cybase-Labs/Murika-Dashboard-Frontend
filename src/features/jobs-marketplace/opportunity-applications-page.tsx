import { useMemo, useState } from 'react'
import { Link, getRouteApi } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  getExternalOpportunityApplications,
  getOpportunityApplications,
} from '@/api/applications'
import { filesBaseURL } from '@/api/client'
import { getOpportunityById } from '@/api/opportunities'
import type {
  ApplicationEducationDTO,
  ApplicationWorkExperienceDTO,
  EApplicationStatus,
  OpportunityApplicationDTO,
} from '@/api/types/applications'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { DataPagination } from '@/components/pagination/pagination'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'
import {
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  ExternalLink,
} from 'lucide-react'

const route = getRouteApi(
  '/_authenticated/jobs-marketplace/$opportunityId/applications'
)

const PALETTE = [
  '#f71849',
  '#f98d21',
  '#fed41e',
  '#aee50b',
  '#9867f6',
  '#582898',
] as const

const asString = (value: unknown, fallback = 'N/A') =>
  typeof value === 'string' && value.trim() ? value : fallback

const asNumber = (value: unknown) => {
  if (typeof value === 'number' && Number.isFinite(value)) return value

  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }

  return undefined
}

const formatDate = (value: unknown) => {
  if (typeof value !== 'string' || value.length === 0) return 'N/A'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'N/A'

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

const formatStatus = (value?: string) =>
  value
    ? value
        .toLowerCase()
        .split('_')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')
    : 'Unknown'

const getApplicantName = (application: OpportunityApplicationDTO) =>
  application.applicant_details?.official_name ||
  application.applicant_details?.stage_name ||
  application.applicant_name ||
  application.creative_profile?.official_name ||
  application.creative_profile?.username ||
  'Unknown applicant'

const getApplicantEmail = (application: OpportunityApplicationDTO) =>
  application.applicant_details?.email ||
  application.applicant_email ||
  application.creative_profile?.email ||
  'N/A'

const getApplicantPhone = (application: OpportunityApplicationDTO) =>
  application.applicant_details?.phone ||
  application.applicant_phone ||
  'N/A'

const getProfileUrl = (application: OpportunityApplicationDTO) =>
  application.profile_url || ''

const getLinkedinUrl = (application: OpportunityApplicationDTO) =>
  application.applicant_details?.linkedin_url || application.linkedin_url || ''

const getResumeFileId = (application: OpportunityApplicationDTO) =>
  application.applicant_details?.resume_file_id ||
  application.resume_file_id ||
  ''

const getResumeStreamUrl = (application: OpportunityApplicationDTO) => {
  const fileId = getResumeFileId(application)

  if (!fileId) return ''

  try {
    const origin = filesBaseURL ? new URL(filesBaseURL).origin : ''

    return origin
      ? `${origin}/api/v1/files/stream/id/${fileId}`
      : `https://files-api.develop.murika.rw/api/v1/files/stream/id/${fileId}`
  } catch {
    return `https://files-api.develop.murika.rw/api/v1/files/stream/id/${fileId}`
  }
}

const summarizeWorkExperience = (
  application: OpportunityApplicationDTO
) => {
  const detailsRows = application.applicant_details?.work_experience
  const rows = (
    Array.isArray(detailsRows) && detailsRows.length
      ? detailsRows
      : application.work_experience ?? []
  ) as ApplicationWorkExperienceDTO[]

  if (!rows.length) return 'N/A'

  const first = rows[0]

  return (
    `${asString(first.job_title, '')}${
      first.company ? ` @ ${first.company}` : ''
    }${rows.length > 1 ? ` +${rows.length - 1}` : ''}`.trim() || 'N/A'
  )
}

const summarizeEducation = (application: OpportunityApplicationDTO) => {
  const detailsRows = application.applicant_details?.education
  const rows = (
    Array.isArray(detailsRows) && detailsRows.length
      ? detailsRows
      : application.education ?? []
  ) as ApplicationEducationDTO[]

  if (!rows.length) return 'N/A'

  const first = rows[0]

  return (
    `${asString(first.degree, '')}${
      first.school ? ` - ${first.school}` : ''
    }${rows.length > 1 ? ` +${rows.length - 1}` : ''}`.trim() || 'N/A'
  )
}

type ExportRow = {
  applicant: string
  application_status: string
  email: string
  phone: string
  expected_budget: string
  availability_start_date: string
  resume: string
  profile_url: string
  linkedin_url: string
  cover_note: string
  work_experience: string
  education: string
  submitted_on: string
}

const exportColumns: Array<{ key: keyof ExportRow; label: string }> = [
  { key: 'applicant', label: 'Applicant' },
  { key: 'application_status', label: 'Status' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'expected_budget', label: 'Budget' },
  { key: 'availability_start_date', label: 'Avail Start' },
  { key: 'resume', label: 'Resume' },
  { key: 'profile_url', label: 'Portfolio' },
  { key: 'linkedin_url', label: 'LinkedIn' },
  { key: 'cover_note', label: 'Cover Note' },
  { key: 'work_experience', label: 'Work Exp' },
  { key: 'education', label: 'Education' },
  { key: 'submitted_on', label: 'Submitted' },
]

const getExportRows = (rows: OpportunityApplicationDTO[]): ExportRow[] =>
  rows.map((item) => ({
    applicant: getApplicantName(item),
    application_status: formatStatus(item.status),
    email: getApplicantEmail(item),
    phone: getApplicantPhone(item),
    expected_budget: `${
      asNumber(item.expected_budget)?.toLocaleString() ?? 'N/A'
    } RWF`,
    availability_start_date: asString(item.availability_start_date, ''),
    resume: asString(getResumeStreamUrl(item), ''),
    profile_url: asString(getProfileUrl(item), ''),
    linkedin_url: asString(getLinkedinUrl(item), ''),
    cover_note: asString(item.cover_note, ''),
    work_experience: summarizeWorkExperience(item),
    education: summarizeEducation(item),
    submitted_on: formatDate(item.created_at),
  }))

const downloadBlob = (
  content: BlobPart,
  fileName: string,
  mimeType: string
) => {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = fileName

  document.body.appendChild(link)
  link.click()
  link.remove()

  URL.revokeObjectURL(url)
}

const sanitizeFileName = (value: string) =>
  value
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120)

const getDownloadFileName = (
  contentDisposition: string | null,
  fallback: string
) => {
  if (!contentDisposition) return fallback

  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i)
  const quotedMatch = contentDisposition.match(/filename="([^"]+)"/i)
  const plainMatch = contentDisposition.match(/filename=([^;\s]+)/i)

  const fileName = utf8Match?.[1] || quotedMatch?.[1] || plainMatch?.[1]

  if (!fileName) return fallback

  try {
    return decodeURIComponent(fileName).trim() || fallback
  } catch {
    return fileName.trim() || fallback
  }
}

const getResumeDownloadFallbackName = (
  application: OpportunityApplicationDTO
) => {
  const applicantName = sanitizeFileName(getApplicantName(application))

  return `${applicantName || 'applicant'}-CV.pdf`
}

export function OpportunityApplicationsPage() {
  const { opportunityId } = route.useParams()

  const [activeTab, setActiveTab] = useState<'internal' | 'external'>(
    'internal'
  )
  const [internalPage, setInternalPage] = useState(1)
  const [externalPage, setExternalPage] = useState(1)
  const [status, setStatus] = useState<'ALL' | EApplicationStatus>('ALL')
  const [rowSearch, setRowSearch] = useState('')
  const [exportOpen, setExportOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [exportFileName, setExportFileName] = useState('')
  const [selectedApplication, setSelectedApplication] =
    useState<OpportunityApplicationDTO | null>(null)
  const [downloadingResumeIds, setDownloadingResumeIds] = useState<string[]>(
    []
  )

  const limit = 20

  const opportunityQuery = useQuery({
    queryKey: ['opportunity', 'applications', opportunityId],
    queryFn: () => getOpportunityById(opportunityId),
  })

  const internalQuery = useQuery({
    queryKey: [
      'applications',
      'internal',
      opportunityId,
      internalPage,
      limit,
      status,
    ],
    queryFn: () =>
      getOpportunityApplications(opportunityId, {
        page: internalPage,
        limit,
        status: status === 'ALL' ? undefined : status,
      }),
    enabled: activeTab === 'internal',
  })

  const externalQuery = useQuery({
    queryKey: [
      'applications',
      'external',
      opportunityId,
      externalPage,
      limit,
    ],
    queryFn: () =>
      getExternalOpportunityApplications(opportunityId, {
        page: externalPage,
        limit,
      }),
    enabled: activeTab === 'external',
  })

  const currentQuery =
    activeTab === 'internal' ? internalQuery : externalQuery

  const rows = (currentQuery.data?.data ?? []) as OpportunityApplicationDTO[]

  const filteredRows = useMemo(() => {
    const query = rowSearch.trim().toLowerCase()

    if (!query) return rows

    return rows.filter((application) => {
      const name = getApplicantName(application).toLowerCase()
      const email = getApplicantEmail(application).toLowerCase()
      const phone = getApplicantPhone(application).toLowerCase()
      const statusLabel = formatStatus(application.status).toLowerCase()

      return (
        name.includes(query) ||
        email.includes(query) ||
        phone.includes(query) ||
        statusLabel.includes(query)
      )
    })
  }, [rowSearch, rows])

  const currentPage =
    currentQuery.data?.page ??
    (activeTab === 'internal' ? internalPage : externalPage)

  const totalPages = Math.max(currentQuery.data?.totalPages ?? 1, 1)

  const defaultExportBaseName = sanitizeFileName(
    `${asString(
      opportunityQuery.data?.data?.title,
      'opportunity'
    )}-${activeTab}-applications`
  )

  const resolveExportBaseName = () =>
    sanitizeFileName(exportFileName) || defaultExportBaseName || 'applications'

  const downloadResume = async (application: OpportunityApplicationDTO) => {
    const resumeUrl = getResumeStreamUrl(application)
    const applicationId = String(application.id)

    if (!resumeUrl) {
      toast.error('This applicant has not uploaded a CV.')
      return
    }

    if (downloadingResumeIds.includes(applicationId)) return

    setDownloadingResumeIds((current) => [...current, applicationId])

    try {
      const response = await fetch(resumeUrl, {
        credentials: 'include',
      })

      if (!response.ok) {
        throw new Error('The CV file could not be downloaded.')
      }

      const resumeBlob = await response.blob()

      if (!resumeBlob.size) {
        throw new Error('The CV file is empty.')
      }

      const fileUrl = URL.createObjectURL(resumeBlob)
      const link = document.createElement('a')

      link.href = fileUrl
      link.download = getDownloadFileName(
        response.headers.get('content-disposition'),
        getResumeDownloadFallbackName(application)
      )

      document.body.appendChild(link)
      link.click()
      link.remove()

      window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1000)

      toast.success(`CV download started for ${getApplicantName(application)}.`)
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'The CV could not be downloaded. Please try again.'
      )
    } finally {
      setDownloadingResumeIds((current) =>
        current.filter((id) => id !== applicationId)
      )
    }
  }

  const fetchAllRowsForActiveTab = async () => {
    const collected: OpportunityApplicationDTO[] = []
    let page = 1
    let hasNextPage = true
    let totalPages = 1

    while (hasNextPage || page <= totalPages) {
      const response =
        activeTab === 'internal'
          ? await getOpportunityApplications(opportunityId, {
              page,
              limit: 100,
              status: status === 'ALL' ? undefined : status,
            })
          : await getExternalOpportunityApplications(opportunityId, {
              page,
              limit: 100,
            })

      collected.push(...(response.data ?? []))

      totalPages = Math.max(response.totalPages ?? totalPages, 1)
      hasNextPage = Boolean(response.hasNextPage)
      page += 1
    }

    return collected
  }

  const exportCsv = async () => {
    setIsExporting(true)

    try {
      const allRows = await fetchAllRowsForActiveTab().catch(() => {
        toast.error('Could not load all applications for export.')
        return []
      })

      const exportRows = getExportRows(allRows)

      if (!exportRows.length) {
        toast.error('No data to export.')
        return
      }

      const headers = exportColumns.map((column) => column.label)

      const escapeCsv = (value: unknown) =>
        `"${String(value ?? '').replace(/"/g, '""')}"`

      const lines = [
        headers.join(','),
        ...exportRows.map((row) =>
          exportColumns
            .map((column) => escapeCsv(row[column.key]))
            .join(',')
        ),
      ]

      const fileName = `${resolveExportBaseName()}.csv`

      downloadBlob(lines.join('\n'), fileName, 'text/csv;charset=utf-8;')

      setExportOpen(false)
      toast.success(`CSV exported as ${fileName}.`)
    } finally {
      setIsExporting(false)
    }
  }

  const exportExcel = async () => {
    setIsExporting(true)

    try {
      const allRows = await fetchAllRowsForActiveTab().catch(() => {
        toast.error('Could not load all applications for export.')
        return []
      })

      const exportRows = getExportRows(allRows)

      if (!exportRows.length) {
        toast.error('No data to export.')
        return
      }

      const worksheetRows = exportRows.map((row) =>
        Object.fromEntries(
          exportColumns.map((column) => [
            column.label,
            String(row[column.key] ?? ''),
          ])
        )
      )

      const worksheet = XLSX.utils.json_to_sheet(worksheetRows)

      worksheet['!cols'] = [
        { wch: 20 },
        { wch: 14 },
        { wch: 28 },
        { wch: 16 },
        { wch: 14 },
        { wch: 14 },
        { wch: 60 },
        { wch: 42 },
        { wch: 36 },
        { wch: 80 },
        { wch: 36 },
        { wch: 28 },
        { wch: 18 },
      ]

      const workbook = XLSX.utils.book_new()

      XLSX.utils.book_append_sheet(workbook, worksheet, 'Applications')

      const excelBuffer = XLSX.write(workbook, {
        bookType: 'xlsx',
        type: 'array',
      })

      const fileName = `${resolveExportBaseName()}.xlsx`

      downloadBlob(
        excelBuffer,
        fileName,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      )

      setExportOpen(false)
      toast.success(`Excel file exported as ${fileName}.`)
    } finally {
      setIsExporting(false)
    }
  }

  const exportPdf = async () => {
    setIsExporting(true)

    try {
      const allRows = await fetchAllRowsForActiveTab().catch(() => {
        toast.error('Could not load all applications for export.')
        return []
      })

      const exportRows = getExportRows(allRows)

      if (!exportRows.length) {
        toast.error('No data to export.')
        return
      }

      const fileName = `${resolveExportBaseName()}.pdf`
      const headers = exportColumns.map((column) => column.label)

      const resumeColumnIndex = exportColumns.findIndex(
        (column) => column.key === 'resume'
      )

      const body = exportRows.map((row) =>
        exportColumns.map((column) =>
          column.key === 'resume'
            ? row.resume
              ? ''
              : 'N/A'
            : String(row[column.key] ?? '')
        )
      )

      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'pt',
        format: 'a3',
      })

      doc.setFontSize(14)
      doc.text(
        `${activeTab === 'internal' ? 'Internal' : 'External'} Applications`,
        40,
        36
      )

      autoTable(doc, {
        startY: 52,
        head: [headers],
        body,
        tableWidth: 'wrap',
        styles: {
          fontSize: 6,
          cellPadding: 2,
          overflow: 'linebreak',
          valign: 'top',
        },
        headStyles: {
          fillColor: [88, 40, 152],
        },
        margin: {
          left: 20,
          right: 20,
        },
        horizontalPageBreak: true,
        horizontalPageBreakRepeat: 0,
        rowPageBreak: 'auto',
        columnStyles: {
          0: { cellWidth: 65 },
          1: { cellWidth: 50 },
          2: { cellWidth: 80 },
          3: { cellWidth: 55 },
          4: { cellWidth: 50 },
          5: { cellWidth: 58 },
          6: { cellWidth: 135 },
          7: { cellWidth: 90 },
          8: { cellWidth: 70 },
          9: { cellWidth: 150 },
          10: { cellWidth: 70 },
          11: { cellWidth: 65 },
          12: { cellWidth: 55 },
        },
        didDrawCell: (hookData) => {
          if (hookData.section !== 'body') return
          if (hookData.column.index !== resumeColumnIndex) return

          const resumeUrl = exportRows[hookData.row.index]?.resume

          if (!resumeUrl) return

          doc.setTextColor(37, 99, 235)

          doc.textWithLink(
            'Open Resume',
            hookData.cell.x + 2,
            hookData.cell.y + 10,
            {
              url: resumeUrl,
              newWindow: true,
            } as never
          )

          doc.setTextColor(0, 0, 0)
        },
      })

      doc.save(fileName)

      setExportOpen(false)
      toast.success(`PDF exported as ${fileName}.`)
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <>
      <Header fixed>
        <Search />

        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div className='flex flex-wrap items-start justify-between gap-3'>
          <div>
            <h1 className='text-xl font-semibold tracking-tight'>
              Opportunity Applications
            </h1>

            <p className='mt-1 text-sm text-muted-foreground'>
              {asString(
                opportunityQuery.data?.data?.title,
                'Selected opportunity'
              )}{' '}
              - review internal and external applicants.
            </p>
          </div>

          <div className='flex items-center gap-2'>
            <Link to='/jobs-marketplace'>
              <Button variant='outline'>Back to Jobs</Button>
            </Link>

            <Button
              style={{
                backgroundColor: PALETTE[4],
                color: 'white',
              }}
              onClick={() => {
                setExportFileName(defaultExportBaseName)
                setExportOpen(true)
              }}
            >
              <Download className='mr-2 h-4 w-4' />
              Export / Print
            </Button>
          </div>
        </div>

        <section className='space-y-4'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div>
              <h2 className='text-lg font-semibold tracking-tight'>
                Applications
              </h2>

              <p className='text-sm text-muted-foreground'>
                View candidates and download their CVs directly.
              </p>
            </div>

            <Tabs
              value={activeTab}
              onValueChange={(value) => {
                setActiveTab(value as 'internal' | 'external')
                setInternalPage(1)
                setExternalPage(1)
              }}
            >
              <TabsList>
                <TabsTrigger value='internal'>
                  Internal Applications
                </TabsTrigger>

                <TabsTrigger value='external'>
                  External Applicants
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className='space-y-4'>
            <div className='grid gap-3 md:grid-cols-3'>
              <div className='rounded-lg border bg-muted/25 p-3'>
                <p className='mb-1 text-xs text-muted-foreground'>Search</p>

                <Input
                  value={rowSearch}
                  onChange={(event) => setRowSearch(event.target.value)}
                  placeholder='Search applicant, email, phone...'
                />
              </div>

              {activeTab === 'internal' && (
                <div className='rounded-lg border bg-muted/25 p-3'>
                  <p className='mb-1 text-xs text-muted-foreground'>
                    Filter by status
                  </p>

                  <Select
                    value={status}
                    onValueChange={(value) => {
                      setStatus(value as 'ALL' | EApplicationStatus)
                      setInternalPage(1)
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>

                    <SelectContent>
                      <SelectItem value='ALL'>All</SelectItem>

                      {[
                        'SUBMITTED',
                        'SHORTLISTED',
                        'HIRED',
                        'REJECTED',
                        'WITHDRAWN',
                      ].map((item) => (
                        <SelectItem key={item} value={item}>
                          {formatStatus(item)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className='rounded-lg border bg-muted/25 p-3'>
                <p className='text-xs text-muted-foreground'>Total</p>

                <p className='mt-2 text-2xl font-semibold'>
                  {new Intl.NumberFormat().format(
                    currentQuery.data?.total ?? rows.length
                  )}
                </p>
              </div>
            </div>

            <div className='rounded-lg border border-border/70 bg-background'>
              <Table>
                <TableHeader>
                  <TableRow className='bg-muted/25 hover:bg-muted/25'>
                    <TableHead className='w-[48px]'>
                      <Checkbox aria-label='Select all applications' />
                    </TableHead>

                    <TableHead>Applicant</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Audience</TableHead>
                    <TableHead>Analytics</TableHead>
                    <TableHead className='text-right'>Actions</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {currentQuery.isLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className='text-center'>
                        Loading applications...
                      </TableCell>
                    </TableRow>
                  ) : filteredRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className='text-center'>
                        No applications found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredRows.map((application) => {
                      const applicationId = String(application.id)
                      const isDownloading =
                        downloadingResumeIds.includes(applicationId)
                      const hasResume = Boolean(getResumeStreamUrl(application))

                      return (
                        <TableRow
                          key={application.id}
                          className='h-16 hover:bg-muted/20'
                        >
                          <TableCell>
                            <Checkbox
                              aria-label={`Select ${getApplicantName(
                                application
                              )}`}
                            />
                          </TableCell>

                          <TableCell>
                            <div className='space-y-1'>
                              <p className='text-[15px] font-semibold text-primary'>
                                {getApplicantName(application)}
                              </p>

                              {application.applicant_details?.stage_name && (
                                <p className='text-xs text-muted-foreground'>
                                  @{application.applicant_details.stage_name}
                                </p>
                              )}

                              <p className='text-xs text-muted-foreground'>
                                Submitted {formatDate(application.created_at)}
                              </p>
                            </div>
                          </TableCell>

                          <TableCell>
                            <div className='space-y-1'>
                              <Badge
                                variant='outline'
                                className='border-transparent text-white'
                                style={{
                                  backgroundColor:
                                    application.status === 'HIRED'
                                      ? PALETTE[3]
                                      : application.status === 'SHORTLISTED'
                                        ? PALETTE[4]
                                        : application.status === 'REJECTED'
                                          ? PALETTE[0]
                                          : PALETTE[1],
                                }}
                              >
                                {formatStatus(application.status)}
                              </Badge>

                              <p className='text-xs text-muted-foreground'>
                                {formatDate(application.created_at)}
                              </p>
                            </div>
                          </TableCell>

                          <TableCell>
                            <p className='font-medium text-primary'>
                              {getApplicantEmail(application)}
                            </p>

                            <p className='text-xs text-muted-foreground'>
                              {getApplicantPhone(application)}
                            </p>
                          </TableCell>

                          <TableCell>
                            <div className='space-y-1 text-sm'>
                              <p>
                                {asNumber(
                                  application.expected_budget
                                )?.toLocaleString() ?? 'N/A'}{' '}
                                RWF
                              </p>

                              <p className='text-xs text-muted-foreground'>
                                Availability{' '}
                                {formatDate(application.availability_start_date)}
                              </p>
                            </div>
                          </TableCell>

                          <TableCell className='text-right'>
                            <div className='flex justify-end gap-2'>
                              <Button
                                variant='outline'
                                size='sm'
                                className='gap-1.5'
                                disabled={!hasResume || isDownloading}
                                onClick={() => downloadResume(application)}
                              >
                                <Download
                                  className={`h-3.5 w-3.5 ${
                                    isDownloading ? 'animate-spin' : ''
                                  }`}
                                />

                                {isDownloading
                                  ? 'Downloading...'
                                  : hasResume
                                    ? 'Download CV'
                                    : 'No CV'}
                              </Button>

                              <Button
                                variant='outline'
                                size='sm'
                                className='gap-1.5'
                                onClick={() =>
                                  setSelectedApplication(application)
                                }
                              >
                                <Eye className='h-3.5 w-3.5' />
                                View report
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            <DataPagination
              pagination={{
                currentPage,
                totalPages,
                hasPreviousPage: Boolean(currentQuery.data?.hasPrevPage),
                hasNextPage: Boolean(currentQuery.data?.hasNextPage),
                setPageIndex: (index) => {
                  if (activeTab === 'internal') setInternalPage(index + 1)
                  else setExternalPage(index + 1)
                },
                previousPage: () => {
                  if (activeTab === 'internal') {
                    setInternalPage((page) => Math.max(page - 1, 1))
                  } else {
                    setExternalPage((page) => Math.max(page - 1, 1))
                  }
                },
                nextPage: () => {
                  if (activeTab === 'internal') {
                    setInternalPage((page) => page + 1)
                  } else {
                    setExternalPage((page) => page + 1)
                  }
                },
              }}
            />
          </div>
        </section>

        <Dialog
          open={Boolean(selectedApplication)}
          onOpenChange={(open) => !open && setSelectedApplication(null)}
        >
          <DialogContent className='w-[95vw] max-w-[95vw] sm:max-w-[760px] lg:max-w-[980px]'>
            <DialogHeader>
              <DialogTitle>Application Details</DialogTitle>

              <DialogDescription>
                Full applicant information and submission details.
              </DialogDescription>
            </DialogHeader>

            {selectedApplication && (
              <div className='max-h-[70vh] overflow-y-auto pe-1'>
                <div className='grid gap-3 md:grid-cols-2'>
                  <div className='rounded-lg border bg-muted/25 p-3'>
                    <p className='text-xs text-muted-foreground'>Applicant</p>
                    <p className='font-medium'>
                      {getApplicantName(selectedApplication)}
                    </p>
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3'>
                    <p className='text-xs text-muted-foreground'>Status</p>
                    <p className='font-medium'>
                      {formatStatus(selectedApplication.status)}
                    </p>
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3'>
                    <p className='text-xs text-muted-foreground'>Email</p>
                    <p className='break-all font-medium'>
                      {getApplicantEmail(selectedApplication)}
                    </p>
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3'>
                    <p className='text-xs text-muted-foreground'>Phone</p>
                    <p className='font-medium'>
                      {getApplicantPhone(selectedApplication)}
                    </p>
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3'>
                    <p className='text-xs text-muted-foreground'>
                      Expected Budget
                    </p>

                    <p className='font-medium'>
                      {asNumber(
                        selectedApplication.expected_budget
                      )?.toLocaleString() ?? 'N/A'}{' '}
                      RWF
                    </p>
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3'>
                    <p className='text-xs text-muted-foreground'>
                      Availability Start
                    </p>

                    <p className='font-medium'>
                      {formatDate(selectedApplication.availability_start_date)}
                    </p>
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3'>
                    <p className='text-xs text-muted-foreground'>
                      Opportunity ID
                    </p>

                    <p className='break-all font-medium'>
                      {asString(selectedApplication.opportunity_id, 'N/A')}
                    </p>
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3'>
                    <p className='text-xs text-muted-foreground'>
                      Application ID
                    </p>

                    <p className='break-all font-medium'>
                      {selectedApplication.id}
                    </p>
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3 md:col-span-2'>
                    <p className='text-xs text-muted-foreground'>Cover Note</p>

                    <p className='whitespace-pre-wrap font-medium'>
                      {asString(selectedApplication.cover_note, 'N/A')}
                    </p>
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3'>
                    <p className='text-xs text-muted-foreground'>Portfolio</p>

                    {getProfileUrl(selectedApplication) ? (
                      <a
                        href={getProfileUrl(selectedApplication)}
                        target='_blank'
                        rel='noreferrer'
                        className='inline-flex items-center gap-1 text-xs text-primary hover:underline'
                      >
                        Open Portfolio <ExternalLink size={12} />
                      </a>
                    ) : (
                      <span className='text-sm text-muted-foreground'>N/A</span>
                    )}
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3'>
                    <p className='text-xs text-muted-foreground'>LinkedIn</p>

                    {getLinkedinUrl(selectedApplication) ? (
                      <a
                        href={getLinkedinUrl(selectedApplication)}
                        target='_blank'
                        rel='noreferrer'
                        className='inline-flex items-center gap-1 text-xs text-primary hover:underline'
                      >
                        Open LinkedIn <ExternalLink size={12} />
                      </a>
                    ) : (
                      <span className='text-sm text-muted-foreground'>N/A</span>
                    )}
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3'>
                    <p className='text-xs text-muted-foreground'>
                      Resume File ID
                    </p>

                    <p className='break-all font-medium'>
                      {asString(getResumeFileId(selectedApplication), 'N/A')}
                    </p>
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3'>
                    <p className='text-xs text-muted-foreground'>Resume</p>

                    {getResumeStreamUrl(selectedApplication) ? (
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        className='mt-2 gap-1.5'
                        disabled={downloadingResumeIds.includes(
                          String(selectedApplication.id)
                        )}
                        onClick={() => downloadResume(selectedApplication)}
                      >
                        <Download
                          className={`h-3.5 w-3.5 ${
                            downloadingResumeIds.includes(
                              String(selectedApplication.id)
                            )
                              ? 'animate-spin'
                              : ''
                          }`}
                        />

                        {downloadingResumeIds.includes(
                          String(selectedApplication.id)
                        )
                          ? 'Downloading...'
                          : 'Download CV'}
                      </Button>
                    ) : (
                      <span className='text-sm text-muted-foreground'>
                        No CV uploaded
                      </span>
                    )}
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3 md:col-span-2'>
                    <p className='text-xs text-muted-foreground'>
                      Work Experience
                    </p>

                    <p className='font-medium'>
                      {summarizeWorkExperience(selectedApplication)}
                    </p>
                  </div>

                  <div className='rounded-lg border bg-muted/25 p-3 md:col-span-2'>
                    <p className='text-xs text-muted-foreground'>Education</p>

                    <p className='font-medium'>
                      {summarizeEducation(selectedApplication)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={exportOpen} onOpenChange={setExportOpen}>
          <DialogContent className='sm:max-w-[640px]'>
            <DialogHeader>
              <DialogTitle>Export Applications</DialogTitle>

              <DialogDescription>
                Download{' '}
                {activeTab === 'internal' ? 'internal' : 'external'}{' '}
                applications directly to your device.
              </DialogDescription>
            </DialogHeader>

            <div className='rounded-lg border bg-muted/30 p-4'>
              <p className='mb-2 text-xs text-muted-foreground'>File name</p>

              <Input
                value={exportFileName}
                onChange={(event) => setExportFileName(event.target.value)}
                placeholder='e.g. designers-shortlist-march'
              />

              <p className='mt-2 text-xs text-muted-foreground'>
                Preview:{' '}
                <span className='font-medium text-foreground'>
                  {resolveExportBaseName()}.csv / .xlsx / .pdf
                </span>
              </p>
            </div>

            <div className='grid gap-3 sm:grid-cols-3'>
              <Button
                variant='outline'
                className='h-auto min-h-[132px] flex-col items-start gap-2 rounded-xl border-border/70 p-4 text-left hover:border-primary/50 hover:bg-muted/40'
                disabled={isExporting}
                onClick={exportCsv}
              >
                <FileText size={18} style={{ color: PALETTE[1] }} />
                <span className='text-sm font-medium'>CSV</span>
              </Button>

              <Button
                variant='outline'
                className='h-auto min-h-[132px] flex-col items-start gap-2 rounded-xl border-border/70 p-4 text-left hover:border-primary/50 hover:bg-muted/40'
                disabled={isExporting}
                onClick={exportExcel}
              >
                <FileSpreadsheet size={18} style={{ color: PALETTE[4] }} />
                <span className='text-sm font-medium'>Excel</span>
              </Button>

              <Button
                variant='outline'
                className='h-auto min-h-[132px] flex-col items-start gap-2 rounded-xl border-border/70 p-4 text-left hover:border-primary/50 hover:bg-muted/40'
                disabled={isExporting}
                onClick={exportPdf}
              >
                <Download size={18} style={{ color: PALETTE[0] }} />
                <span className='text-sm font-medium'>PDF</span>
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </Main>
    </>
  )
}