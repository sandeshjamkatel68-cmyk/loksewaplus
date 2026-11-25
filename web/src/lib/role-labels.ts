/** Display labels for the `profiles.role` DB values - the DB value for
 *  the sub-admin tier stays "staff" (no migration needed, matches the
 *  existing RLS policies everywhere), only the human-facing label
 *  changes to "Co-admin". Use this wherever a role is shown as text,
 *  so the rename only has to happen in one place. */
export const ROLE_LABELS: Record<string, string> = {
  student: "Student",
  staff: "Co-admin",
  reviewer: "Reviewer",
  admin: "Admin",
};

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}
