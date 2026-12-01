import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import type { Issue, IssueStatus } from '../types';
import { IssueCard } from './IssueCard';

interface KanbanColumnProps {
  status: IssueStatus;
  label: string;
  dotClass: string;
  issues: Issue[];
  onSelectIssue: (issueId: string) => void;
  onQuickAdd: (status: IssueStatus) => void;
}

export function KanbanColumn({
  status,
  label,
  dotClass,
  issues,
  onSelectIssue,
  onQuickAdd,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-2xl border bg-zinc-900/40 p-3 min-h-[520px] transition ${
        isOver ? 'border-indigo-500/70 bg-indigo-950/20' : 'border-zinc-800/80'
      }`}
    >
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${dotClass}`} />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            {label}
          </h3>
          <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">
            {issues.length}
          </span>
        </div>

        <button
          onClick={() => onQuickAdd(status)}
          title={`Add issue to ${label}`}
          className="p-1 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <SortableContext items={issues.map((i) => i._id)} strategy={verticalListSortingStrategy}>
        <div className="flex-1 space-y-2.5">
          {issues.map((issue) => (
            <IssueCard key={issue._id} issue={issue} onSelect={onSelectIssue} />
          ))}

          {issues.length === 0 && (
            <div className="h-24 rounded-xl border border-dashed border-zinc-800 flex items-center justify-center text-xs text-zinc-600">
              Drop issues here
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
}