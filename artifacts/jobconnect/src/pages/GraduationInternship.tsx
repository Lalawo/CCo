import { Link } from "wouter";
import {
  ArrowRight, BriefcaseBusiness, Building2, CheckCircle2, ClipboardCheck,
  FileText, GraduationCap, School, ShieldCheck, Users,
} from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const roles = [
  {
    title: "Sinh viên",
    icon: GraduationCap,
    color: "emerald",
    description: "Đăng ký đề án, chọn doanh nghiệp và thực hiện công việc gắn với chuẩn đầu ra của ngành học.",
    tasks: ["Nộp hồ sơ và đề xuất hướng đề tài", "Thực hiện công việc tại doanh nghiệp", "Cập nhật nhật ký, báo cáo và sản phẩm", "Bảo vệ kết quả theo yêu cầu của trường"],
    href: "/student/internships",
    action: "Đăng ký thực tập tốt nghiệp",
  },
  {
    title: "Doanh nghiệp",
    icon: Building2,
    color: "blue",
    description: "Đề xuất bài toán thực tế, tiếp nhận sinh viên và cử người hướng dẫn chuyên môn tại doanh nghiệp.",
    tasks: ["Đăng nhu cầu, đọc đơn và mời sinh viên phù hợp", "Phỏng vấn, tiếp nhận sinh viên phù hợp", "Phân công mentor và xác nhận tiến độ", "Đánh giá thái độ, năng lực và sản phẩm"],
    href: "/employer/internship-students",
    action: "Tìm sinh viên thực tập",
  },
  {
    title: "Trường đại học",
    icon: School,
    color: "violet",
    description: "Phê duyệt đề tài, chỉ định giảng viên hướng dẫn và đảm bảo hoạt động thực tập đáp ứng quy định học thuật.",
    tasks: ["Xét duyệt doanh nghiệp và đề tài", "Phân công giảng viên hướng dẫn", "Theo dõi tiến độ và xử lý cảnh báo", "Nghiệm thu, chấm điểm và công nhận kết quả"],
    href: "/school-admin/internships",
    action: "Quản lý thực tập sinh viên",
  },
];

const colorMap = {
  emerald: { bg: "bg-emerald-50", icon: "bg-emerald-600", border: "border-emerald-200", text: "text-emerald-700" },
  blue: { bg: "bg-blue-50", icon: "bg-blue-600", border: "border-blue-200", text: "text-blue-700" },
  violet: { bg: "bg-violet-50", icon: "bg-violet-600", border: "border-violet-200", text: "text-violet-700" },
};

const steps = [
  { icon: FileText, title: "1. Đề xuất", text: "Doanh nghiệp đăng đề tài; sinh viên hoặc trường đề xuất nhu cầu phù hợp." },
  { icon: ShieldCheck, title: "2. Phê duyệt", text: "Trường kiểm tra nội dung, chuẩn đầu ra, người hướng dẫn và điều kiện thực tập." },
  { icon: Users, title: "3. Ghép cặp", text: "Sinh viên ứng tuyển; doanh nghiệp tuyển chọn; trường xác nhận phân công." },
  { icon: BriefcaseBusiness, title: "4. Thực hiện", text: "Sinh viên làm việc tại doanh nghiệp, cập nhật nhật ký và nhận hướng dẫn hai phía." },
  { icon: ClipboardCheck, title: "5. Đánh giá", text: "Doanh nghiệp nhận xét; giảng viên nghiệm thu; trường công nhận kết quả." },
];

