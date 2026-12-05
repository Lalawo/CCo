export type ExploreToolId = "schools" | "majors" | "programs" | "map";
export type SourceMode = "catalog" | "catalog-and-guides";
export type ExploreToolConfig = {
  id: ExploreToolId;
  title: string;
  description: string;
  order: number;
  source: SourceMode;
  compareLimit: number;
  helpText: string;
  available: boolean;
};
export type Guide = { id: string; tool: ExploreToolId; title: string; summary: string; body: string };
export type ScenarioEvent = { id: string; tool: ExploreToolId; action: "open" | "search" | "compare" | "map"; session: string; day: string };
export type ChangeEntry = { id: string; at: string; summary: string; toolId?: ExploreToolId };
export type ExploreWorkspaceState = {
  tools: ExploreToolConfig[];
  guides: Guide[];
  events: ScenarioEvent[];
  history: ChangeEntry[];
};

const LEGACY_SCHOOL_DESCRIPTION = "Đặt tối đa ba hồ sơ trường cạnh nhau theo thông tin danh mục đang có.";
const LEGACY_SCHOOL_HELP = "Chọn tối đa ba trường để đối chiếu.";
const GENERIC_SCHOOL_DESCRIPTION = "Đối chiếu hồ sơ trường theo thông tin danh mục đang có.";
const GENERIC_SCHOOL_HELP = "Chọn trường để đối chiếu thông tin trong danh mục hiện có.";

export function previewToolDescription(tool: ExploreToolConfig) {
  return tool.id === "schools" && tool.description === LEGACY_SCHOOL_DESCRIPTION
    ? GENERIC_SCHOOL_DESCRIPTION
    : tool.description;
}

export function previewToolHelpText(tool: ExploreToolConfig) {
  return tool.id === "schools" && tool.helpText === LEGACY_SCHOOL_HELP
    ? GENERIC_SCHOOL_HELP
    : tool.helpText;
}

export const TOOL_META: Record<ExploreToolId, {
  path: string; family: string; icon: string; sourceLabel: string; capabilities: string[];
  coverage: { label: string; state: "Có" | "Một phần" | "Chưa có"; note: string }[];
}> = {
  schools: {
    path: "/so-sanh/truong-hoc", family: "Đối chiếu", icon: "school", sourceLabel: "Danh mục trường",
    capabilities: ["Tìm theo tên, mã, tỉnh/thành", "Đối chiếu tối đa 3 hồ sơ", "Mở trang hồ sơ trường"],
    coverage: [
      { label: "Tên, mã, tỉnh/thành", state: "Có", note: "Dùng trường dữ liệu có trong danh mục." },
      { label: "Loại trường, địa chỉ", state: "Một phần", note: "Có thể trống ở từng hồ sơ; giao diện hiện rõ phần thiếu." },
      { label: "Quy mô, giới thiệu", state: "Một phần", note: "Chỉ so sánh khi hồ sơ có cung cấp." },
      { label: "Nguồn xác minh theo trường", state: "Chưa có", note: "Trang công khai không khẳng định mọi trường dữ liệu đã xác minh." },
    ],
  },
  majors: {
    path: "/so-sanh/nganh", family: "Đối chiếu", icon: "major", sourceLabel: "Danh mục chương trình",
    capabilities: ["Chọn trường cần đối chiếu", "Gom theo lĩnh vực đào tạo", "Giữ mã chương trình riêng"],
    coverage: [
      { label: "Tên lĩnh vực (fieldName)", state: "Có", note: "Đối chiếu từ bản ghi chương trình hiện có." },
      { label: "Mã chương trình", state: "Có", note: "Giữ riêng để không gộp khác biệt." },
      { label: "Học phí, điểm chuẩn", state: "Chưa có", note: "Không suy diễn từ danh mục ngành." },
      { label: "Nguồn xác minh từng ngành", state: "Chưa có", note: "Danh mục không đồng nghĩa thông báo tuyển sinh." },
    ],
  },
  programs: {
    path: "/so-sanh/chuong-trinh", family: "Đối chiếu", icon: "program", sourceLabel: "Danh mục chương trình",
    capabilities: ["Chọn tối đa 3 trường", "Đối chiếu mã và tên chương trình", "Xem bậc, đơn vị, trạng thái khi có"],
    coverage: [
      { label: "Mã, tên chương trình", state: "Có", note: "Hiển thị theo dữ liệu danh mục thực tế." },
      { label: "Bậc, đơn vị, trạng thái", state: "Một phần", note: "Phụ thuộc các trường dữ liệu hiện có." },
      { label: "Học phí, điều kiện, chỉ tiêu", state: "Chưa có", note: "Trang không tự thêm các thuộc tính này." },
      { label: "Nguồn xác minh tuyển sinh", state: "Chưa có", note: "Không phải thông tin tuyển sinh chính thức." },
    ],
  },
  map: {
    path: "/ban-do", family: "Bản đồ", icon: "map", sourceLabel: "Danh mục trường + OpenStreetMap",
    capabilities: ["Bản đồ nền Việt Nam", "Lọc danh sách theo tỉnh/thành", "Mở truy vấn địa chỉ trên OSM"],
    coverage: [
      { label: "Bản đồ nền địa lý", state: "Có", note: "Bản đồ tham khảo từ OpenStreetMap." },
      { label: "Tỉnh/thành, địa chỉ", state: "Một phần", note: "Lọc theo thông tin có trong danh mục." },
      { label: "Tọa độ từng trường đã xác minh", state: "Chưa có", note: "Không hiển thị ghim trường chưa được xác minh." },
      { label: "Định vị chính xác", state: "Chưa có", note: "Truy vấn OSM bên ngoài chỉ để tham khảo địa chỉ." },
    ],
  },
};

