import React, { useState } from 'react';
import { Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface FollowupReminderCellProps {
  followupAt?: string | null | undefined;
  ownerName?: string | null | undefined;
  showOwner?: boolean | undefined;
  onSave: (isoDate: string | null) => Promise<void>;
}

const toLocalDateTimeInput = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const FollowupReminderCell: React.FC<FollowupReminderCellProps> = ({
  followupAt,
  ownerName,
  showOwner = true,
  onSave,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draftValue, setDraftValue] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (nextValue: string | null) => {
    setIsSaving(true);
    try {
      await onSave(nextValue ? new Date(nextValue).toISOString() : null);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  if (isEditing) {
    return (
      <div className="flex flex-col gap-1.5 min-w-[170px]" onClick={(e) => e.stopPropagation()}>
        <input
          type="datetime-local"
          value={draftValue}
          onChange={(e) => setDraftValue(e.target.value)}
          className="h-7 text-[11px] bg-background border border-border rounded px-1.5"
        />
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="default"
            className="h-6 text-[10px] px-2 bg-emerald-600 hover:bg-emerald-700 text-white"
            disabled={isSaving || !draftValue}
            onClick={() => handleSave(draftValue)}
          >
            Save
          </Button>
          {followupAt && (
            <Button
              size="sm"
              variant="ghost"
              className="h-6 text-[10px] px-1.5 text-rose-500"
              disabled={isSaving}
              onClick={() => handleSave(null)}
            >
              Clear
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="h-6 text-[10px] px-1.5"
            onClick={() => setIsEditing(false)}
          >
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
      {(() => {
        if (!followupAt) {
          return (
            <button
              type="button"
              onClick={() => {
                setIsEditing(true);
                setDraftValue(toLocalDateTimeInput(new Date().toISOString()));
              }}
              className="text-[11px] text-primary hover:underline flex items-center gap-1"
            >
              <Calendar className="w-3 h-3" />
              Set reminder
            </button>
          );
        }
        const fuDate = new Date(followupAt);
        const now = new Date();
        const isOverdue = fuDate.getTime() < now.getTime();
        const isToday = fuDate.toDateString() === now.toDateString();
        const label = fuDate.toLocaleString('en-GB', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        });
        return (
          <button
            type="button"
            onClick={() => {
              setIsEditing(true);
              setDraftValue(toLocalDateTimeInput(followupAt));
            }}
            className="text-left group/fu"
            title="Click to reschedule follow-up"
          >
            <Badge
              variant="outline"
              className={`text-[10px] py-0 px-1.5 ${
                isOverdue
                  ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                  : isToday
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                  : 'bg-muted/50 text-foreground border-border'
              }`}
            >
              {isOverdue ? 'Overdue · ' : isToday ? 'Today · ' : ''}
              {label}
            </Badge>
          </button>
        );
      })()}
      {showOwner && (
        <div className="text-[10px] text-muted-foreground">
          {ownerName ? (
            <span>Owner: {ownerName}</span>
          ) : (
            <span className="italic">Unassigned</span>
          )}
        </div>
      )}
    </div>
  );
};
