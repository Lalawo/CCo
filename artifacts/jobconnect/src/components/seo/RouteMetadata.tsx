import { useEffect } from "react";
import { useWebsite } from "@/hooks/use-website";
import { useLocation } from "wouter";

type PageMetadata = {
  title: string;
  description: string;
  indexable: boolean;
};

const SITE_NAME = "CareerConnect.vn";
const DEFAULT_DESCRIPTION =
  "CareerConnect kết nối cơ hội việc làm, thực tập, thông tin trường học và tuyển sinh cho người học, ứng viên, doanh nghiệp và trường học tại Việt Nam.";

const PUBLIC_PAGES: Record<string, Omit<PageMetadata, "indexable">> = {
  "/": {
    title: "Việc làm, thực tập & tuyển sinh",
    description: DEFAULT_DESCRIPTION,
  },
  "/viec-lam": {
    title: "Việc làm tại Việt Nam",
    description:
      "Khám phá tin việc làm trên CareerConnect theo ngành nghề và nhu cầu của bạn. Xem thông tin tuyển dụng và tìm hiểu cơ hội phù hợp cho bước tiếp theo.",
  },
  "/thuc-tap": {
    title: "Cơ hội thực tập",
    description:
      "Tìm hiểu các cơ hội thực tập dành cho sinh viên và người học trên CareerConnect. Khám phá thông tin chương trình để lựa chọn hướng trải nghiệm nghề nghiệp.",
  },
  "/thuc-tap/tot-nghiep": {
    title: "Thực tập tốt nghiệp",
    description:
      "Khám phá thông tin thực tập tốt nghiệp dành cho sinh viên trên CareerConnect. Tìm cơ hội và xem yêu cầu chương trình trước khi chuẩn bị hồ sơ ứng tuyển.",
  },
  "/thuc-tap/sinh-vien": {
    title: "Sinh viên đang tìm nơi thực tập",
    description:
      "Doanh nghiệp xem nhu cầu thực tập của sinh viên theo ngành, kỹ năng và thời gian. Thông tin ẩn danh; doanh nghiệp đã xác minh xem được đơn kèm CV và gửi lời mời.",
  },
  "/doanh-nghiep": {
    title: "Hồ sơ doanh nghiệp",
    description:
      "Tìm hiểu doanh nghiệp và thông tin tuyển dụng trên CareerConnect. Khám phá hồ sơ công ty để có thêm thông tin khi tìm việc hoặc thực tập tại Việt Nam.",
  },
  "/truong-hoc": {
    title: "Thông tin trường học",
    description:
      "Khám phá thông tin trường học trên CareerConnect để tìm hiểu môi trường học tập và các nội dung tuyển sinh được đăng tải cho người học tại Việt Nam.",
  },
  "/su-kien": { title: "Sự kiện nghề nghiệp và tuyển sinh", description: "Ngày hội việc làm, hội thảo, tư vấn tuyển sinh do doanh nghiệp và nhà trường tổ chức. Xem lịch và đăng ký tham dự trên CareerConnect." },
  "/career-fair": {
    title: "Ngày hội nghề nghiệp",
    description:
      "Theo dõi thông tin ngày hội nghề nghiệp trên CareerConnect. Tìm hiểu sự kiện kết nối người học, ứng viên, nhà tuyển dụng và các cơ hội nghề nghiệp.",
  },
  "/tuyen-sinh": {
    title: "Thông tin tuyển sinh",
    description:
      "Tìm hiểu thông tin tuyển sinh và các trường trên CareerConnect. Tham khảo nội dung được đăng tải để bắt đầu tìm kiếm lựa chọn học tập phù hợp.",
  },
  "/nha-tuyen-dung": { title: "Giải pháp tuyển dụng cho doanh nghiệp", description: "Đăng tin miễn phí, nhận hồ sơ có học vấn được nhà trường xác nhận và quản lý ứng viên trên bảng quy trình." },
  "/nha-truong": { title: "Không gian dành cho nhà trường", description: "Tuyển sinh, đào tạo, xác thực học vấn và theo dõi kết quả việc làm của sinh viên trên một nền tảng." },
  "/nganh-hoc": { title: "Tìm ngành học", description: "Tra cứu ngành học theo trường và danh mục đào tạo, xem thông tin hiện có cùng trạng thái xác minh." },
  "/chuong-trinh": { title: "Chương trình đào tạo", description: "Khám phá chương trình đào tạo theo trường, ngành và trình độ trong danh mục công khai." },
  "/tuyen-sinh/phuong-thuc": { title: "Phương thức tuyển sinh", description: "Tra cứu phương thức xét tuyển theo trường và năm tuyển sinh. Thông tin thiếu nguồn được ghi rõ chưa xác minh." },
  "/tuyen-sinh/to-hop": { title: "Tổ hợp xét tuyển", description: "Tham khảo tổ hợp môn và tìm thông tin tổ hợp do trường công bố; không tự suy đoán phương án tuyển sinh." },
  "/tuyen-sinh/chi-tieu": { title: "Chỉ tiêu tuyển sinh", description: "Xem chỉ tiêu hiện có theo trường, năm, ngành và phương thức cùng thông tin nguồn." },
  "/tuyen-sinh/lich": { title: "Lịch tuyển sinh", description: "Tra cứu mốc thời gian và các sự kiện tuyển sinh theo trường và năm." },
  "/gioi-thieu": { title: "Giới thiệu", description: "CareerConnect nối người học, người tìm việc, doanh nghiệp và nhà trường trên cùng một hành trình nghề nghiệp." },
  "/lien-he": { title: "Liên hệ", description: "Gửi câu hỏi, góp ý, yêu cầu hợp tác hoặc báo cáo vi phạm tới CareerConnect." },
  "/hoi-dap": { title: "Câu hỏi thường gặp", description: "Giải đáp nhanh cho người tìm việc, sinh viên, nhà tuyển dụng và nhà trường khi dùng CareerConnect." },
  "/tim-viec-an-toan": { title: "Tìm việc an toàn, tránh lừa đảo", description: "Dấu hiệu tin tuyển dụng lừa đảo phổ biến và cách tự bảo vệ khi ứng tuyển, phỏng vấn, nhận việc." },
  "/dieu-khoan-su-dung": { title: "Điều khoản sử dụng", description: "Các quy định áp dụng khi truy cập và sử dụng dịch vụ của CareerConnect." },
  "/chinh-sach-bao-mat": { title: "Chính sách bảo vệ dữ liệu cá nhân", description: "CareerConnect thu thập dữ liệu gì, dùng vào việc gì, chia sẻ với ai và quyền của bạn với dữ liệu của mình." },
  "/quy-che-hoat-dong": { title: "Quy chế hoạt động", description: "Nguyên tắc vận hành, quy trình đăng tin, kiểm duyệt và giải quyết khiếu nại trên CareerConnect." },
  "/cong-cu/kha-nang-dau-dai-hoc": { title: "Tính điểm tốt nghiệp THPT và khả năng đậu đại học", description: "Nhập điểm thi và học bạ để tính điểm xét tốt nghiệp, điểm xét tuyển có ưu tiên, rồi so với điểm chuẩn 2026 của từng ngành, từng trường." },
  "/cong-cu/tinh-tro-cap-that-nghiep": { title: "Tính trợ cấp thất nghiệp", description: "Ước tính mức hưởng và số tháng nhận trợ cấp thất nghiệp theo Luật Việc làm 2025." },
  "/cong-cu/tinh-thue-tncn": { title: "Quyết toán thuế TNCN", description: "Tính thuế thu nhập cá nhân cả năm theo biểu thuế lũy tiến, biết mình được hoàn hay phải nộp thêm." },
  "/cong-cu/ke-hoach-tiet-kiem": { title: "Kế hoạch tiết kiệm", description: "Tính số tiền tích lũy khi tiết kiệm đều mỗi tháng với lãi kép." },
  "/cong-cu/cau-hoi-phong-van": { title: "Câu hỏi phỏng vấn thường gặp", description: "Câu hỏi phỏng vấn phổ biến kèm mục đích, cách trả lời và câu trả lời mẫu cho sinh viên, người mới đi làm." },
  "/hoc-bong": { title: "Học bổng", description: "Tìm hiểu điều kiện, thời hạn và thông tin nguồn của các nội dung học bổng đang được hiển thị." },
  "/quy-doi-diem": { title: "Tra cứu bảng quy đổi điểm", description: "Tra cứu giá trị có trong bảng quy đổi theo trường, năm và nguồn; không nội suy hay áp dụng công thức chung." },
  "/tin-tuyen-sinh": { title: "Tin tuyển sinh", description: "Đọc và tìm kiếm các nội dung tuyển sinh được hiển thị trên CareerConnect." },
  "/dinh-huong/ban-do-360": { title: "Bản đồ 360° chọn ngành, chọn trường", description: "Tìm khối ngành hợp với sở thích và sức học, so sánh điểm chuẩn, chi phí, chất lượng trường và xếp nguyện vọng trên một trang." },
  "/dinh-huong/ban-than": { title: "Khám phá bản thân", description: "Bộ câu hỏi sở thích nghề nghiệp tham khảo giúp bạn tìm hiểu bản thân và định hướng bước tiếp theo." },
  "/dinh-huong/nganh-nghe": { title: "Khám phá ngành nghề", description: "Khám phá danh mục ngành nghề và cơ hội việc làm hiện có trên CareerConnect." },
  "/dinh-huong/chon-nganh": { title: "Chọn ngành học", description: "Tìm hiểu lựa chọn ngành học và chương trình đào tạo theo trường để xây dựng kế hoạch học tập." },
  "/dinh-huong/lo-trinh": { title: "Lộ trình nghề nghiệp", description: "Xây dựng kế hoạch phát triển nghề nghiệp, theo dõi các bước học tập và chuẩn bị kỹ năng." },
  "/dinh-huong/co-hoi": { title: "Cơ hội nghề nghiệp", description: "Tìm cơ hội việc làm theo ngành nghề và từ khóa trong dữ liệu tuyển dụng hiện có." },
  "/so-sanh/truong-hoc": { title: "So sánh trường", description: "Chọn tối đa ba trường để đối chiếu thông tin hiện có, không xếp hạng hay tự điền số liệu còn thiếu." },
  "/so-sanh/nganh": { title: "So sánh ngành học", description: "Đối chiếu ngành học từ danh mục đào tạo của các trường và ghi rõ các thông tin chưa có." },
  "/so-sanh/chuong-trinh": { title: "So sánh chương trình đào tạo", description: "So sánh mã, lĩnh vực và trình độ của các chương trình trong danh mục đào tạo." },
  "/ban-do": { title: "Bản đồ và tra cứu trường", description: "Tham khảo bản đồ Việt Nam và lọc danh sách trường theo tỉnh thành; không hiển thị vị trí trường chưa có tọa độ xác thực." },
  "/tham-quan": {
    title: "Tham quan doanh nghiệp",
    description:
      "Tìm hiểu các hoạt động tham quan doanh nghiệp trên CareerConnect và khám phá cơ hội để người học tiếp cận môi trường làm việc, ngành nghề và doanh nghiệp.",
  },
  "/hoc-tap": {
    title: "Tài nguyên học tập",
    description:
      "Khám phá khu vực học tập và phát triển nghề nghiệp trên CareerConnect. Tìm hiểu các tài nguyên hiện có để hỗ trợ hành trình học tập và chuẩn bị công việc.",
  },
  "/ai": {
    title: "Công cụ hỗ trợ nghề nghiệp",
    description:
      "Tìm hiểu các công cụ hỗ trợ học tập và nghề nghiệp trên CareerConnect. Nội dung gợi ý mang tính tham khảo và không thay thế quyết định của người dùng.",
  },
  "/diem-san": { title: "Điểm sàn có nguồn chính thức", description: "Tra cứu điểm sàn tuyển sinh kèm nguồn, ngày xác minh và trạng thái công bố. Không có nguồn nghĩa là chưa có dữ liệu chính thức." },
  "/diem-chuan": { title: "Điểm chuẩn có nguồn chính thức", description: "Tra cứu điểm chuẩn theo trường, ngành, năm, phương thức và tổ hợp với nguồn chính thức, ngày xác minh và trạng thái công bố." },
  "/so-sanh/diem-chuan": { title: "So sánh điểm chuẩn tương thích", description: "So sánh 2 đến 4 bản ghi điểm chuẩn cùng phương thức, cơ sở điểm và thang điểm. Không quy đổi và không xếp hạng." },
  "/search": {
    title: "Tìm kiếm cơ hội",
    description:
      "Tìm việc làm, cơ hội thực tập, doanh nghiệp và trường học trong các danh mục công khai hiện có trên CareerConnect.",
  },
  "/saved": {
    title: "Mục đã lưu trên thiết bị",
    description:
      "Xem và quản lý các mục công khai được đánh dấu trên thiết bị này. Danh sách đã lưu không đồng bộ với tài khoản CareerConnect.",
  },
};

