import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

interface Evaluation {
  id: string;
  submission_id: string;
  judge_id: string;
  scores: Record<string, number> | null;
  total_score: number | null;
  comments: string | null;
  internal_notes: string | null;
  created_at: string;
  submission: {
    id: string;
    title: string;
    challenge: {
      id: string;
      title: string;
    };
    application: {
      id: string;
      applicant_full_name: string;
    };
  };
}

export function EvaluationsPage() {
  const [challengeFilter, setChallengeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEvaluation, setSelectedEvaluation] = useState<Evaluation | null>(null);

  const { data: evaluations, isLoading } = useQuery({
    queryKey: ['evaluations', challengeFilter],
    queryFn: async () => {
      const params: any = {};
      if (challengeFilter !== 'all') params.challenge_id = challengeFilter;
      const response = await axios.get(`${API_BASE_URL}/v1/challenges/evaluations`, { params });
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

  const filteredEvaluations = evaluations?.filter((eval_: Evaluation) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      eval_.submission?.title.toLowerCase().includes(query) ||
      eval_.submission?.application?.applicant_full_name.toLowerCase().includes(query) ||
      eval_.submission?.challenge?.title.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Evaluations & Judging</h1>
        <p className="text-muted-foreground">Review and manage submission evaluations</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle>All Evaluations</CardTitle>
              <CardDescription>View and manage evaluations across all challenges</CardDescription>
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Search by submission, applicant, or challenge..."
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
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : !filteredEvaluations?.length ? (
            <div className="text-center py-8 text-muted-foreground">No evaluations found</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Submission</TableHead>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Challenge</TableHead>
                  <TableHead>Total Score</TableHead>
                  <TableHead>Judge</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEvaluations.map((evaluation: Evaluation) => (
                  <TableRow key={evaluation.id}>
                    <TableCell className="font-medium">{evaluation.submission?.title}</TableCell>
                    <TableCell>{evaluation.submission?.application?.applicant_full_name}</TableCell>
                    <TableCell>{evaluation.submission?.challenge?.title}</TableCell>
                    <TableCell>
                      {evaluation.total_score !== null ? evaluation.total_score : 'N/A'}
                    </TableCell>
                    <TableCell>{evaluation.judge_id}</TableCell>
                    <TableCell>{new Date(evaluation.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedEvaluation(evaluation)}
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {selectedEvaluation && (
        <EvaluationDetailDialog
          evaluation={selectedEvaluation}
          onClose={() => setSelectedEvaluation(null)}
        />
      )}
    </div>
  );
}

function EvaluationDetailDialog({
  evaluation,
  onClose,
}: {
  evaluation: Evaluation;
  onClose: () => void;
}) {
  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Evaluation Details</DialogTitle>
          <DialogDescription>{evaluation.submission?.title}</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Evaluation Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Submission</Label>
              <p className="font-medium">{evaluation.submission?.title}</p>
            </div>
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Challenge</Label>
              <p className="font-medium">{evaluation.submission?.challenge?.title}</p>
            </div>
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Applicant</Label>
              <p className="font-medium">{evaluation.submission?.application?.applicant_full_name}</p>
            </div>
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Total Score</Label>
              <p className="font-medium text-2xl">{evaluation.total_score !== null ? evaluation.total_score : 'N/A'}</p>
            </div>
          </div>

          {/* Scores */}
          {evaluation.scores && (
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Scores</Label>
              <div className="mt-2 space-y-2">
                {Object.entries(evaluation.scores).map(([criterion, score]) => (
                  <div key={criterion} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium capitalize">{criterion.replace(/_/g, ' ')}</span>
                    <span className="text-2xl font-bold">{score}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Comments */}
          {evaluation.comments && (
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Comments</Label>
              <p className="mt-2 text-sm whitespace-pre-wrap">{evaluation.comments}</p>
            </div>
          )}

          {/* Internal Notes */}
          {evaluation.internal_notes && (
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Internal Notes</Label>
              <p className="mt-2 text-sm whitespace-pre-wrap bg-yellow-50 p-3 rounded-lg">
                {evaluation.internal_notes}
              </p>
            </div>
          )}

          {/* Metadata */}
          <div className="border-t pt-4 text-sm text-muted-foreground">
            <div>Judge ID: {evaluation.judge_id}</div>
            <div>Evaluated: {new Date(evaluation.created_at).toLocaleString()}</div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
