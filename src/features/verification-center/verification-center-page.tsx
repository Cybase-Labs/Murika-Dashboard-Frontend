import { useMemo, useState } from 'react'
import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, FileCheck2, Files, PenBoxIcon, ShieldCheck, Tag, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  createLegalDocumentType,
  deleteLegalDocument,
  deleteLegalDocumentType,
  getPaginatedLegalDocumentTypes,
  getUnverifiedLegalDocuments,
  updateLegalDocumentType,
  verifyLegalDocument,
} from '@/api/legal-documents'
import { ELegalDocumentCategory, LegalDocumentTypeDTO } from '@/api/types/legal-documents'
import { getPaginatedProfiles } from '@/api/portfolio'
import { deleteVerificationRequest, deleteVerificationRequestsByProfile, getPaginatedVerificationRequests, getPendingVerificationRequests, getVerificationRequestById, getVerificationRequestsByProfile, reviewVerificationRequest } from '@/api/verification'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { DataPagination } from '@/components/pagination/pagination'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

type ReviewStatus = 'APPROVED' | 'REJECTED'

type TypeFormState = {
  id?: string
  document_type_name: string
  document_category: `${ELegalDocumentCategory}`
  description: string
  is_active: boolean
}

type TypeMutationPayload = {
  document_type_name: string
  document_category: `${ELegalDocumentCategory}`
  description?: string
  is_active: boolean
}

const initialTypeForm: TypeFormState = {
  document_type_name: '',
  document_category: ELegalDocumentCategory.IDENTITY,
  description: '',
  is_active: true,
}

const fmt = (value?: string) => (value ? new Date(value).toLocaleString() : 'N/A')