const PORTAL_LABELS: Record<string, string> = {
  "/super-admin/admissions-discovery": "Quản lý giao diện tuyển sinh",
  "/super-admin/career-discovery": "Quản lý định hướng nghề nghiệp",
  "/super-admin/explore-tools": "Quản lý công cụ khám phá",
  "/ung-vien": "Bảng điều khiển sinh viên",
  "/ung-vien/don-ung-tuyen": "Đơn ứng tuyển",
  "/ung-vien/thuc-tap": "Thực tập của sinh viên",
  "/student": "Bảng điều khiển sinh viên",
  "/student/profile": "Hồ sơ sinh viên",
  "/student/cv": "CV và hồ sơ năng lực",
  "/student/internships": "Thực tập của tôi",
  "/student/internship-listing": "Đơn xin thực tập",
  "/student/internship-requests": "Đề nghị và lời mời thực tập",
  "/student/company-tour": "Tham quan doanh nghiệp",
  "/student/career-fair": "Ngày hội nghề nghiệp",
  "/student/jobs": "Việc làm",
  "/student/ai-coach": "Trợ lý nghề nghiệp",
  "/student/learning": "Học tập",
  "/student/notifications": "Thông báo sinh viên",
  "/student/settings": "Cài đặt sinh viên",
  "/candidate": "Bảng điều khiển ứng viên",
  "/candidate/profile": "Hồ sơ ứng viên",
  "/candidate/cv": "CV và hồ sơ năng lực",
  "/candidate/profile-views": "Lượt xem hồ sơ",
  "/candidate/saved-jobs": "Việc làm đã lưu",
  "/candidate/applied-jobs": "Việc làm đã ứng tuyển",
  "/candidate/interviews": "Lịch phỏng vấn",
  "/candidate/offers": "Lời mời làm việc",
  "/candidate/notifications": "Thông báo ứng viên",
  "/candidate/settings": "Cài đặt ứng viên",
  "/employer": "Bảng điều khiển doanh nghiệp",
  "/employer/jobs/create": "Đăng tin tuyển dụng",
  "/employer/jobs": "Tin tuyển dụng",
  "/employer/events": "Sự kiện",
  "/school-admin/events": "Sự kiện của trường",
  "/employer/applications": "Hồ sơ ứng tuyển",
  "/employer/candidates": "Ứng viên",
  "/employer/internships": "Quản lý thực tập",
  "/employer/internship-students": "Tìm sinh viên thực tập",
  "/employer/analytics": "Thống kê tuyển dụng",
  "/school-admin/analytics": "Thống kê của trường",
  "/employer/campus-tours": "Tham quan doanh nghiệp",
  "/employer/team": "Thành viên doanh nghiệp",
  "/employer/settings": "Cài đặt doanh nghiệp",
  "/employer/billing": "Gói dịch vụ",
  "/employer/social-connections": "Kết nối mạng xã hội",
  "/school-admin": "Bảng điều khiển trường học",
  "/school-admin/students": "Sinh viên",
  "/school-admin/internships": "Thực tập",
  "/school-admin/companies": "Doanh nghiệp",
  "/school-admin/reports": "Báo cáo trường học",
  "/school-admin/admissions": "Tuyển sinh",
  "/school-admin/education/units": "Khoa / Viện",
  "/school-admin/education/programs": "Ngành / Chương trình",
  "/school-admin/education/cohorts": "Khóa tuyển sinh",
  "/school-admin/education/classes": "Lớp",
  "/school-admin/education/students": "Sinh viên",
  "/school-admin/education/workflow": "Quản lý đào tạo",
  "/school-admin/education/governance": "Quản lý đào tạo",
  "/school-admin/admission-scores": "Điểm sàn / điểm chuẩn",
  "/school-admin/jobs": "Việc làm",
  "/school-admin/incoming-tours": "Lịch tham quan đến trường",
  "/school-admin/settings": "Cài đặt trường học",
  "/school-admin/social-connections": "Kết nối mạng xã hội",
  "/school-admin/data-connections": "Kết nối dữ liệu",
  "/super-admin": "Bảng điều khiển quản trị",
  "/super-admin/analytics": "Thống kê hệ thống",
  "/super-admin/users": "Quản lý người dùng",
  "/super-admin/schools": "Quản lý trường học",
  "/super-admin/companies": "Quản lý doanh nghiệp",
  "/super-admin/campus-engagement": "Hoạt động kết nối trường học",
  "/super-admin/internship-exchange": "Sàn thực tập",
  "/super-admin/provinces": "Quản lý tỉnh thành",
  "/super-admin/recruitment-categories": "Danh mục tuyển dụng",
  "/super-admin/content-settings": "Cài đặt nội dung",
  "/super-admin/media": "Thư viện media",
  "/super-admin/job-crawler": "Thu thập tin tuyển dụng",
  "/super-admin/content": "Quản lý tin đăng",
  "/super-admin/events": "Quản lý sự kiện",
  "/super-admin/activity": "Hoạt động theo đơn vị",
  "/super-admin/website-content": "Nội dung website",
  "/super-admin/payments": "Đơn hàng",
  "/super-admin/permissions": "Quyền truy cập",
  "/super-admin/logs": "Nhật ký hệ thống",
  "/super-admin/system": "Cài đặt hệ thống",
  "/super-admin/social-marketing": "Tiếp thị mạng xã hội",
};