const originalGuides: Guide[] = [
  { id: "guide-schools", tool: "schools", title: "Đặt tiêu chí trước khi so sánh", summary: "Một danh sách ngắn thường hữu ích hơn việc tìm trường theo thứ hạng.", body: "Chọn trước điều bạn quan tâm: khu vực, loại hình, quy mô hoặc ngành muốn tìm hiểu. Đối chiếu hồ sơ hiện có và mở trang trường để kiểm tra thêm. Chỗ trống chỉ có nghĩa là danh mục chưa cung cấp thông tin đó." },
  { id: "guide-majors", tool: "majors", title: "Đọc tên ngành cùng mã chương trình", summary: "Tên lĩnh vực giúp định hướng; mã chương trình giữ lại khác biệt.", body: "Hai chương trình có tên gần nhau vẫn có thể khác mã hoặc cấu trúc đào tạo. Hãy xem cả tên lĩnh vực và mã đang được hiển thị, sau đó tham khảo thông tin từ trường trước khi lựa chọn." },
  { id: "guide-programs", tool: "programs", title: "So sánh chương trình theo thông tin có sẵn", summary: "Bắt đầu với tên, mã và đơn vị đào tạo.", body: "Danh mục hiện phản ánh các trường dữ liệu đang có. Không suy ra học phí, phương thức xét tuyển hay điểm chuẩn từ một mã chương trình. Hãy kiểm tra trang tuyển sinh chính thức của trường cho năm bạn quan tâm." },
  { id: "guide-map", tool: "map", title: "Dùng bản đồ như điểm bắt đầu", summary: "Bản đồ nền cho góc nhìn địa lý, không thay thế xác nhận vị trí.", body: "Lọc danh sách theo tỉnh/thành để thu hẹp lựa chọn. Tìm địa chỉ trên OpenStreetMap chỉ là thao tác tham khảo; vị trí trường cụ thể chưa được xác minh nếu danh mục chưa có tọa độ." },
];

const scenarioRows: Array<[ExploreToolId, ScenarioEvent["action"], number]> = [
  ["schools", "open", 4], ["schools", "search", 3], ["schools", "compare", 3],
  ["majors", "open", 3], ["majors", "search", 2], ["majors", "compare", 2],
  ["programs", "open", 3], ["programs", "search", 2], ["programs", "compare", 2],
  ["map", "open", 4], ["map", "search", 3], ["map", "map", 2],
];
const sampleEvents: ScenarioEvent[] = scenarioRows.flatMap(([tool, action, count], group) =>
  Array.from({ length: count }, (_, i) => ({
    id: `sample-${group}-${i}`,
    tool,
    action,
    session: `Tình huống ${String(((group * 7 + i * 3) % 11) + 1).padStart(2, "0")}`,
    day: `2025-05-${String(((group + i) % 12) + 3).padStart(2, "0")}`,
  })),
);

export function makeInitialExploreState(): ExploreWorkspaceState {
  return {
    tools: [
      { id: "schools", title: "So sánh trường", description: GENERIC_SCHOOL_DESCRIPTION, order: 1, source: "catalog", compareLimit: 3, helpText: GENERIC_SCHOOL_HELP, available: true },
      { id: "majors", title: "So sánh ngành", description: "Đối chiếu lĩnh vực đào tạo thực tế giữa các trường; giữ mã chương trình riêng.", order: 2, source: "catalog", compareLimit: 3, helpText: "Chọn trường để xem các lĩnh vực có trong danh mục.", available: true },
      { id: "programs", title: "So sánh chương trình", description: "Xem mã và thông tin chương trình đang được công khai từ danh mục.", order: 3, source: "catalog", compareLimit: 3, helpText: "Danh mục không tự bổ sung học phí, điều kiện hay điểm chuẩn.", available: true },
      { id: "map", title: "Bản đồ trường", description: "Tham khảo bản đồ địa lý, sau đó lọc danh mục trường theo tỉnh/thành.", order: 4, source: "catalog-and-guides", compareLimit: 1, helpText: "Chưa có tọa độ trường đã xác minh; không hiển thị ghim giả.", available: true },
    ],
    guides: originalGuides.map((guide) => ({ ...guide })),
    events: sampleEvents.map((event) => ({ ...event })),
    history: [],
  };
}

