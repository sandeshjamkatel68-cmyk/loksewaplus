// The admin panel always renders light, regardless of whatever theme
// preference the logged-in account has set via /app/settings — there's
// no dark mode toggle in admin, and it shouldn't silently inherit one
// from the student-side preference either. Same data-theme="light"
// lock the public marketing page already uses.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div data-theme="light">{children}</div>;
}
