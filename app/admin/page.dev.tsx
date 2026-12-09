import { ProjectList } from "@/components/admin/ProjectList";
import "./admin.css";

export const metadata = { title: "포트폴리오 관리", robots: { index: false } };

export default function Page() {
  return <main className="ad"><ProjectList /></main>;
}
