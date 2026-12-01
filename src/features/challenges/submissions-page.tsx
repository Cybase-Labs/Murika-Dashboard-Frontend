import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

interface Submission {
  id: string;
  challenge_id: string;
  application_id: string;
  user_id: string;
  title: string;
  description: string | null;
  status: 'DRAFT' | 'SUBMITTED' | 'UNDER_REVIEW' | 'EVALUATED' | 'AWARDED' | 'NOT_AWARDED';
  created_at: string;
  updated_at: string;
  submitted_at: string | null;
  challenge: {
    id: string;
    title: string;
  };
  application: {
    id: string;
    applicant_full_name: string;
    applicant_email: string;
  };
  attachments: Array<{
    id: string;
    file_name: string;
    file_url: string | null;
    file_type: string;
    file_size: number | null;
  }>;
}

export function SubmissionsPage() {
  const queryClient = useQueryClient();
  const [challengeFilter, setChallengeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);

  const { data: submissions, isLoading } = useQuery({
    queryKey: ['submissions', challengeFilter, statusFilter],
    queryFn: async () => {
      const params: any = {};
      if (challengeFilter !== 'all') params.challenge_id = challengeFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      const response = await axios.get(`${API_BASE_URL}/v1/challenges/submissions`, { params });
      return response.data;
    },
  });

  const { data: challenges } = useQuery({
    queryKey: ['challenges'],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE_URL}/v1/challenges`);
      return response.data;
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      axios.put(`${API_BASE_URL}/v1/challenges/submissions/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['submissions'] });
      toast.success('Submission status updated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update status');
    },
  });

  const filteredSubmissions = submissions?.filter((sub: Submission) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      sub.title.toLowerCase().includes(query) ||
      sub.application?.applicant_full_name.toLowerCase().includes(query) ||
      sub.application?.applicant_email.toLowerCase().includes(query) ||
      sub.challenge?.title.toLowerCase().includes(query)
    );
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      DRAFT: 'secondary',
      SUBMITTED: 'default',
      UNDER_REVIEW: 'outline',
      EVALUATED: 'default',
      AWARDED: 'default',
      NOT_AWARDED: 'destructive',
    };
    return <Badge variant={variants[status] || 'secondary'}>{status}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Submissions Management</h1>
        <p className="text-muted-foreground">Review and manage all challenge submissions</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle>All Submissions</CardTitle>
              <CardDescription>View and manage submissions across all challenges</CardDescription>
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Search by title, applicant, or challenge..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-[300px]"
              />
              <Select value={challengeFilter} onValueChange={setChallengeFilter}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Filter by challenge" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Challenges</SelectItem>
                  {challenges?.map((challenge: any) => (
                    <SelectItem key={challenge.id} value={challenge.id}>
                      {challenge.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="SUBMITTED">Submitted</SelectItem>
                  <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                  <SelectItem value="EVALUATED">Evaluated</SelectItem>
                  <SelectItem value="AWARDED">Awarded</SelectItem>
                  <SelectItem value="NOT_AWARDED">Not Awarded</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : !filteredSubmissions?.length ? (
            <div className="text-center py-8 text-muted-foreground">No submissions found</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Challenge</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Attachments</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSubmissions.map((submission: Submission) => (
                  <TableRow key={submission.id}>
                    <TableCell className="font-medium">{submission.title}</TableCell>
                    <TableCell>
                      <div>
                        <div>{submission.application?.applicant_full_name}</div>
                        <div className="text-sm text-muted-foreground">{submission.application?.applicant_email}</div>
                      </div>
                    </TableCell>
                    <TableCell>{submission.challenge?.title}</TableCell>
                    <TableCell>{getStatusBadge(submission.status)}</TableCell>
                    <TableCell>
                      {submission.submitted_at
                        ? new Date(submission.submitted_at).toLocaleDateString()
                        : 'Not submitted'}
                    </TableCell>
                    <TableCell>{submission.attachments?.length || 0}</TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedSubmission(submission)}
                      >
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {selectedSubmission && (
        <SubmissionDetailDialog
          submission={selectedSubmission}
          onClose={() => setSelectedSubmission(null)}
          onUpdateStatus={(status) =>
            updateStatusMutation.mutate({ id: selectedSubmission.id, status })
          }
          isUpdating={updateStatusMutation.isPending}
        />
      )}
    </div>
  );
}

function SubmissionDetailDialog({
  submission,
  onClose,
  onUpdateStatus,
  isUpdating,
}: {
  submission: Submission;
  onClose: () => void;
  onUpdateStatus: (status: string) => void;
  isUpdating: boolean;
}) {
  const [newStatus, setNewStatus] = useState(submission.status);

  const handleStatusUpdate = () => {
    onUpdateStatus(newStatus);
    onClose();
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Submission Details</DialogTitle>
          <DialogDescription>{submission.title}</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Submission Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Title</Label>
              <p className="font-medium">{submission.title}</p>
            </div>
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Status</Label>
              <p className="font-medium">{submission.status}</p>
            </div>
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Challenge</Label>
              <p className="font-medium">{submission.challenge?.title}</p>
            </div>
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Applicant</Label>
              <p className="font-medium">{submission.application?.applicant_full_name}</p>
            </div>
          </div>

          {submission.description && (
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Description</Label>
              <p className="mt-2 text-sm whitespace-pre-wrap">{submission.description}</p>
            </div>
          )}

          {/* Attachments */}
          {submission.attachments && submission.attachments.length > 0 && (
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Attachments</Label>
              <div className="space-y-2 mt-2">
                {submission.attachments.map((attachment) => (
                  <div key={attachment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <div className="font-medium">{attachment.file_name}</div>
                      <div className="text-sm text-muted-foreground">
                        {attachment.file_type} {attachment.file_size && `(${(attachment.file_size / 1024).toFixed(1)} KB)`}
                      </div>
                    </div>
                    {attachment.file_url && (
                      <a
                        href={attachment.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:underline"
                      >
                        View
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Update Status */}
          <div className="border-t pt-4">
            <Label className="text-sm font-medium text-muted-foreground">Update Status</Label>
            <div className="flex gap-2 mt-2">
              <Select value={newStatus} onValueChange={(value) => setNewStatus(value as any)}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="SUBMITTED">Submitted</SelectItem>
                  <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                  <SelectItem value="EVALUATED">Evaluated</SelectItem>
                  <SelectItem value="AWARDED">Awarded</SelectItem>
                  <SelectItem value="NOT_AWARDED">Not Awarded</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={handleStatusUpdate} disabled={isUpdating || newStatus === submission.status}>
                Update
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
