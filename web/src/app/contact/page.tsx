import type { Metadata } from "next";
import { ContactFormPage } from "@/components/contact/contact-form-page";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with Loksewa Plus to report a bug, ask a question, or suggest an exam category.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return <ContactFormPage />;
}
