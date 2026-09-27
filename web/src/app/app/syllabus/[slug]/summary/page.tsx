import { notFound } from "next/navigation";
import { getSyllabusExam } from "@/lib/syllabus-data";
import { SyllabusSummaryView } from "@/components/syllabus/syllabus-summary-view";

export const metadata = {
  title: "Loksewa syllabus",
  description: "Official Lok Sewa Aayog exam scheme and topic-wise syllabus, with practice for every paper.",
};

export default async function SyllabusSummaryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const exam = getSyllabusExam(slug);
  if (!exam) notFound();
  return <SyllabusSummaryView exam={exam} backHref={`/app/syllabus/${exam.slug}`} />;
}