function setMeta(selector: string, attributes: Record<string, string>) {
  let element = document.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement("meta");
    document.head.appendChild(element);
  }

  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
}

function detailMetadata(pathname: string): Omit<PageMetadata, "indexable"> | undefined {
  const detailRoutes = [
    {
      pattern: /^\/viec-lam\/([^/]+)$/,
      title: "Chi tiết việc làm",
      description:
        "Xem thông tin chi tiết tin tuyển dụng trên CareerConnect, bao gồm nội dung cơ hội và thông tin ứng tuyển do đơn vị đăng tải.",
    },
    {
      pattern: /^\/thuc-tap\/([^/]+)$/,
      title: "Chi tiết cơ hội thực tập",
      description:
        "Xem thông tin chi tiết cơ hội thực tập trên CareerConnect, bao gồm nội dung chương trình và thông tin ứng tuyển do đơn vị đăng tải.",
    },
    {
      pattern: /^\/doanh-nghiep\/([^/]+)$/,
      title: "Hồ sơ doanh nghiệp",
      description:
        "Xem hồ sơ doanh nghiệp trên CareerConnect để tìm hiểu thông tin tổ chức và các nội dung tuyển dụng được đăng tải.",
    },
    {
      pattern: /^\/truong-hoc\/([^/]+)$/,
      title: "Hồ sơ trường học",
      description:
        "Xem thông tin trường học trên CareerConnect và tìm hiểu nội dung về trường được đăng tải cho người học.",
    },
    {
      pattern: /^\/su-kien\/([^/]+)$/,
      title: "Sự kiện",
      description: "Thời gian, địa điểm, nội dung và đăng ký tham dự sự kiện do doanh nghiệp hoặc nhà trường tổ chức trên CareerConnect.",
    },
    {
      pattern: /^\/career-fair\/([^/]+)$/,
      title: "Chi tiết ngày hội nghề nghiệp",
      description:
        "Xem thông tin chi tiết ngày hội nghề nghiệp trên CareerConnect, bao gồm nội dung sự kiện được đăng tải.",
    },
    {
      pattern: /^\/tuyen-sinh\/([^/]+)$/,
      title: "Chi tiết tuyển sinh",
      description:
        "Xem thông tin chi tiết tuyển sinh trên CareerConnect. Tham khảo nội dung được đăng tải và kiểm tra thông tin với đơn vị phụ trách.",
    },
  ];

  for (const route of detailRoutes) {
    const match = pathname.match(route.pattern);
    if (match) {
      let identifier = match[1];
      try {
        identifier = decodeURIComponent(identifier);
      } catch {
        // Keep the original route segment if it is not valid URI encoding.
      }
      return { title: `${route.title} ${identifier}`, description: route.description };
    }
  }

  return undefined;
}

