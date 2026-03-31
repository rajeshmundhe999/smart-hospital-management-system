/**
 * Smart Queue Sorting Algorithm
 *
 * Rules:
 * 1. Sort primarily by severity_score descending (higher = more urgent)
 * 2. For patients with score difference <= 20 → FIFO by arrived_at
 * 3. 'in-progress' always shown first, 'done' shown last
 */

function sortQueue(queueEntries) {
  // Separate by status
  const waiting = queueEntries.filter((e) => e.status === 'waiting');
  const inProgress = queueEntries.filter((e) => e.status === 'in-progress');
  const done = queueEntries.filter((e) => e.status === 'done');

  // Sort 'waiting' entries using smart priority algorithm
  const sortedWaiting = smartSort(waiting);

  // in-progress first, then sorted waiting, then done
  return [...inProgress, ...sortedWaiting, ...done];
}

function smartSort(entries) {
  if (entries.length <= 1) return entries;

  // Group entries into buckets where adjacent score difference <= 20
  // Sort by score descending first
  const byScore = [...entries].sort((a, b) => b.severity_score - a.severity_score);

  const groups = [];
  let currentGroup = [byScore[0]];

  for (let i = 1; i < byScore.length; i++) {
    const prev = currentGroup[currentGroup.length - 1];
    const curr = byScore[i];

    if (prev.severity_score - curr.severity_score <= 20) {
      // Within the same priority band → group together for FIFO
      currentGroup.push(curr);
    } else {
      groups.push(currentGroup);
      currentGroup = [curr];
    }
  }
  groups.push(currentGroup);

  // Within each group, sort by arrived_at (FIFO)
  const sorted = [];
  for (const group of groups) {
    const fifoSorted = group.sort(
      (a, b) => new Date(a.arrived_at) - new Date(b.arrived_at)
    );
    sorted.push(...fifoSorted);
  }

  return sorted;
}

function getPriorityFromScore(score) {
  if (score >= 71) return 'high';
  if (score >= 31) return 'medium';
  return 'low';
}

module.exports = { sortQueue, smartSort, getPriorityFromScore };
