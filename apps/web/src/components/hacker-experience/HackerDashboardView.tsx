'use client';

import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import {
  LayoutDashboard,
  Users2,
  FileCode2,
  Scale,
  Award,
  Megaphone,
  Stamp,
  ShieldCheck,
  Send,
  X,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@almosthack/ui';
import { useHackerWorkspace } from './use-hacker-workspace';
import { Focus, WorkList } from '../../demo/Focus';
import { useRouter } from 'next/navigation';
import { HackerTeamWorkspace } from './HackerTeamWorkspace';
import { HackerRepositoryCard } from './HackerRepositoryCard';
import { HackerSubmissionWorkspace } from './HackerSubmissionWorkspace';
import { TransparentJudgingView } from '../transparent-judging/TransparentJudgingView';
import { HackerResultsAndAwards } from './HackerResultsAndAwards';
import { HackerAnnouncementsCard } from './HackerAnnouncementsCard';

export function JoinEvent({ onJoin }: { onJoin: (id: string) => void }) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const {
    data: events = [],
    isLoading,
    error,
  } = useQuery<
    {
      id: string;
      name: string;
      registrationEndsAt: string;
      requiresApproval: boolean;
      decision?: string;
    }[]
  >({
    queryKey: ['discover', user?.id],
    queryFn: () => apiClient.get('/hackathons/discover'),
  });
  const join = useMutation({
    mutationFn: (id: string) => apiClient.createHackathonRegistration(id, {}),
    onSuccess: async (response, id) => {
      await Promise.all(
        ['hacker-hackathons', 'discover', 'events'].map((key) =>
          cache.invalidateQueries({ queryKey: [key] })
        )
      );
      if (response.status === 'REGISTERED') onJoin(id);
    },
  });
  return (
    <div className="space-y-3 rounded-xl border border-zinc-700 bg-zinc-900 text-zinc-100 p-5">
      <h2 className="font-semibold">Open for registration</h2>
      {isLoading ? (
        'Checking events…'
      ) : error ? (
        error.message
      ) : events.length === 0 ? (
        <p className="text-sm text-zinc-400">
          No public hackathons are accepting new registrations right now.
        </p>
      ) : (
        events.map((event) => (
          <div className="flex flex-wrap gap-3 items-center justify-between" key={event.id}>
            <span>
              {event.name}
              <small className="block text-zinc-400">
                Closes {new Date(event.registrationEndsAt).toLocaleString()}
              </small>
            </span>
            <button
              className="bg-blue-600 rounded-lg text-sm px-4 py-2"
              disabled={join.isPending || !!event.decision}
              onClick={() => join.mutate(event.id)}
            >
              {event.decision === 'WAITLISTED'
                ? 'Awaiting approval'
                : event.decision === 'REJECTED'
                  ? 'Declined'
                  : event.requiresApproval
                    ? 'Request a place'
                    : 'Register'}
            </button>
          </div>
        ))
      )}
      {join.error && (
        <p role="alert" className="text-red-400">
          {join.error.message}
        </p>
      )}
    </div>
  );
}

export interface HackerDashboardViewProps {
  hackathonId?: string;
  initialTab?:
    'overview' | 'team' | 'submission' | 'judging' | 'results' | 'certificates' | 'announcements';
}