function resolveMetadata(pathname: string): PageMetadata {
  if (pathname === "/portal-preview") {
    return {
      title: "Xem giao diện các portal",
      description: "Lối vào xem giao diện các portal CareerConnect trong chế độ thiết kế.",
      indexable: false,
    };
  }
  const publicPage = PUBLIC_PAGES[pathname];
  if (publicPage) return { ...publicPage, indexable: pathname !== "/search" && pathname !== "/saved" };

  const detailPage = detailMetadata(pathname);
  if (detailPage) return { ...detailPage, indexable: true };

  if (pathname === "/sign-in" || pathname.startsWith("/sign-in/")) {
    return {
      title: "Đăng nhập",
      description: "Đăng nhập vào CareerConnect để tiếp tục sử dụng tài khoản của bạn.",
      indexable: false,
    };
  }
  if (pathname === "/sign-up" || pathname.startsWith("/sign-up/")) {
    return {
      title: "Tạo tài khoản",
      description: "Tạo tài khoản CareerConnect để bắt đầu sử dụng các tính năng dành cho bạn.",
      indexable: false,
    };
  }

  const isPrivate =
    /^\/(?:student|candidate|employer|school-admin|super-admin|ung-vien|sinh-vien)(?:\/|$)/.test(
      pathname,
    ) ||
    pathname === "/login" ||
    pathname.startsWith("/auth/") ||
    pathname === "/dang-tin";

  if (isPrivate) {
    const label = PORTAL_LABELS[pathname] ?? "Khu vực tài khoản";
    return {
      title: label,
      description: `${label} trong khu vực tài khoản CareerConnect.`,
      indexable: false,
    };
  }

  return {
    title: "Không tìm thấy trang",
    description: "Trang bạn tìm kiếm không có trên CareerConnect.",
    indexable: false,
  };
}

