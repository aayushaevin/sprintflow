import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { MessageSquare } from 'lucide-react';
import type { Issue, IssuePriority } from '../types';

export const PRIORITY_STYLES: Record<IssuePriority, string> = {
  LOW: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  MEDIUM: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  HIGH: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  URGENT: 'bg-red-500/15 text-red-300 border-red-500/30',
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

interface IssueCardProps {
  issue: Issue;
  onSelect: (issueId: string) => void;
  isOverlay?: boolean;
}

export function IssueCard({ issue, onSelect, isOverlay = false }: IssueCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: issue._id,
    disabled: isOverlay,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onSelect(issue._id)}
      className={`group rounded-xl border bg-zinc-900 p-3.5 text-left transition select-none cursor-grab active:cursor-grabbing ${
        isDragging
          ? 'opacity-40 border-indigo-500/60'
          : isOverlay
            ? 'border-indigo-500 shadow-2xl shadow-indigo-950/50 rotate-1'
            : 'border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/90'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-[11px] font-mono text-zinc-400">{issue.issueKey}</span>
        <span
          className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${PRIORITY_STYLES[issue.priority]}`}
        >
          {issue.priority}
        </span>
      </div>

      <p className="text-sm font-medium text-zinc-100 leading-snug mb-3 line-clamp-2">
        {issue.title}
      </p>

      <div className="flex items-center justify-between text-xs text-zinc-500">
        <span className="inline-flex items-center gap-1">
          <MessageSquare className="h-3.5 w-3.5" />
          {issue.comments?.length ?? 0}
        </span>

        {issue.assigneeId ? (
          <span
            title={`Assigned to ${issue.assigneeId.name}`}
            className="h-6 w-6 rounded-full bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 text-[10px] font-semibold flex items-center justify-center"
          >
            {getInitials(issue.assigneeId.name)}
          </span>
        ) : (
          <span className="text-[11px] text-zinc-600">Unassigned</span>
        )}
      </div>
    </div>
  );
}