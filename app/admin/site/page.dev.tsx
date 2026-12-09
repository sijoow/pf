import { SiteForm } from "@/components/admin/SiteForm";
import "../admin.css";

export const metadata = { title: "첫 화면 글 고치기", robots: { index: false } };

export default function Page() {
  return <main className="ad"><SiteForm /></main>;
}
