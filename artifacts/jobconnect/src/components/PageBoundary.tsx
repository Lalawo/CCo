import { Component, type ReactNode } from "react";

/** Shown when the code of a page cannot be downloaded, for example when the connection drops. */
export default class PageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    console.error("page failed", error);
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center" role="alert">
        <p className="text-base font-semibold text-[#172235]">Không tải được trang này. Vui lòng tải lại, nếu vẫn lỗi hãy kiểm tra kết nối mạng.</p>
        <button type="button" onClick={() => window.location.reload()} className="rounded-full bg-[#bd1e46] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#8e1a3b]">
          Tải lại trang
        </button>
      </div>
    );
  }
}
