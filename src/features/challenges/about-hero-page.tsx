import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { aboutHeroApi, challengesApi } from './api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

export function AboutHeroPage() {
  const queryClient = useQueryClient();
  const [heroType, setHeroType] = useState<'ABOUT' | 'CHALLENGE'>('ABOUT');
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>('');

  const { data: configuration, isLoading: configLoading } = useQuery({
    queryKey: ['about-hero-config'],
    queryFn: aboutHeroApi.getConfiguration,
  });

  const { data: challenges, isLoading: challengesLoading } = useQuery({
    queryKey: ['challenges-published'],
    queryFn: () => challengesApi.getPublished(),
  });

  useEffect(() => {
    if (configuration) {
      setHeroType(configuration.hero_type);
      setSelectedChallengeId(configuration.selected_challenge_id || '');
    }
  }, [configuration]);

  const updateMutation = useMutation({
    mutationFn: ({ heroType, selectedChallengeId }: { heroType: 'ABOUT' | 'CHALLENGE'; selectedChallengeId?: string }) =>
      aboutHeroApi.updateConfiguration(heroType, selectedChallengeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['about-hero-config'] });
      toast.success('About hero configuration updated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update configuration');
    },
  });

  const handleSave = () => {
    updateMutation.mutate({
      heroType,
      selectedChallengeId: heroType === 'CHALLENGE' ? selectedChallengeId : undefined,
    });
  };

  const selectedChallenge = challenges?.find((c) => c.id === selectedChallengeId);

  if (configLoading || challengesLoading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">About Page Hero Configuration</h1>
        <p className="text-muted-foreground">Configure which hero to display on the public About page</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Hero Type</CardTitle>
          <CardDescription>Choose what hero section to display on the About page</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <RadioGroup value={heroType} onValueChange={(value) => setHeroType(value as 'ABOUT' | 'CHALLENGE')}>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="ABOUT" id="about" />
              <Label htmlFor="about">Default About Hero</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="CHALLENGE" id="challenge" />
              <Label htmlFor="challenge">Featured Challenge Hero</Label>
            </div>
          </RadioGroup>

          {heroType === 'CHALLENGE' && (
            <div className="space-y-2">
              <Label>Select Challenge</Label>
              <Select value={selectedChallengeId} onValueChange={setSelectedChallengeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a published challenge" />
                </SelectTrigger>
                <SelectContent>
                  {challenges?.map((challenge) => (
                    <SelectItem key={challenge.id} value={challenge.id}>
                      {challenge.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {heroType === 'CHALLENGE' && selectedChallenge && (
            <div className="p-4 border rounded-lg bg-gray-50">
              <h3 className="font-medium mb-2">Preview</h3>
              <div className="text-sm space-y-1">
                <div><strong>Title:</strong> {selectedChallenge.title}</div>
                <div><strong>Type:</strong> {selectedChallenge.type}</div>
                <div><strong>Prize:</strong> {selectedChallenge.prize_amount ? `${Number(selectedChallenge.prize_amount).toLocaleString()} ${selectedChallenge.prize_currency || 'RWF'}` : 'TBD'}</div>
                <div><strong>Status:</strong> {selectedChallenge.status}</div>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={updateMutation.isPending || (heroType === 'CHALLENGE' && !selectedChallengeId)}>
              {updateMutation.isPending ? 'Saving...' : 'Save Configuration'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Current Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div><strong>Hero Type:</strong> {configuration?.hero_type || 'ABOUT'}</div>
            {configuration?.hero_type === 'CHALLENGE' && configuration.selected_challenge_id && (
              <div>
                <strong>Selected Challenge:</strong>{' '}
                {challenges?.find((c) => c.id === configuration.selected_challenge_id)?.title || 'Unknown'}
              </div>
            )}
            <div><strong>Last Updated:</strong> {configuration?.updated_at ? new Date(configuration.updated_at).toLocaleString() : 'Never'}</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