export default function RouteMetadata() {
  const [location] = useLocation();
  const { data: website } = useWebsite();
  const slug = /^\/trang\/([^/?#]+)$/.exec(location.split(/[?#]/, 1)[0])?.[1];
  const page = website?.document.pages.find(page => page.slug === slug && page.status === "published");

  useEffect(() => {
    const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
    const rawPath = location.split(/[?#]/, 1)[0] || "/";
    const pathname =
      basePath && (rawPath === basePath || rawPath.startsWith(`${basePath}/`))
        ? rawPath.slice(basePath.length) || "/"
        : rawPath;
    const metadata = page
      ? { title: page.title, description: page.summary || page.body.slice(0, 160), indexable: true }
      : resolveMetadata(pathname);
    const title = `${metadata.title} | ${SITE_NAME}`;
    const robots = metadata.indexable ? "index, follow" : "noindex, nofollow";

    document.title = title;
    setMeta('meta[name="description"]', { name: "description", content: metadata.description });
    setMeta('meta[name="robots"]', { name: "robots", content: robots });
    setMeta('meta[property="og:title"]', { property: "og:title", content: title });
    setMeta('meta[property="og:description"]', {
      property: "og:description",
      content: metadata.description,
    });
    setMeta('meta[property="og:type"]', { property: "og:type", content: "website" });
    setMeta('meta[name="twitter:card"]', {
      name: "twitter:card",
      content: "summary",
    });
    setMeta('meta[name="twitter:title"]', { name: "twitter:title", content: title });
    setMeta('meta[name="twitter:description"]', {
      name: "twitter:description",
      content: metadata.description,
    });
  }, [location, page?.title, page?.summary, page?.body]);

  return null;
}
