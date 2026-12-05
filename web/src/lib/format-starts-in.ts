/** "starts in 1h 5m" / "starts in 45 min" / "starts in 2 days" - shared
 *  by the dashboard's upcoming-contest banner and the Live Contests
 *  list so a student can actually see how long until a scheduled
 *  contest begins, not just a bare "Scheduled"/"SOON" label. */
export function formatStartsIn(scheduledAt: string): string {
  const diffMs = new Date(scheduledAt).getTime() - Date.now();
  if (diffMs <= 0) return "starting soon";
  const totalMinutes = Math.ceil(diffMs / 60000);
  if (totalMinutes < 60) return `starts in ${totalMinutes} min`;
  const totalHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (totalHours < 24) return `starts in ${totalHours}h${minutes > 0 ? ` ${minutes}m` : ""}`;
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return `starts in ${days}d${hours > 0 ? ` ${hours}h` : ""}`;
}

/** The actual date/time to show alongside the countdown - e.g. "Fri, Dec 5, 7:40 PM". */
export function formatScheduledTime(scheduledAt: string): string {
  return new Date(scheduledAt).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