export default function GraduationInternship() {
  return (
    <PublicLayout>
      <section className="bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-950 text-white py-16">
        <div className="container mx-auto px-4 max-w-6xl">
          <Badge className="bg-emerald-400/15 text-emerald-200 border-emerald-300/20 mb-5">Mô hình phối hợp ba bên</Badge>
          <div className="grid lg:grid-cols-[1.25fr_.75fr] gap-10 items-center">
            <div>
              <h1 className="text-4xl md:text-5xl font-extrabold font-display leading-tight">Thực tập làm đề án tốt nghiệp</h1>
              <p className="text-emerald-100/80 text-lg mt-5 max-w-3xl leading-relaxed">
                Sinh viên giải quyết một bài toán thực tế tại doanh nghiệp dưới sự hướng dẫn đồng thời của mentor doanh nghiệp và giảng viên nhà trường.
                Kết quả được theo dõi, đánh giá và công nhận trong chương trình đào tạo.
              </p>
              <div className="flex flex-wrap gap-3 mt-7">
                <Button asChild className="bg-emerald-500 hover:bg-emerald-400 text-white">
                  <Link href="/student/internship-listing">Đăng đơn xin thực tập <ArrowRight className="w-4 h-4 ml-2" /></Link>
                </Button>
                <Button asChild variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white">
                  <Link href="/thuc-tap/sinh-vien">Doanh nghiệp: xem sinh viên</Link>
                </Button>
              </div>
            </div>
            <div className="rounded-3xl bg-white/10 border border-white/15 p-6 backdrop-blur-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-200 mb-5">Cam kết phối hợp</p>
              {["Đề tài gắn với nhu cầu thật của doanh nghiệp", "Có mentor doanh nghiệp và giảng viên hướng dẫn", "Tiến độ, nhật ký và minh chứng được theo dõi", "Đánh giá hai phía, trường công nhận kết quả"].map(item => (
                <div key={item} className="flex gap-3 py-2.5"><CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" /><span className="text-sm text-white/85">{item}</span></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-14 max-w-6xl">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <p className="text-sm font-bold text-emerald-700 uppercase tracking-wider">Vai trò và trách nhiệm</p>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-2">Ba bên cùng chịu trách nhiệm cho một kết quả</h2>
          <p className="text-slate-500 mt-3">Mỗi bên có cổng quản lý riêng nhưng cùng làm việc trên một hồ sơ thực tập và một tiến độ thống nhất.</p>
        </div>
        <div className="grid lg:grid-cols-3 gap-5">
          {roles.map(role => {
            const Icon = role.icon;
            const c = colorMap[role.color as keyof typeof colorMap];
            return (
              <article key={role.title} className={`rounded-3xl border ${c.border} ${c.bg} p-6 flex flex-col`}>
                <div className={`w-12 h-12 rounded-2xl ${c.icon} text-white flex items-center justify-center`}><Icon className="w-6 h-6" /></div>
                <h3 className="text-xl font-extrabold text-slate-900 mt-5">{role.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{role.description}</p>
                <ul className="space-y-2.5 mt-5 flex-1">
                  {role.tasks.map(task => <li key={task} className="flex gap-2 text-sm text-slate-700"><CheckCircle2 className={`w-4 h-4 ${c.text} mt-0.5 shrink-0`} />{task}</li>)}
                </ul>
                <Button asChild variant="outline" className={`mt-6 bg-white ${c.text}`}>
                  <Link href={role.href}>{role.action}<ArrowRight className="w-4 h-4 ml-2" /></Link>
                </Button>
              </article>
            );
          })}
        </div>
      </section>

      <section className="bg-slate-50 border-y">
        <div className="container mx-auto px-4 py-14 max-w-6xl">
          <div className="mb-9">
            <p className="text-sm font-bold text-emerald-700 uppercase tracking-wider">Quy trình liên thông</p>
            <h2 className="text-3xl font-extrabold text-slate-900 mt-2">Từ đề tài đến công nhận tốt nghiệp</h2>
          </div>
          <div className="grid md:grid-cols-5 gap-4">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="relative bg-white rounded-2xl border p-5">
                  <Icon className="w-6 h-6 text-emerald-600 mb-4" />
                  <h3 className="font-bold text-slate-900">{step.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed mt-2">{step.text}</p>
                  {index < steps.length - 1 && <ArrowRight className="hidden md:block absolute -right-3 top-1/2 w-5 h-5 text-slate-300 z-10" />}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}