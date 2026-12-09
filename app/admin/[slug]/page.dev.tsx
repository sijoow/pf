import { ProjectForm } from "@/components/admin/ProjectForm";
import "../admin.css";

export const metadata = { title: "프로젝트 고치기", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <main className="ad"><ProjectForm slug={(await params).slug} /></main>;
}
