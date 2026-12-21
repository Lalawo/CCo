import { useState, type FormEvent } from "react";
import { ArrowRight, Search, SlidersHorizontal } from "lucide-react";
import { useLocation } from "wouter";

const SEARCH_TYPES = [
  { value: "jobs", label: "Việc làm", route: "/viec-lam" },
  { value: "internships", label: "Thực tập", route: "/thuc-tap" },
  { value: "schools", label: "Trường học", route: "/truong-hoc" },
  { value: "companies", label: "Doanh nghiệp", route: "/doanh-nghiep" },
  { value: "admissions", label: "Tuyển sinh", route: "/tuyen-sinh" },
] as const;

export default function PublicSearch() {
  const [keyword, setKeyword] = useState("");
  const [type, setType] = useState<(typeof SEARCH_TYPES)[number]["value"]>("jobs");
  const [, navigate] = useLocation();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const destination = SEARCH_TYPES.find((item) => item.value === type);
    if (!destination) return;
    const query = keyword.trim();
    navigate(query ? `${destination.route}?q=${encodeURIComponent(query)}` : destination.route);
  }

  return (
    <form onSubmit={submit} className="w-full max-w-4xl" data-testid="form-public-search">
      <div className="rounded-[.75rem] border border-[#e4e6eb] bg-white p-1.5 shadow-[0_14px_38px_-24px_rgba(8,18,40,.45)] sm:flex sm:items-center">
        <label className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3 sm:px-4">
          <Search className="h-4 w-4 shrink-0 text-[#858d9a]" aria-hidden="true" />
          <span className="sr-only">Từ khóa tìm kiếm</span>
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Tên vị trí, ngành học, trường hoặc công ty"
            className="w-full min-w-0 bg-transparent text-[13px] text-[#202b40] outline-none placeholder:text-[#9aa1ad]"
            data-testid="input-search-keyword"
          />
        </label>
        <div className="flex items-center gap-2 border-t border-[#eceef2] px-3 py-2 sm:border-l sm:border-t-0 sm:px-3">
          <SlidersHorizontal className="h-4 w-4 text-[#858d9a]" aria-hidden="true" />
          <label className="sr-only" htmlFor="search-category">Danh mục</label>
          <select
            id="search-category"
            value={type}
            onChange={(event) => setType(event.target.value as (typeof SEARCH_TYPES)[number]["value"])}
            className="min-w-32 flex-1 cursor-pointer bg-transparent py-1 text-sm font-semibold text-[#354158] outline-none sm:flex-none"
            data-testid="select-search-category"
          >
            {SEARCH_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </div>
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-md bg-[#c51e4b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#a91840] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c51e4b] sm:w-auto"
          data-testid="button-search-submit"
        >
          Tìm kiếm <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-2 px-2 text-[10px] text-[#aab0bc] sm:gap-x-3">
        <span className="font-semibold uppercase tracking-[.14em] text-[#c0c5ce]">Phổ biến:</span>
        {SEARCH_TYPES.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => {
              setType(item.value);
              const query = keyword.trim();
              navigate(query ? `${item.route}?q=${encodeURIComponent(query)}` : item.route);
            }}
            className="rounded-full bg-white/10 px-2.5 py-1 text-[#d4d7e0] transition hover:bg-white/20 hover:text-white"
            data-testid={`link-search-${item.value}`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </form>
  );
}