export const HackerDashboardView: React.FC<HackerDashboardViewProps> = ({
  hackathonId,
  initialTab = 'overview',
}) => {
  const {
    tracks,
    repository,
    outcome,
    submitted,
    isLoading,
    eventError,
    hackathons,
    activeHackathon,
    setActiveHackathonId,
    team,
    incomingInvitations,
    submission,
    announcements,
    certificates,
    submissionForm,
    setSubmissionForm,
    submissionChecklist,
    milestones,
    nextAction,
    activeTab,
    setActiveTab,
    isSubmitConfirmOpen,
    setIsSubmitConfirmOpen,
    submissionSuccessMessage,
    actionError,
    saveDraftMutation,
    finalizeSubmissionMutation,
    acceptInvitationMutation,
    declineInvitationMutation,
  } = useHackerWorkspace({ initialHackathonId: hackathonId, initialTab });
  const router = useRouter();
  const linked = repository || submission?.repository;
  if (eventError) return <p role="alert">{eventError.message}</p>;
  if (!activeHackathon)
    return isLoading ? (
      <p>Loading workspace…</p>
    ) : (
      <div className="space-y-4">
        <h1 className="text-xl">Join a hackathon to start your workspace</h1>
        <JoinEvent onJoin={setActiveHackathonId} />
      </div>
    );

  // Handle Next Action trigger click
  const handleTriggerNextAction = () => {
    if (incomingInvitations.length && !team) return setActiveTab('team');
    if (nextAction.type === 'CONNECT_REPOSITORY') return router.push('/repositories');
    switch (nextAction.actionTarget) {
      case 'team':
        setActiveTab('team');
        break;
      case 'submission':
        setActiveTab('submission');
        break;
      case 'judging':
        setActiveTab('judging');
        break;
      case 'results':
      case 'certificates':
        setActiveTab('results');
        break;
      default:
        setActiveTab('overview');
        break;
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'team',
      label: 'My Team',
      icon: Users2,
      badge: incomingInvitations.length > 0 ? String(incomingInvitations.length) : undefined,
    },
    {
      id: 'submission',
      label: 'Submission',
      icon: FileCode2,
      badge: submitted ? '✓' : `${submissionChecklist.completionPercent}%`,
    },
    { id: 'judging', label: 'Judging', icon: Scale },
    { id: 'results', label: 'Results', icon: Award },
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
  ];

  return (
    <div
      className="space-y-6 max-w-7xl mx-auto text-left"
      role="region"
      aria-label="Hacker Workspace Portal"
    >
      <div className="deskNav">
        <div>
          <h1>{activeHackathon.name}</h1>
          <p>
            {new Date(activeHackathon.endsAt).getTime() > Date.now()
              ? 'Submission deadline'
              : 'Event ended'}{' '}
            ·{' '}
            {new Date(activeHackathon.endsAt).toLocaleString(undefined, {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </p>
        </div>
        {hackathons.length > 1 && (
          <select
            aria-label="Switch hackathon"
            value={activeHackathon.id}
            onChange={(e) => setActiveHackathonId(e.target.value)}
          >
            {hackathons.map((h) => (
              <option value={h.id} key={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        )}
      </div>
      {/* Tab Navigation */}
      <div className="workspaceTabs flex items-center gap-2 overflow-x-auto border-b border-[#DCDDD3] pb-1 text-xs font-mono font-bold">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-[6px] transition-colors flex items-center gap-2 shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#028051] text-white shadow-xs'
                  : 'bg-[#FFFDF8] border border-[#DCDDD3] text-[#6D7068] hover:text-[#171914]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-[#E2EBDD] text-[#028051] border border-[#B8CEB0]'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Dynamic Tab Content Views */}
      {activeTab === 'overview' && (
        <div className="personalDesk">
          <Focus
            variant={1}
            label={team?.name || 'Your entry'}
            title={
              incomingInvitations.length && !team ? 'You have a team invitation' : nextAction.title
            }
            detail={
              incomingInvitations.length && !team
                ? 'Review the invitation before starting a new team.'
                : nextAction.description
            }
            cta={incomingInvitations.length && !team ? 'Review invitation' : nextAction.actionLabel}
            act={handleTriggerNextAction}
          />
          <WorkList
            title="Project checklist"
            items={[
              {
                name: team?.name || 'Team',
                info: team ? 'View members and invitations' : 'Create or join a team',
                act: () => setActiveTab('team'),
                done: !!team,
              },
              {
                name: linked?.repositoryFullName || 'GitHub repository',
                info: linked ? 'Review linked repository' : 'Connect your project',
                act: () => router.push('/repositories'),
                done: !!linked,
              },
              {
                name: submissionForm.title || 'Submission',
                info: submitted
                  ? 'Submitted'
                  : submissionChecklist.completedItems +
                    ' of ' +
                    submissionChecklist.totalItems +
                    ' requirements met',
                act: () => setActiveTab('submission'),
                done: submitted,
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'team' && (
        <HackerTeamWorkspace
          key={activeHackathon.id}
          eventId={activeHackathon.id}
          isTeamLocked={team?.locked}
          team={team ?? null}
          incomingInvitations={incomingInvitations}
          onAcceptInvitation={async (id) => {
            acceptInvitationMutation.mutate(id);
          }}
          onDeclineInvitation={async (id) => {
            declineInvitationMutation.mutate(id);
          }}
          isAccepting={acceptInvitationMutation.isPending}
          isDeclining={declineInvitationMutation.isPending}
        />
      )}

      {activeTab === 'submission' && (
        <div className="space-y-6">
          <HackerSubmissionWorkspace
            tracks={tracks}
            submission={submission ?? null}
            formState={submissionForm}
            onChangeForm={(updates) => setSubmissionForm((prev) => ({ ...prev, ...updates }))}
            checklist={submissionChecklist}
            isSavingDraft={saveDraftMutation.isPending}
            isSubmitting={finalizeSubmissionMutation.isPending}
            onSaveDraft={() => saveDraftMutation.mutate()}
            onSubmitFinal={() => setIsSubmitConfirmOpen(true)}
            successMessage={submissionSuccessMessage}
            actionError={actionError}
          />

          <HackerRepositoryCard
            repositoryUrl={linked?.repositoryUrl}
            repositoryFullName={linked?.repositoryFullName}
            defaultBranch={linked?.defaultBranch}
            commitSha={submission?.commitSha || undefined}
          />
        </div>
      )}

      {activeTab === 'judging' && (
        <TransparentJudgingView
          key={activeHackathon.id}
          hackathonId={activeHackathon.id}
          submissionId={submission?.id}
        />
      )}

      {activeTab === 'results' && (
        <HackerResultsAndAwards
          isPublished={milestones.results === 'PUBLISHED'}
          score={outcome?.finalScore}
          rank={outcome?.rank}
          totalTeams={outcome?.totalRanked}
          awards={outcome?.awardTitle ? [outcome.awardTitle] : []}
          certificates={certificates.filter(
            (c) => c.hackathonId === activeHackathon.id && c.status === 'ISSUED'
          )}
        />
      )}

      {activeTab === 'announcements' && <HackerAnnouncementsCard announcements={announcements} />}

      {activeTab === 'overview' && <JoinEvent onJoin={setActiveHackathonId} />}
      {(acceptInvitationMutation.error || declineInvitationMutation.error) && (
        <p role="alert">
          {(acceptInvitationMutation.error || declineInvitationMutation.error)?.message}
        </p>
      )}
      {/* Consequential Final Submission Confirmation Dialog */}
      {isSubmitConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-dialog-title"
        >
          <div className="w-full max-w-lg bg-[#FFFDF8] border border-[#DCDDD3] rounded-[12px] shadow-2xl p-6 text-left space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#DCDDD3] pb-3">
              <div className="flex items-center gap-2 text-[#028051]">
                <Send className="w-5 h-5" />
                <h3
                  id="submit-dialog-title"
                  className="font-heading font-extrabold text-base text-[#171914]"
                >
                  Confirm Final Project Submission
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSubmitConfirmOpen(false)}
                className="p-1 text-[#6D7068] hover:text-[#171914] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Summary */}
            <div className="p-3.5 rounded-[8px] bg-[#F7F4EA] border border-[#DCDDD3] space-y-2 text-xs font-mono">
              <div className="font-heading font-extrabold text-sm text-[#171914]">
                {submissionForm.title}
              </div>
              <div className="text-[#6D7068]">
                Team: <strong className="text-[#171914]">{team?.name || 'My Squad'}</strong>
              </div>
              <div className="text-[#6D7068] truncate">
                Live Demo: <strong className="text-[#171914]">{submissionForm.demoUrl}</strong>
              </div>
            </div>

            {/* Warning Callout */}
            <div className="p-3 rounded-[6px] bg-[#FFF4DC] border border-[#F0D597] text-xs font-mono text-[#785A12] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="text-[11px] leading-relaxed">
                <strong>Submission Lock Notice:</strong> Submitting finalizes your project. After
                server confirmation, your submission will be locked and assigned to judges for
                evaluation.
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DCDDD3]">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsSubmitConfirmOpen(false)}
                className="text-xs font-mono"
              >
                Back to Edit
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={async () => {
                  await finalizeSubmissionMutation.mutateAsync();
                }}
                isLoading={finalizeSubmissionMutation.isPending}
                leftIcon={<Send className="w-3.5 h-3.5" />}
                className="text-xs font-mono font-bold"
              >
                Confirm & Submit Project
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