const isText = (value: unknown, max: number) => typeof value === "string" && value.length <= max;
export function isExploreWorkspaceState(value: unknown): value is ExploreWorkspaceState {
  if (!value || typeof value !== "object") return false;
  const data = value as ExploreWorkspaceState;
  const validIds = new Set(Object.keys(TOOL_META));
  return Array.isArray(data.tools) && data.tools.length === 4 &&
    new Set(data.tools.map((tool) => tool?.id)).size === 4 &&
    new Set(data.tools.map((tool) => tool?.order)).size === 4 &&
    (Object.keys(TOOL_META) as ExploreToolId[]).every((id) => data.tools.some((tool) => tool?.id === id)) &&
    data.tools.every((tool) => tool && validIds.has(tool.id) && isText(tool.title, 70) && tool.title.trim().length > 0 &&
      isText(tool.description, 240) && tool.description.trim().length > 0 &&
      Number.isInteger(tool.order) && tool.order >= 1 && tool.order <= 4 &&
      (tool.source === "catalog" || tool.source === "catalog-and-guides") &&
      Number.isInteger(tool.compareLimit) && tool.compareLimit >= 1 && tool.compareLimit <= 3 &&
      isText(tool.helpText, 240) && typeof tool.available === "boolean") &&
    Array.isArray(data.guides) && new Set(data.guides.map((guide) => guide?.id)).size === data.guides.length &&
    data.guides.every((guide) => isValidGuide(guide)) &&
    Array.isArray(data.events) && data.events.length <= 300 && data.events.every((event) =>
      event && typeof event.id === "string" && validIds.has(event.tool) && ["open", "search", "compare", "map"].includes(event.action) &&
      typeof event.session === "string" && typeof event.day === "string") &&
    Array.isArray(data.history) && data.history.length <= 200 && data.history.every((entry) =>
      entry && typeof entry.id === "string" && typeof entry.at === "string" && isText(entry.summary, 300) &&
      (entry.toolId === undefined || validIds.has(entry.toolId)));
}

export function isValidGuide(value: unknown): value is Guide {
  if (!value || typeof value !== "object") return false;
  const guide = value as Partial<Guide>;
  const validIds = new Set(Object.keys(TOOL_META));
  const title = guide.title;
  const summary = guide.summary;
  const body = guide.body;
  return typeof guide.id === "string" && guide.id.length > 0 &&
    typeof guide.tool === "string" && validIds.has(guide.tool) &&
    typeof title === "string" && title.length <= 100 && title.trim().length > 0 &&
    typeof summary === "string" && summary.length <= 240 &&
    typeof body === "string" && body.length <= 1500 && body.trim().length > 0;
}

export type ToolVisibilityFilter = "all" | "shown" | "hidden";
export function filterExploreTools(tools: ExploreToolConfig[], query: string, visibility: ToolVisibilityFilter) {
  const normalized = query.trim().toLocaleLowerCase("vi");
  return tools.filter((tool) =>
    (visibility === "all" || (visibility === "shown" ? tool.available : !tool.available)) &&
    (!normalized || `${tool.title} ${tool.description} ${TOOL_META[tool.id].sourceLabel}`.toLocaleLowerCase("vi").includes(normalized)),
  );
}

export function paginate<T>(rows: T[], page: number, pageSize: number) {
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  return {
    currentPage,
    totalPages,
    rows: rows.slice(startIndex, startIndex + pageSize),
    start: rows.length ? startIndex + 1 : 0,
    end: Math.min(startIndex + pageSize, rows.length),
    total: rows.length,
  };
}

export function validateTool(tool: ExploreToolConfig): string[] {
  const issues: string[] = [];
  if (!tool.title.trim()) issues.push("Tên công cụ không được để trống.");
  if (tool.title.trim().length > 60) issues.push("Tên công cụ tối đa 60 ký tự.");
  if (!tool.description.trim()) issues.push("Mô tả công cụ không được để trống.");
  if (tool.description.length > 220) issues.push("Mô tả tối đa 220 ký tự.");
  if (!Number.isInteger(tool.order) || tool.order < 1 || tool.order > 4) issues.push("Thứ tự phải nằm trong khoảng 1–4.");
  if (!Number.isInteger(tool.compareLimit) || tool.compareLimit < 1 || tool.compareLimit > 3) issues.push("Giới hạn đối chiếu phải từ 1 đến 3.");
  if (!tool.helpText.trim()) issues.push("Hướng dẫn ngắn cần có nội dung.");
  if (tool.helpText.length > 180) issues.push("Hướng dẫn ngắn tối đa 180 ký tự.");
  return issues;
}

export function calculateScenario(events: ScenarioEvent[]) {
  const sessions = new Set(events.map((event) => event.session)).size;
  const byTool = (Object.keys(TOOL_META) as ExploreToolId[]).map((id) => {
    const rows = events.filter((event) => event.tool === id);
    return {
      id,
      events: rows.length,
      sessions: new Set(rows.map((row) => row.session)).size,
      opens: rows.filter((row) => row.action === "open").length,
      intent: rows.filter((row) => row.action === "compare" || row.action === "map").length,
    };
  });
  return { sessions, events: events.length, byTool };
}