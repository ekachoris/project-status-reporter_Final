/**
 * Task Delta Comparison Utility
 * Compares two sets of task snapshots and identifies changes
 */

export interface TaskSnapshot {
  id?: string;
  name: string;
  status: string;
  assignedTo?: string;
  daysOverdue?: number;
  isWeeklyHighlight?: boolean;
  isOnHoldBlocked?: boolean;
  weeklyHighlight?: boolean; // legacy fallback
  onHoldBlocked?: boolean; // legacy fallback
  [key: string]: any;
}

export interface TaskDelta {
  id: string;
  name: string;
  changeType: 'added' | 'removed' | 'changed';
  statusFrom?: string;
  statusTo?: string;
  assigneeFrom?: string | null;
  assigneeTo?: string | null;
  overdueFrom?: number;
  overdueTo?: number;
  highlightFrom?: boolean;
  highlightTo?: boolean;
  blockedFrom?: boolean;
  blockedTo?: boolean;
  becameClosed?: boolean;
  becameBlocked?: boolean;
  becameOverdue?: boolean;
}

export interface DeltaSummary {
  added: number;
  removed: number;
  changed: number;
  unchangedCount: number;
  closedThisWeek: number;
  newlyBlocked: number;
  becameOverdue: number;
  newHighlights: number;
  totalTasksCurrent: number;
  totalTasksPrevious: number;
}

function getTaskKey(task: TaskSnapshot): string {
  // Use id if available, fallback to name for old snapshots
  return task.id || task.name;
}

function isClosed(status: string): boolean {
  const closedStatuses = ['done', 'closed', 'resolved', 'complete', 'completed'];
  return closedStatuses.includes(status.toLowerCase());
}

export function computeTaskDeltas(
  previousTasks: TaskSnapshot[],
  currentTasks: TaskSnapshot[]
): { deltas: TaskDelta[]; summary: DeltaSummary } {
  // Build lookup maps
  const previousMap = new Map(previousTasks.map((t) => [getTaskKey(t), t]));
  const currentMap = new Map(currentTasks.map((t) => [getTaskKey(t), t]));

  const deltas: TaskDelta[] = [];
  const closedThisWeek = new Set<string>();
  const newlyBlocked = new Set<string>();
  const becameOverdue = new Set<string>();
  const newHighlights = new Set<string>();

  // Process all current tasks
  for (const currentTask of currentTasks) {
    const key = getTaskKey(currentTask);
    const previousTask = previousMap.get(key);

    if (!previousTask) {
      // ADDED: New task this week
      deltas.push({
        id: key,
        name: currentTask.name,
        changeType: 'added',
        statusTo: currentTask.status,
        assigneeTo: currentTask.assignedTo || null,
        overdueTo: currentTask.daysOverdue || 0,
        highlightTo: currentTask.isWeeklyHighlight || currentTask.weeklyHighlight || false,
        blockedTo: currentTask.isOnHoldBlocked || currentTask.onHoldBlocked || false,
      });
      continue;
    }

    // CHANGED or NO_CHANGE: Compare fields
    const changes: Partial<TaskDelta> = {
      id: key,
      name: currentTask.name,
    };

    let hasChanges = false;

    // Status change
    if (previousTask.status !== currentTask.status) {
      changes.statusFrom = previousTask.status;
      changes.statusTo = currentTask.status;
      hasChanges = true;

      // Check if became closed
      if (!isClosed(previousTask.status) && isClosed(currentTask.status)) {
        changes.becameClosed = true;
        closedThisWeek.add(key);
      }
    }

    // Assignee change
    if ((previousTask.assignedTo || null) !== (currentTask.assignedTo || null)) {
      changes.assigneeFrom = previousTask.assignedTo || null;
      changes.assigneeTo = currentTask.assignedTo || null;
      hasChanges = true;
    }

    // Overdue change
    const prevOverdue = previousTask.daysOverdue || 0;
    const currOverdue = currentTask.daysOverdue || 0;
    if (prevOverdue !== currOverdue) {
      changes.overdueFrom = prevOverdue;
      changes.overdueTo = currOverdue;
      hasChanges = true;

      // Check if became overdue
      if (prevOverdue === 0 && currOverdue > 0) {
        changes.becameOverdue = true;
        becameOverdue.add(key);
      }
    }

    // Weekly highlight change
    const prevHighlight = previousTask.isWeeklyHighlight || previousTask.weeklyHighlight || false;
    const currHighlight = currentTask.isWeeklyHighlight || currentTask.weeklyHighlight || false;
    if (prevHighlight !== currHighlight) {
      changes.highlightFrom = prevHighlight;
      changes.highlightTo = currHighlight;
      hasChanges = true;

      if (!prevHighlight && currHighlight) {
        newHighlights.add(key);
      }
    }

    // On hold/blocked change
    const prevBlocked = previousTask.isOnHoldBlocked || previousTask.onHoldBlocked || false;
    const currBlocked = currentTask.isOnHoldBlocked || currentTask.onHoldBlocked || false;
    if (prevBlocked !== currBlocked) {
      changes.blockedFrom = prevBlocked;
      changes.blockedTo = currBlocked;
      hasChanges = true;

      if (!prevBlocked && currBlocked) {
        changes.becameBlocked = true;
        newlyBlocked.add(key);
      }
    }

    // Only add to deltas if there are actual changes
    if (hasChanges) {
      deltas.push({
        id: key,
        name: currentTask.name,
        changeType: 'changed',
        ...changes,
      } as TaskDelta);
    }
  }

  // Process tasks that were removed
  for (const previousTask of previousTasks) {
    const key = getTaskKey(previousTask);
    if (!currentMap.has(key)) {
      deltas.push({
        id: key,
        name: previousTask.name,
        changeType: 'removed',
        statusFrom: previousTask.status,
        assigneeFrom: previousTask.assignedTo || null,
        overdueFrom: previousTask.daysOverdue || 0,
        highlightFrom: previousTask.isWeeklyHighlight || previousTask.weeklyHighlight || false,
        blockedFrom: previousTask.isOnHoldBlocked || previousTask.onHoldBlocked || false,
      });
    }
  }

  // Calculate unchanged count
  const unchangedCount = currentTasks.length - deltas.filter((d) => d.changeType !== 'removed').length;

  // Build summary
  const summary: DeltaSummary = {
    added: deltas.filter((d) => d.changeType === 'added').length,
    removed: deltas.filter((d) => d.changeType === 'removed').length,
    changed: deltas.filter((d) => d.changeType === 'changed').length,
    unchangedCount: Math.max(0, unchangedCount),
    closedThisWeek: closedThisWeek.size,
    newlyBlocked: newlyBlocked.size,
    becameOverdue: becameOverdue.size,
    newHighlights: newHighlights.size,
    totalTasksCurrent: currentTasks.length,
    totalTasksPrevious: previousTasks.length,
  };

  return { deltas, summary };
}
