// A template (unlike a layout) re-mounts on every navigation, which is
// what lets this fade/slide-in replay for each new page.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}
