import { useEffect, useMemo, useState } from 'react';
import {
  closestCorners,
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { Plus, Search } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import type { Issue, IssuePriority, IssueStatus, OrgMember } from '../types';
import { CreateIssueModal } from './CreateIssueModal';
import { IssueCard } from './IssueCard';
import { IssueDetailDrawer } from './IssueDetailDrawer';
import { KanbanColumn } from './KanbanColumn';

const COLUMNS: Array<{ status: IssueStatus; label: string; dotClass: string }> = [
  { status: 'BACKLOG', label: 'Backlog', dotClass: 'bg-zinc-400' },
  { status: 'IN_PROGRESS', label: 'In Progress', dotClass: 'bg-sky-400' },
  { status: 'IN_REVIEW', label: 'In Review', dotClass: 'bg-amber-400' },
  { status: 'DONE', label: 'Done', dotClass: 'bg-emerald-400' },
];

const COLUMN_STATUSES = COLUMNS.map((c) => c.status);

interface KanbanBoardProps {
  orgId: string;
  projectId: string;
  members: OrgMember[];
  canDelete: boolean;
}

export function KanbanBoard({ orgId, projectId, members, canDelete }: KanbanBoardProps) {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<IssuePriority | ''>('');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('');

  // Drag & Modal states
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [createStatus, setCreateStatus] = useState<IssueStatus | null>(null);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  async function loadIssues() {
    setError('');
    try {
      const params: Record<string, string> = {};
      if (search.trim()) params.search = search.trim();
      if (priorityFilter) params.priority = priorityFilter;
      if (assigneeFilter) params.assigneeId = assigneeFilter;

      const res = await api.get<{ issues: Issue[] }>(
        `/orgs/${orgId}/projects/${projectId}/issues`,
        { params }
      );
      setIssues(res.data.issues);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load issues'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      loadIssues();
    }, 180);
    return () => clearTimeout(timer);
  }, [orgId, projectId, search, priorityFilter, assigneeFilter]);

  const issuesByStatus = useMemo(() => {
    const grouped: Record<IssueStatus, Issue[]> = {
      BACKLOG: [],
      IN_PROGRESS: [],
      IN_REVIEW: [],
      DONE: [],
    };
    for (const issue of issues) {
      grouped[issue.status].push(issue);
    }
    for (const status of COLUMN_STATUSES) {
      grouped[status].sort((a, b) => a.order - b.order);
    }
    return grouped;
  }, [issues]);

  const activeDragIssue = activeDragId
    ? issues.find((i) => i._id === activeDragId) ?? null
    : null;

  function handleDragStart(event: DragStartEvent) {
    setActiveDragId(String(event.active.id));
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    const draggedIssue = issues.find((i) => i._id === activeId);
    if (!draggedIssue) return;

    const isOverColumn = COLUMN_STATUSES.includes(overId as IssueStatus);
    const targetStatus: IssueStatus = isOverColumn
      ? (overId as IssueStatus)
      : (issues.find((i) => i._id === overId)?.status ?? draggedIssue.status);

    const previousIssues = issues;
    let targetOrder = 0;
    let nextIssues: Issue[];

    if (draggedIssue.status === targetStatus) {
      const columnItems = [...issuesByStatus[targetStatus]];
      const oldIndex = columnItems.findIndex((i) => i._id === activeId);
      const newIndex = isOverColumn
        ? columnItems.length - 1
        : columnItems.findIndex((i) => i._id === overId);

      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;

      const reordered = arrayMove(columnItems, oldIndex, newIndex).map((item, idx) => ({
        ...item,
        order: idx,
      }));
      targetOrder = newIndex;

      const reorderedMap = new Map(reordered.map((i) => [i._id, i]));
      nextIssues = issues.map((item) => reorderedMap.get(item._id) ?? item);
    } else {
      const sourceItems = issuesByStatus[draggedIssue.status]
        .filter((i) => i._id !== activeId)
        .map((item, idx) => ({ ...item, order: idx }));

      const destItems = [...issuesByStatus[targetStatus]];
      const overIndex = isOverColumn
        ? destItems.length
        : destItems.findIndex((i) => i._id === overId);
      targetOrder = overIndex >= 0 ? overIndex : destItems.length;

      destItems.splice(targetOrder, 0, { ...draggedIssue, status: targetStatus });
      const reindexedDest = destItems.map((item, idx) => ({ ...item, order: idx }));

      const updatedMap = new Map([
        ...sourceItems.map((i) => [i._id, i] as const),
        ...reindexedDest.map((i) => [i._id, i] as const),
      ]);
      nextIssues = issues.map((item) => updatedMap.get(item._id) ?? item);
    }

    // Optimistic UI update
    setIssues(nextIssues);
    setError('');

    try {
      await api.patch(`/orgs/${orgId}/projects/${projectId}/issues/${activeId}/move`, {
        status: targetStatus,
        order: targetOrder,
      });
    } catch (err) {
      // Roll back if request fails
      setIssues(previousIssues);
      setError(getErrorMessage(err, 'Could not move issue'));
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-56 flex-1 max-w-xs">
            <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or key (e.g. ENG-1)..."
              className="w-full rounded-lg bg-zinc-900 border border-zinc-800 pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as IssuePriority | '')}
            className="rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {members.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => setCreateStatus('BACKLOG')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 text-xs font-medium text-white transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Issue
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-3.5 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* Board Columns */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {COLUMNS.map((col) => (
            <div
              key={col.status}
              className="h-96 rounded-2xl border border-zinc-800/70 bg-zinc-900/30 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {COLUMNS.map((col) => (
              <KanbanColumn
                key={col.status}
                status={col.status}
                label={col.label}
                dotClass={col.dotClass}
                issues={issuesByStatus[col.status]}
                onSelectIssue={setSelectedIssueId}
                onQuickAdd={setCreateStatus}
              />
            ))}
          </div>

          <DragOverlay>
            {activeDragIssue ? (
              <IssueCard issue={activeDragIssue} onSelect={() => {}} isOverlay />
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* Create Issue Modal */}
      {createStatus && (
        <CreateIssueModal
          orgId={orgId}
          projectId={projectId}
          members={members}
          initialStatus={createStatus}
          onClose={() => setCreateStatus(null)}
          onCreated={(issue) => setIssues((prev) => [...prev, issue])}
        />
      )}

      {/* Issue Detail Slide-Over Drawer */}
      {selectedIssueId && (
        <IssueDetailDrawer
          orgId={orgId}
          projectId={projectId}
          issueId={selectedIssueId}
          members={members}
          canDelete={canDelete}
          onClose={() => setSelectedIssueId(null)}
          onUpdated={() => loadIssues()}
          onDeleted={(deletedId) =>
            setIssues((prev) => prev.filter((item) => item._id !== deletedId))
          }
        />
      )}
    </div>
  );
}