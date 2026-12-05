import type { ReactNode } from "react";
import { Link } from "wouter";
import { ArrowRight, Compass, MapPin, Scale } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { usePublishedDesignContent } from "@/lib/design-content";
import type { DesignContentRecord } from "@/lib/design-content";
import { publicationLabel, publicContentQueryState, withPublicationFields } from "@/lib/content-publication";

export type ExploreTool = "schools" | "majors" | "programs" | "map";

const toolLabels: Record<ExploreTool, string> = {
  schools: "Trường học",
  majors: "Ngành học",
  programs: "Chương trình",
  map: "Bản đồ",
};

export function useExploreGuides(tool: ExploreTool) {
  const query = usePublishedDesignContent("explore-guide");
  const { records } = query;
  return {
    guides: records.map(withPublicationFields).filter((record) => record.metadata.tool === tool),
    queryState: publicContentQueryState(query),
  };
}

export function GuideNotes({ guides }: { guides: DesignContentRecord[] }) {
  if (!guides.length) return null;
  return (
    <section className="mt-8 space-y-3" aria-label="Hướng dẫn">
      {guides.map((guide) => (
        <article key={guide.id} className="rounded-xl border border-[#f0d6b6] bg-[#fff9f0] p-4">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[.14em] text-[#a45c21]">{publicationLabel(guide, "editorial")}</p>
          <h2 className="font-display text-base font-bold text-[#172235]">{guide.title}</h2>
          {guide.summary && <p className="mt-1 text-sm text-[#596273]">{guide.summary}</p>}
          {guide.body && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#39445a]">{guide.body}</p>}
          <p className="mt-3 text-xs leading-5 text-[#788292]">{guide.origin === "shared" ? "Hướng dẫn biên tập đã duyệt để tham khảo; không phải thông tin chính thức do trường ban hành." : "Bản xem trước cục bộ trong môi trường phát triển; chưa được xác minh."}</p>
        </article>
      ))}
    </section>
  );
}

export default function ExploreFrame({ tool, eyebrow, title, description, children }: {
  tool: ExploreTool; eyebrow: string; title: string; description: string; children: ReactNode;
}) {
  const { guides, queryState } = useExploreGuides(tool);
  return (
    <PublicLayout>
      <main className="min-h-[70vh] bg-[#f7f8fa]">
        <div className="border-b border-[#e4e7ed] bg-white">
          <div className="mx-auto max-w-7xl px-4 pb-7 pt-8 sm:px-7 lg:pb-9 lg:pt-11">
            <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.16em] text-[#ba1c36]">
              <Compass className="h-4 w-4" /> {eyebrow}
            </div>
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div className="max-w-3xl">
                <h1 className="font-display text-3xl font-extrabold tracking-[-.04em] text-[#172235] sm:text-4xl">{title}</h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-[#606a7a] sm:text-base">{description}</p>
              </div>
              <div className="flex flex-wrap gap-2" aria-label="Công cụ khám phá">
                {([
                  ["schools", "/so-sanh/truong-hoc", Scale],
                  ["majors", "/so-sanh/nganh", Compass],
                  ["programs", "/so-sanh/chuong-trinh", ArrowRight],
                  ["map", "/ban-do", MapPin],
                ] as const).map(([key, href, Icon]) => (
                  <Link key={key} href={href} aria-current={tool === key ? "page" : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition ${tool === key ? "border-[#172235] bg-[#172235] text-white" : "border-[#dfe3e9] bg-white text-[#465164] hover:border-[#ba1c36] hover:text-[#ba1c36]"}`}>
                    <Icon className="h-3.5 w-3.5" />{toolLabels[key]}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-7 lg:py-9">
          {children}
          <p className="mt-4 text-xs leading-5 text-[#788292]">Danh mục trường/chương trình phản ánh dữ liệu thực tế hiện có, không xác nhận tuyển sinh trong năm cụ thể. Nội dung biên tập đã duyệt trên máy chủ được phân biệt với bản xem trước cục bộ (chỉ có ở môi trường phát triển, chưa xác minh); hướng dẫn biên tập không phải thông báo chính thức của trường.</p>
          {queryState.loading && <p role="status" className="mt-4 rounded-lg border border-[#dfe3e9] bg-white px-4 py-3 text-xs text-[#606a7a]">Đang tải hướng dẫn đã xuất bản…</p>}
          {queryState.error && <p role="alert" className="mt-4 rounded-lg border border-[#efdfc7] bg-[#fff9f0] px-4 py-3 text-xs text-[#795a34]">{queryState.error}{queryState.retry && <button type="button" onClick={queryState.retry} className="ml-2 font-bold underline">Thử tải lại</button>}</p>}
          {!queryState.loading && <GuideNotes guides={guides} />}
        </div>
      </main>
    </PublicLayout>
  );
}

export function MissingValue({ children = "Chưa có dữ liệu" }: { children?: string }) {
  return <span className="text-[#8a93a1]">{children}</span>;
}