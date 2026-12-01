import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Clock, MessageSquare, Send, Trash2, X } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import type {
  ActivityLogItem,
  Issue,
  IssuePriority,
  IssueStatus,
  OrgMember,
} from '../types';

interface IssueDetailDrawerProps {
  orgId: string;
  projectId: string;
  issueId: string;
  members: OrgMember[];
  canDelete: boolean;
  onClose: () => void;
  onUpdated: (issue: Issue) => void;
  onDeleted: (issueId: string) => void;
}

function formatActivity(item: ActivityLogItem): string {
  const actor = item.actorId?.name ?? 'Someone';
  const meta = item.metadata ?? {};
  switch (item.action) {
    case 'ISSUE_CREATED':
      return `${actor} created this issue`;
    case 'STATUS_CHANGED':
      return `${actor} moved status from ${String(meta.from)} to ${String(meta.to)}`;
    case 'PRIORITY_CHANGED':
      return `${actor} changed priority from ${String(meta.from)} to ${String(meta.to)}`;
    case 'ASSIGNEE_CHANGED':
      return `${actor} updated the assignee`;
    case 'COMMENT_ADDED':
      return `${actor} added a comment`;
    default:
      return `${actor} updated issue details`;
  }
}

export function IssueDetailDrawer({
  orgId,
  projectId,
  issueId,
  members,
  canDelete,
  onClose,
  onUpdated,
  onDeleted,
}: IssueDetailDrawerProps) {
  const [issue, setIssue] = useState<Issue | null>(null);
  const [activities, setActivities] = useState<ActivityLogItem[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function fetchDetail() {
    try {
      const res = await api.get<{ issue: Issue; activities: ActivityLogItem[] }>(
        `/orgs/${orgId}/projects/${projectId}/issues/${issueId}`
      );
      setIssue(res.data.issue);
      setActivities(res.data.activities);
      setTitle(res.data.issue.title);
      setDescription(res.data.issue.description);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load issue details'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    fetchDetail();
  }, [orgId, projectId, issueId]);

  async function patchIssue(payload: Partial<{
    title: string;
    description: string;
    status: IssueStatus;
    priority: IssuePriority;
    assigneeId: string | null;
  }>) {
    setError('');
    setSaving(true);
    try {
      const res = await api.patch<{ issue: Issue }>(
        `/orgs/${orgId}/projects/${projectId}/issues/${issueId}`,
        payload
      );
      onUpdated(res.data.issue);
      await fetchDetail();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update issue'));
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveText(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await patchIssue({ title: title.trim(), description: description.trim() });
  }

  async function handleAddComment(e: FormEvent) {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setError('');
    try {
      await api.post(`/orgs/${orgId}/projects/${projectId}/issues/${issueId}/comments`, {
        body: commentBody.trim(),
      });
      setCommentBody('');
      await fetchDetail();
      if (issue) {
        onUpdated({ ...issue, comments: [...issue.comments] });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to post comment'));
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete ${issue?.issueKey}? This cannot be undone.`)) return;
    try {
      await api.delete(`/orgs/${orgId}/projects/${projectId}/issues/${issueId}`);
      onDeleted(issueId);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete issue'));
    }
  }

  const textDirty = issue && (title !== issue.title || description !== issue.description);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-zinc-950 border-l border-zinc-800 h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="h-14 px-5 border-b border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-200">
              {issue?.issueKey ?? '...'}
            </span>
            {saving && <span className="text-xs text-zinc-400">Saving...</span>}
          </div>

          <div className="flex items-center gap-1.5">
            {canDelete && issue && (
              <button
                onClick={handleDelete}
                title="Delete issue"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-zinc-900 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {error && (
            <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          {loading || !issue ? (
            <p className="text-sm text-zinc-400">Loading issue...</p>
          ) : (
            <>
              {/* Title & Description */}
              <form onSubmit={handleSaveText} className="space-y-3">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg bg-transparent border border-transparent hover:border-zinc-800 focus:border-indigo-500 focus:bg-zinc-900 px-2 py-1.5 text-lg font-semibold text-zinc-100 focus:outline-none"
                />
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add a description..."
                  className="w-full rounded-lg bg-zinc-900/60 border border-zinc-800 focus:border-indigo-500 px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none resize-none"
                />
                {textDirty && (
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 text-xs font-medium text-white cursor-pointer"
                    >
                      Save changes
                    </button>
                  </div>
                )}
              </form>

              {/* Metadata Controls */}
              <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-zinc-400 mb-1">
                    Status
                  </label>
                  <select
                    value={issue.status}
                    onChange={(e) => patchIssue({ status: e.target.value as IssueStatus })}
                    className="w-full rounded-md bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="BACKLOG">Backlog</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-zinc-400 mb-1">
                    Priority
                  </label>
                  <select
                    value={issue.priority}
                    onChange={(e) => patchIssue({ priority: e.target.value as IssuePriority })}
                    className="w-full rounded-md bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-zinc-400 mb-1">
                    Assignee
                  </label>
                  <select
                    value={issue.assigneeId?._id ?? ''}
                    onChange={(e) => patchIssue({ assigneeId: e.target.value || null })}
                    className="w-full rounded-md bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">Unassigned</option>
                    {members.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Comments */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Comments ({issue.comments.length})
                </h3>

                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    placeholder="Write a comment..."
                    className="flex-1 rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 text-xs font-medium text-white cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Post
                  </button>
                </form>

                <div className="space-y-2.5">
                  {issue.comments.map((comment) => (
                    <div
                      key={comment._id}
                      className="rounded-xl bg-zinc-900/60 border border-zinc-800/80 p-3"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-zinc-200">
                          {comment.authorId?.name ?? 'Member'}
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          {new Date(comment.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm text-zinc-300 whitespace-pre-wrap">{comment.body}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Automated Audit Trail */}
              <div className="space-y-3 pt-2 border-t border-zinc-800">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Audit Trail ({activities.length})
                </h3>

                <div className="space-y-2">
                  {activities.map((item) => (
                    <div
                      key={item._id}
                      className="flex items-start justify-between gap-3 text-xs text-zinc-400 py-1.5 border-b border-zinc-900 last:border-0"
                    >
                      <span>{formatActivity(item)}</span>
                      <span className="shrink-0 text-[11px] text-zinc-500">
                        {new Date(item.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}