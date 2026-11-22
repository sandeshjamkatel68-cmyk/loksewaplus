import { CardGridSkeleton } from "@/components/ui/skeleton";

// Painted immediately by Next's router during the route transition,
// before this segment's client component has even mounted - closes the
// blank-flash gap that used to sit in front of the component's own
// post-mount loading state.
export default function Loading() {
  return <CardGridSkeleton count={8} />;
}