export function VerificationCenterPage() {
  const queryClient = useQueryClient()

  const [typePage, setTypePage] = useState(1)
  const [typeLimit] = useState(10)
  const [typeSearch, setTypeSearch] = useState('')
  const [typeCategory, setTypeCategory] = useState('')
  const [typeIsActive, setTypeIsActive] = useState<'all' | 'true' | 'false'>('all')

  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewTarget, setReviewTarget] = useState<{ id: string; status: ReviewStatus } | null>(null)
  const [reviewNotes, setReviewNotes] = useState('')
  const [requestsView, setRequestsView] = useState<'pending' | 'all'>('pending')
  const [reqPage, setReqPage] = useState(1)
  const [reqLimit] = useState(10)
  const [reqSearch, setReqSearch] = useState('')
  const [reqStatus, setReqStatus] = useState('')
  const [reqProfileId, setReqProfileId] = useState('')
  const [selectedRequestId, setSelectedRequestId] = useState('')
  const [viewRequestOpen, setViewRequestOpen] = useState(false)
  const [deleteRequestOpen, setDeleteRequestOpen] = useState(false)
  const [deleteRequestId, setDeleteRequestId] = useState('')
  const [deleteRequestByProfileOpen, setDeleteRequestByProfileOpen] = useState(false)
  const [deleteRequestByProfileId, setDeleteRequestByProfileId] = useState('')

  const [typeDialogOpen, setTypeDialogOpen] = useState(false)
  const [typeDialogMode, setTypeDialogMode] = useState<'create' | 'edit'>('create')
  const [typeForm, setTypeForm] = useState<TypeFormState>(initialTypeForm)
  const [deleteTypeOpen, setDeleteTypeOpen] = useState(false)
  const [deleteTypeId, setDeleteTypeId] = useState('')
  const [deleteTypeName, setDeleteTypeName] = useState('')

  const [deleteDocOpen, setDeleteDocOpen] = useState(false)
  const [deleteDocId, setDeleteDocId] = useState('')

  const pendingQuery = useQuery({ queryKey: ['verification', 'pending'], queryFn: getPendingVerificationRequests })
  const requestsQuery = useQuery({
    queryKey: ['verification', 'all', reqPage, reqLimit, reqSearch, reqStatus, reqProfileId],
    queryFn: () => getPaginatedVerificationRequests({
      page: reqPage,
      limit: reqLimit,
      search: reqSearch || undefined,
      status: reqStatus || undefined,
      profileId: reqProfileId || undefined,
    }),
  })
  const profilesQuery = useQuery({
    queryKey: ['profiles', 'verification-filter'],
    queryFn: () => getPaginatedProfiles(1, 100),
  })
  const requestDetailsQuery = useQuery({
    queryKey: ['verification', 'request', selectedRequestId],
    queryFn: () => getVerificationRequestById(selectedRequestId),
    enabled: viewRequestOpen && !!selectedRequestId,
  })
  const profileRequestHistoryQuery = useQuery({
    queryKey: ['verification', 'profile-history', requestDetailsQuery.data?.data?.creative_profile_id],
    queryFn: () => getVerificationRequestsByProfile(String(requestDetailsQuery.data?.data?.creative_profile_id)),
    enabled: viewRequestOpen && !!requestDetailsQuery.data?.data?.creative_profile_id,
  })
  const docsQuery = useQuery({ queryKey: ['legal-docs', 'unverified'], queryFn: getUnverifiedLegalDocuments })
  const typesQuery = useQuery({
    queryKey: ['legal-doc-types', typePage, typeLimit, typeSearch, typeCategory, typeIsActive],
    queryFn: () => getPaginatedLegalDocumentTypes({
      page: typePage,
      limit: typeLimit,
      search: typeSearch || undefined,
      categories: typeCategory ? [typeCategory as `${ELegalDocumentCategory}`] : undefined,
      isActive: typeIsActive === 'all' ? undefined : typeIsActive === 'true',
    }),
  })

  const reviewMutation = useMutation({
    mutationFn: (payload: { id: string; status: ReviewStatus; admin_notes?: string }) => reviewVerificationRequest(payload.id, payload),
    onSuccess: () => {
      toast.success('Request reviewed')
      setReviewOpen(false)
      setReviewNotes('')
      queryClient.invalidateQueries({ queryKey: ['verification'] })
    },
  })
  const verifyDocMutation = useMutation({
    mutationFn: verifyLegalDocument,
    onSuccess: () => {
      toast.success('Document verified')
      queryClient.invalidateQueries({ queryKey: ['legal-docs'] })
    },
  })
  const deleteRequestMutation = useMutation({
    mutationFn: deleteVerificationRequest,
    onSuccess: () => {
      toast.success('Verification request deleted')
      setDeleteRequestOpen(false)
      setDeleteRequestId('')
      queryClient.invalidateQueries({ queryKey: ['verification'] })
    },
  })
  const deleteRequestsByProfileMutation = useMutation({
    mutationFn: deleteVerificationRequestsByProfile,
    onSuccess: () => {
      toast.success('Verification requests deleted for profile')
      setDeleteRequestByProfileOpen(false)
      setDeleteRequestByProfileId('')
      queryClient.invalidateQueries({ queryKey: ['verification'] })
    },
  })
  const deleteDocMutation = useMutation({
    mutationFn: deleteLegalDocument,
    onSuccess: () => {
      toast.success('Document deleted')
      setDeleteDocOpen(false)
      setDeleteDocId('')
      queryClient.invalidateQueries({ queryKey: ['legal-docs'] })
    },
  })
  const createTypeMutation = useMutation({
    mutationFn: createLegalDocumentType,
    onSuccess: () => {
      toast.success('Type created')
      setTypeDialogOpen(false)
      setTypeForm(initialTypeForm)
      queryClient.invalidateQueries({ queryKey: ['legal-doc-types'] })
    },
  })
  const updateTypeMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: TypeMutationPayload }) => updateLegalDocumentType(id, data),
    onSuccess: () => {
      toast.success('Type updated')
      setTypeDialogOpen(false)
      setTypeForm(initialTypeForm)
      queryClient.invalidateQueries({ queryKey: ['legal-doc-types'] })
    },
  })
  const deleteTypeMutation = useMutation({
    mutationFn: deleteLegalDocumentType,
    onSuccess: () => {
      toast.success('Type deleted')
      setDeleteTypeOpen(false)
      setDeleteTypeId('')
      queryClient.invalidateQueries({ queryKey: ['legal-doc-types'] })
    },
  })

  const saveType = () => {
    const payload = {
      document_type_name: typeForm.document_type_name.trim(),
      document_category: typeForm.document_category,
      description: typeForm.description.trim() || undefined,
      is_active: typeForm.is_active,
    }
    if (!payload.document_type_name) return toast.error('Name required')
    if (typeDialogMode === 'create') return createTypeMutation.mutate(payload)
    if (!typeForm.id) return
    updateTypeMutation.mutate({ id: typeForm.id, data: payload })
  }

  const pendingRequests = pendingQuery.data?.data ?? []
  const allRequests = requestsQuery.data?.data ?? []
  const unverifiedDocs = docsQuery.data?.data ?? []
  const documentTypes = typesQuery.data?.data ?? []
  const requestsCurrentPage = requestsQuery.data?.page ?? reqPage
  const requestsTotalPages = Math.max(requestsQuery.data?.totalPages ?? 1, 1)
  const typesCurrentPage = typesQuery.data?.page ?? typePage
  const typesTotalPages = Math.max(typesQuery.data?.totalPages ?? 1, 1)

  const stats = useMemo(() => ([
    { label: 'Pending Requests', value: pendingRequests.length, icon: FileCheck2, accent: 'text-emerald-600' },
    { label: 'Unverified Docs', value: unverifiedDocs.length, icon: Files, accent: 'text-amber-600' },
    { label: 'Document Types', value: documentTypes.length, icon: Tag, accent: 'text-violet-600' },
  ]), [documentTypes.length, pendingRequests.length, unverifiedDocs.length])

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
                    <div className='flex flex-wrap items-center justify-between gap-2'>
          <div>
            <h1 className='text-lg font-semibold tracking-tight'>Verification Center</h1>
            <p className='text-foreground mt-1 text-sm'>
              Approve pending requests and manage legal verification resources from a cleaner dashboard.
            </p>
          </div>
          <Button
            className='bg-primary shadow-sm transition hover:opacity-95'
            onClick={() => { setTypeDialogMode('create'); setTypeForm(initialTypeForm); setTypeDialogOpen(true) }}
          >
            Add Document Type
          </Button>
        </div>

        <div className='grid gap-3 md:grid-cols-3'>
          {stats.map(({ label, value, icon: Icon, accent }) => (
            <Card key={label} className='gap-3 border-border/70 bg-gradient-to-b from-background to-muted/30 py-4'>
              <CardContent className='flex items-center justify-between px-4'>
                <div>
                  <p className='text-muted-foreground text-xs uppercase tracking-wide'>{label}</p>
                  <p className='mt-1 text-2xl font-semibold'>{value}</p>
                </div>
                <div className={`rounded-full bg-background p-2 shadow-sm ${accent}`}>
                  <Icon size={18} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue='requests' className='space-y-4'>
          <TabsList className='bg-muted/70 h-auto w-full flex-nowrap justify-start overflow-x-auto'>
            <TabsTrigger value='requests' className='shrink-0'>Verification Requests</TabsTrigger>
            <TabsTrigger value='documents' className='shrink-0'>Unverified Documents</TabsTrigger>
            <TabsTrigger value='types' className='shrink-0'>Document Types</TabsTrigger>
          </TabsList>

          <TabsContent value='requests' className='space-y-4'>
            <Tabs value={requestsView} onValueChange={(value) => setRequestsView(value as 'pending' | 'all')} className='space-y-4'>
              <TabsList className='bg-muted/60 h-auto w-full flex-nowrap justify-start overflow-x-auto'>
                <TabsTrigger value='pending' className='shrink-0'>Pending Requests</TabsTrigger>
                <TabsTrigger value='all' className='shrink-0'>All Requests</TabsTrigger>
              </TabsList>
              <TabsContent value='pending'>
                <Card className='overflow-hidden border-border/60 bg-gradient-to-b from-background to-muted/25'>
                  <CardHeader className='border-b bg-muted/20'>
                    <CardTitle>Pending Requests</CardTitle>
                    <CardDescription>Pending requests that require an approval decision.</CardDescription>
                  </CardHeader>
                  <CardContent className='rounded-md p-0 overflow-x-auto'>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Request</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Notes</TableHead>
                          <TableHead>Submitted</TableHead>
                          <TableHead className='w-[70px]'>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pendingQuery.isLoading ? (
                          <TableRow>
                            <TableCell colSpan={5} className='text-center text-muted-foreground'>
                              Loading pending requests...
                            </TableCell>
                          </TableRow>
                        ) : pendingRequests.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={5} className='text-center text-muted-foreground'>
                              No pending verification requests.
                            </TableCell>
                          </TableRow>
                        ) : (
                          pendingRequests.map((row, index) => (
                            <TableRow key={row.id}>
                              <TableCell>
                                <div className='font-medium'>Verification request {index + 1}</div>
                                <p className='text-muted-foreground text-xs'>{row.creative_profile?.official_name ?? row.creative_profile?.username ?? 'Profile verification'}</p>
                              </TableCell>
                              <TableCell>
                                <Badge variant='outline' className='border-amber-300 bg-amber-100/60 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200'>
                                  {row.status ?? 'PENDING'}
                                </Badge>
                              </TableCell>
                              <TableCell className='max-w-[280px] truncate'>{row.request_notes ?? 'No request notes added.'}</TableCell>
                              <TableCell>{fmt(row.requested_at || row.created_at)}</TableCell>
                              <TableCell>
                                <DropdownMenu modal={false}>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant='ghost' className='h-8 w-8 p-0'>
                                      <DotsHorizontalIcon className='h-4 w-4' />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align='end'>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setSelectedRequestId(row.id)
                                        setViewRequestOpen(true)
                                      }}
                                    >
                                      View Request
                                      <DropdownMenuShortcut><Eye size={16} /></DropdownMenuShortcut>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setReviewTarget({ id: row.id, status: 'APPROVED' })
                                        setReviewNotes(row.admin_notes ?? '')
                                        setReviewOpen(true)
                                      }}
                                    >
                                      Approve
                                      <DropdownMenuShortcut><ShieldCheck size={16} /></DropdownMenuShortcut>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setReviewTarget({ id: row.id, status: 'REJECTED' })
                                        setReviewNotes(row.admin_notes ?? '')
                                        setReviewOpen(true)
                                      }}
                                    >
                                      Reject
                                      <DropdownMenuShortcut><Trash2 size={16} /></DropdownMenuShortcut>
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </TabsContent>
              <TabsContent value='all' className='space-y-4'>
                <Card className='overflow-hidden border-border/60 bg-gradient-to-b from-background to-muted/25'>
                  <CardHeader className='border-b bg-muted/20'>
                    <CardTitle>All Verification Requests</CardTitle>
                    <CardDescription>Browse, filter, inspect, and delete verification requests.</CardDescription>
                  </CardHeader>
                  <CardContent className='space-y-4'>
                    <div className='grid gap-3 md:grid-cols-2 lg:grid-cols-4'>
                      <Input value={reqSearch} placeholder='Search by name, username, email' onChange={(e) => { setReqSearch(e.target.value); setReqPage(1) }} />
                      <Select value={reqStatus || 'all'} onValueChange={(value) => { setReqStatus(value === 'all' ? '' : value); setReqPage(1) }}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value='all'>All statuses</SelectItem>
                          <SelectItem value='PENDING'>PENDING</SelectItem>
                          <SelectItem value='APPROVED'>APPROVED</SelectItem>
                          <SelectItem value='REJECTED'>REJECTED</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select value={reqProfileId || 'all'} onValueChange={(value) => { setReqProfileId(value === 'all' ? '' : value); setReqPage(1) }}>
                        <SelectTrigger><SelectValue placeholder='Filter by profile' /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value='all'>All profiles</SelectItem>
                          {(profilesQuery.data?.data ?? []).map((profile) => (
                            <SelectItem key={profile.id} value={profile.id}>
                              {profile.official_name || profile.username || profile.email}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button variant='outline' onClick={() => { setReqSearch(''); setReqStatus(''); setReqProfileId(''); setReqPage(1) }}>Reset</Button>
                    </div>
                    <div className='rounded-md border overflow-x-auto'>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Requester</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Request Notes</TableHead>
                            <TableHead>Requested</TableHead>
                            <TableHead className='w-[70px]'>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {requestsQuery.isLoading ? (
                            <TableRow><TableCell colSpan={5} className='text-center text-muted-foreground'>Loading verification requests...</TableCell></TableRow>
                          ) : allRequests.length === 0 ? (
                            <TableRow><TableCell colSpan={5} className='text-center text-muted-foreground'>No verification requests found.</TableCell></TableRow>
                          ) : (
                            allRequests.map((row) => (
                              <TableRow key={row.id}>
                                <TableCell>
                                  <div className='font-medium'>{row.creative_profile?.official_name || row.creative_profile?.username || 'Unknown profile'}</div>
                                  <p className='text-muted-foreground text-xs'>{row.creative_profile?.email || 'No email available'}</p>
                                </TableCell>
                                <TableCell><Badge variant='outline'>{row.status ?? 'N/A'}</Badge></TableCell>
                                <TableCell className='max-w-[280px] truncate'>{row.request_notes ?? 'No notes'}</TableCell>
                                <TableCell>{fmt(row.requested_at || row.created_at)}</TableCell>
                                <TableCell>
                                  <DropdownMenu modal={false}>
                                    <DropdownMenuTrigger asChild><Button variant='ghost' className='h-8 w-8 p-0'><DotsHorizontalIcon className='h-4 w-4' /></Button></DropdownMenuTrigger>
                                    <DropdownMenuContent align='end'>
                                      <DropdownMenuItem onClick={() => { setSelectedRequestId(row.id); setViewRequestOpen(true) }}>
                                        View Details
                                        <DropdownMenuShortcut><Eye size={16} /></DropdownMenuShortcut>
                                      </DropdownMenuItem>
                                      {/* <DropdownMenuItem className='text-red-500!' onClick={() => { setDeleteRequestId(row.id); setDeleteRequestOpen(true) }}>
                                        Delete Request
                                        <DropdownMenuShortcut><Trash2 size={16} /></DropdownMenuShortcut>
                                      </DropdownMenuItem>
                                      <DropdownMenuItem className='text-red-500!' onClick={() => { setDeleteRequestByProfileId(String(row.creative_profile_id ?? '')); setDeleteRequestByProfileOpen(true) }}>
                                        Delete Profile Requests
                                        <DropdownMenuShortcut><Trash2 size={16} /></DropdownMenuShortcut>
                                      </DropdownMenuItem> */}
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                    <DataPagination
                      pagination={{
                        currentPage: requestsCurrentPage,
                        totalPages: requestsTotalPages,
                        hasPreviousPage: Boolean(requestsQuery.data?.hasPrevPage),
                        hasNextPage: Boolean(requestsQuery.data?.hasNextPage),
                        setPageIndex: (index) => setReqPage(index + 1),
                        previousPage: () => setReqPage((prev) => Math.max(prev - 1, 1)),
                        nextPage: () => setReqPage((prev) => prev + 1),
                        isLoading: requestsQuery.isFetching,
                      }}
                    />
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </TabsContent>

          <TabsContent value='documents'>
            <Card className='overflow-hidden border-border/60'>
              <CardHeader className='border-b bg-muted/20'>
                <CardTitle>Unverified Legal Documents</CardTitle>
                <CardDescription>Perform verification or deletion actions without exposing raw IDs.</CardDescription>
              </CardHeader>
              <CardContent className='rounded-md p-0 overflow-x-auto'>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Document</TableHead>
                      <TableHead>Verification Notes</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead className='w-[70px]'>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {docsQuery.isLoading ? (
                      <TableRow>
                        <TableCell colSpan={4} className='text-center text-muted-foreground'>
                          Loading unverified documents...
                        </TableCell>
                      </TableRow>
                    ) : unverifiedDocs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className='text-center text-muted-foreground'>
                          No unverified legal documents found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      unverifiedDocs.map((row, index) => (
                        <TableRow key={row.id}>
                          <TableCell>
                            <div className='font-medium'>Legal document {index + 1}</div>
                            <p className='text-muted-foreground text-xs'>Pending verification</p>
                          </TableCell>
                          <TableCell className='max-w-[320px] truncate'>{String(row.verification_notes ?? 'No verification notes yet.')}</TableCell>
                          <TableCell>{fmt(row.created_at)}</TableCell>
                          <TableCell>
                            <DropdownMenu modal={false}>
                              <DropdownMenuTrigger asChild>
                                <Button variant='ghost' className='h-8 w-8 p-0'>
                                  <DotsHorizontalIcon className='h-4 w-4' />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align='end'>
                                <DropdownMenuItem onClick={() => verifyDocMutation.mutate(row.id)}>
                                  Verify
                                  <DropdownMenuShortcut><ShieldCheck size={16} /></DropdownMenuShortcut>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className='text-red-500!'
                                  onClick={() => {
                                    setDeleteDocId(row.id)
                                    setDeleteDocOpen(true)
                                  }}
                                >
                                  Delete
                                  <DropdownMenuShortcut><Trash2 size={16} /></DropdownMenuShortcut>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value='types'>
            <Card className='overflow-hidden border-border/60'>
              <CardHeader className='border-b bg-muted/20'>
                <CardTitle>Legal Document Types</CardTitle>
                <CardDescription>Filter, create, and update available verification document categories.</CardDescription>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div className='grid gap-3 md:grid-cols-2 lg:grid-cols-4'>
                  <Input placeholder='Search types' value={typeSearch} onChange={(e)=>{setTypeSearch(e.target.value); setTypePage(1)}} />
                  <Select value={typeCategory || 'all'} onValueChange={(v)=>{setTypeCategory(v==='all'?'':v); setTypePage(1)}}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value='all'>All categories</SelectItem>{Object.values(ELegalDocumentCategory).map((c)=><SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
                  <Select value={typeIsActive} onValueChange={(v)=>{setTypeIsActive(v as 'all'|'true'|'false'); setTypePage(1)}}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value='all'>All states</SelectItem><SelectItem value='true'>Active</SelectItem><SelectItem value='false'>Inactive</SelectItem></SelectContent></Select>
                  <Button variant='outline' onClick={()=>{setTypePage(1); setTypeSearch(''); setTypeCategory(''); setTypeIsActive('all')}}>Reset</Button>
                </div>

                <div className='rounded-md border overflow-x-auto'>
                  <Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Category</TableHead><TableHead>Description</TableHead><TableHead>State</TableHead><TableHead>Created</TableHead><TableHead>Actions</TableHead></TableRow></TableHeader><TableBody>
                    {documentTypes.map((row: LegalDocumentTypeDTO) => (
                      <TableRow key={row.id}>
                        <TableCell className='font-medium'>{row.document_type_name}</TableCell><TableCell>{row.document_category}</TableCell><TableCell className='max-w-[220px] truncate'>{row.description ?? 'N/A'}</TableCell><TableCell>{row.is_active ? <Badge className='bg-emerald-600 hover:bg-emerald-600'>Active</Badge> : <Badge variant='secondary'>Inactive</Badge>}</TableCell><TableCell>{fmt(row.created_at)}</TableCell>
                        <TableCell><DropdownMenu modal={false}><DropdownMenuTrigger asChild><Button variant='ghost' className='h-8 w-8 p-0'><DotsHorizontalIcon className='h-4 w-4' /></Button></DropdownMenuTrigger><DropdownMenuContent align='end'><DropdownMenuItem onClick={()=>{setTypeDialogMode('edit'); setTypeForm({id: row.id, document_type_name: row.document_type_name, document_category: row.document_category, description: row.description ?? '', is_active: row.is_active}); setTypeDialogOpen(true)}}>Edit<DropdownMenuShortcut><PenBoxIcon size={16} /></DropdownMenuShortcut></DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem className='text-red-500!' onClick={()=>{setDeleteTypeId(row.id); setDeleteTypeName(row.document_type_name); setDeleteTypeOpen(true)}}>Delete<DropdownMenuShortcut><Trash2 size={16} /></DropdownMenuShortcut></DropdownMenuItem></DropdownMenuContent></DropdownMenu></TableCell>
                      </TableRow>
                    ))}
                  </TableBody></Table>
                </div>

                <DataPagination
                  pagination={{
                    currentPage: typesCurrentPage,
                    totalPages: typesTotalPages,
                    hasPreviousPage: Boolean(typesQuery.data?.hasPrevPage),
                    hasNextPage: Boolean(typesQuery.data?.hasNextPage),
                    setPageIndex: (index) => setTypePage(index + 1),
                    previousPage: () => setTypePage((p) => Math.max(p - 1, 1)),
                    nextPage: () => setTypePage((p) => p + 1),
                    isLoading: typesQuery.isFetching,
                  }}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </Main>

      <Dialog open={typeDialogOpen} onOpenChange={setTypeDialogOpen}>
        <DialogContent className='sm:max-w-[560px]'>
          <DialogHeader>
            <DialogTitle>{typeDialogMode === 'create' ? 'Create Document Type' : 'Edit Document Type'}</DialogTitle>
            <DialogDescription>Use clear naming and categories to keep verification forms consistent.</DialogDescription>
          </DialogHeader>
          <div className='space-y-3'>
            <div className='rounded-lg border bg-muted/20 p-3'>
              <Label>Name</Label>
              <Input className='mt-2' placeholder='e.g. National ID Card' value={typeForm.document_type_name} onChange={(e)=>setTypeForm((p)=>({...p, document_type_name: e.target.value}))} />
            </div>
            <div className='rounded-lg border bg-muted/20 p-3'>
              <Label>Category</Label>
              <Select value={typeForm.document_category} onValueChange={(v)=>setTypeForm((p)=>({...p, document_category: v as `${ELegalDocumentCategory}`}))}><SelectTrigger className='mt-2'><SelectValue /></SelectTrigger><SelectContent>{Object.values(ELegalDocumentCategory).map((c)=><SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
            </div>
            <div className='rounded-lg border bg-muted/20 p-3'>
              <Label>Description</Label>
              <Textarea className='mt-2' placeholder='Optional internal description for reviewers.' value={typeForm.description} onChange={(e)=>setTypeForm((p)=>({...p, description: e.target.value}))} />
            </div>
            <div className='flex items-center justify-between rounded-lg border bg-muted/20 p-3'>
              <Label className='font-medium'>Active</Label>
              <Switch checked={typeForm.is_active} onCheckedChange={(checked)=>setTypeForm((p)=>({...p, is_active: checked}))} />
            </div>
          </div>
          <DialogFooter><Button variant='outline' onClick={()=>setTypeDialogOpen(false)}>Cancel</Button><Button onClick={saveType}>{typeDialogMode === 'create' ? 'Create Type' : 'Save Changes'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className='sm:max-w-[520px]'>
          <DialogHeader><DialogTitle>Review Request</DialogTitle><DialogDescription>Choose a decision and optionally leave context for audit history.</DialogDescription></DialogHeader>
          <div className='space-y-3'>
            <div className='rounded-lg border bg-muted/20 p-3'>
              <Label>Status</Label>
              <Select value={reviewTarget?.status ?? 'APPROVED'} onValueChange={(v)=>setReviewTarget((t)=> t ? { ...t, status: v as ReviewStatus } : null)}>
                <SelectTrigger className='mt-2'><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value='APPROVED'>APPROVED</SelectItem><SelectItem value='REJECTED'>REJECTED</SelectItem></SelectContent>
              </Select>
            </div>
            <div className='rounded-lg border bg-muted/20 p-3'>
              <Label>Admin Notes</Label>
              <Textarea className='mt-2' placeholder='Add rationale or follow-up notes (optional).' value={reviewNotes} onChange={(e)=>setReviewNotes(e.target.value)} />
            </div>
          </div>
          <DialogFooter><Button variant='outline' onClick={()=>setReviewOpen(false)}>Cancel</Button><Button onClick={()=>{ if (!reviewTarget) return; reviewMutation.mutate({ id: reviewTarget.id, status: reviewTarget.status, admin_notes: reviewNotes.trim() || undefined }) }}>Submit Decision</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={viewRequestOpen} onOpenChange={setViewRequestOpen}>
        <DialogContent className='sm:max-w-[620px]'>
          <DialogHeader>
            <DialogTitle>Verification Request Details</DialogTitle>
            <DialogDescription>Detailed request record and profile verification history.</DialogDescription>
          </DialogHeader>
          {requestDetailsQuery.isLoading ? (
            <p className='text-sm text-muted-foreground'>Loading request details...</p>
          ) : (
            <div className='space-y-3'>
              <div className='rounded-lg border bg-muted/20 p-3'>
                <p className='font-medium'>{requestDetailsQuery.data?.data?.creative_profile?.official_name || requestDetailsQuery.data?.data?.creative_profile?.username || 'Unknown profile'}</p>
                <p className='text-muted-foreground text-sm'>{requestDetailsQuery.data?.data?.creative_profile?.email || 'No email available'}</p>
                <p className='mt-2 text-sm'>Status: <span className='font-medium'>{requestDetailsQuery.data?.data?.status ?? 'N/A'}</span></p>
                <p className='text-sm'>Requested: <span className='font-medium'>{fmt(requestDetailsQuery.data?.data?.requested_at || requestDetailsQuery.data?.data?.created_at)}</span></p>
              </div>
              <div className='rounded-lg border bg-muted/20 p-3'>
                <p className='text-sm font-medium'>Request Notes</p>
                <p className='text-sm text-muted-foreground'>{requestDetailsQuery.data?.data?.request_notes || 'No request notes'}</p>
              </div>
              <div className='rounded-lg border bg-muted/20 p-3'>
                <p className='text-sm font-medium'>Admin Notes</p>
                <p className='text-sm text-muted-foreground'>{requestDetailsQuery.data?.data?.admin_notes || 'No admin notes'}</p>
              </div>
              <div className='rounded-lg border bg-muted/20 p-3'>
                <p className='text-sm font-medium'>Profile request history</p>
                {profileRequestHistoryQuery.isLoading ? (
                  <p className='text-sm text-muted-foreground'>Loading profile history...</p>
                ) : (profileRequestHistoryQuery.data?.data?.length ?? 0) === 0 ? (
                  <p className='text-sm text-muted-foreground'>No prior requests for this profile.</p>
                ) : (
                  <div className='mt-2 space-y-1.5'>
                    {(profileRequestHistoryQuery.data?.data ?? []).map((item) => (
                      <div key={item.id} className='flex items-center justify-between rounded-md border bg-background/70 px-2.5 py-1.5'>
                        <div className='min-w-0'>
                          <p className='truncate text-xs font-medium'>#{item.id}</p>
                          <p className='text-[11px] text-muted-foreground'>
                            Requested: {fmt(item.requested_at || item.created_at)}
                          </p>
                        </div>
                        <Badge variant='outline' className='ml-2 shrink-0'>
                          {item.status || 'N/A'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant='secondary'
              onClick={() => {
                const profileId = String(
                  requestDetailsQuery.data?.data?.creative_profile_id ||
                  requestDetailsQuery.data?.data?.creative_profile?.id ||
                  ''
                )
                if (!profileId) return toast.error('Profile ID not available for this request.')
                setReqProfileId(profileId)
                setReqPage(1)
                setRequestsView('all')
                setViewRequestOpen(false)
              }}
            >
              View All Profile Requests
            </Button>
            <Button variant='outline' onClick={() => setViewRequestOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={deleteTypeOpen} onOpenChange={setDeleteTypeOpen} title='Delete type' desc={`Delete \"${deleteTypeName}\"?`} confirmText='Delete' destructive handleConfirm={()=>deleteTypeMutation.mutate(deleteTypeId)} />
      <ConfirmDialog open={deleteDocOpen} onOpenChange={setDeleteDocOpen} title='Delete document' desc={`Delete document \"${deleteDocId}\"?`} confirmText='Delete' destructive handleConfirm={()=>deleteDocMutation.mutate(deleteDocId)} />
      <ConfirmDialog open={deleteRequestOpen} onOpenChange={setDeleteRequestOpen} title='Delete verification request' desc='Delete this verification request?' confirmText='Delete request' destructive handleConfirm={() => deleteRequestMutation.mutate(deleteRequestId)} />
      <ConfirmDialog open={deleteRequestByProfileOpen} onOpenChange={setDeleteRequestByProfileOpen} title='Delete profile verification requests' desc='Delete all verification requests for this profile?' confirmText='Delete all' destructive handleConfirm={() => deleteRequestsByProfileMutation.mutate(deleteRequestByProfileId)} />
    </>
  )
}
