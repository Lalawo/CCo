import { useState } from "react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Mail, Send, Plus, Edit, Copy, Eye, ChevronRight, CheckCircle, X } from "lucide-react";

const CATEGORIES = [
  { id: "authentication", label: "Authentication", color: "bg-slate-100 text-slate-700" },
  { id: "candidate",      label: "Candidate",       color: "bg-blue-100 text-blue-700" },
  { id: "employer",       label: "Employer",         color: "bg-indigo-100 text-indigo-700" },
  { id: "school",         label: "School",           color: "bg-violet-100 text-violet-700" },
  { id: "internship",     label: "Internship",       color: "bg-purple-100 text-purple-700" },
  { id: "company-tour",   label: "Company Tour",     color: "bg-amber-100 text-amber-700" },
  { id: "career-fair",    label: "Career Fair",      color: "bg-rose-100 text-rose-700" },
  { id: "payment",        label: "Payment",          color: "bg-emerald-100 text-emerald-700" },
  { id: "crm",            label: "CRM",              color: "bg-teal-100 text-teal-700" },
  { id: "system",         label: "System",           color: "bg-red-100 text-red-700" },
];

const TEMPLATES: Record<string, { id: string; name: string; subject: string; active: boolean; lastEdited: string }[]> = {
  authentication: [
    { id: "a1", name: "Xác thực Email", subject: "[CareerConnect] Xác nhận địa chỉ email của bạn", active: true, lastEdited: "05/06/2026" },
    { id: "a2", name: "Đặt lại mật khẩu", subject: "[CareerConnect] Yêu cầu đặt lại mật khẩu", active: true, lastEdited: "01/06/2026" },
    { id: "a3", name: "Chào mừng đăng ký", subject: "Chào mừng bạn đến với CareerConnect.vn! 🎉", active: true, lastEdited: "28/05/2026" },
    { id: "a4", name: "Mã OTP 2FA", subject: "[CareerConnect] Mã xác thực 2 bước của bạn", active: true, lastEdited: "20/05/2026" },
  ],
  candidate: [
    { id: "c1", name: "Đã nhận hồ sơ", subject: "✅ CareerConnect đã nhận đơn ứng tuyển của bạn", active: true, lastEdited: "04/06/2026" },
    { id: "c2", name: "Mời phỏng vấn", subject: "🎯 Bạn có lịch phỏng vấn mới từ {{company_name}}", active: true, lastEdited: "03/06/2026" },
    { id: "c3", name: "Thư mời nhận việc", subject: "🎉 Chúc mừng! Bạn đã được tuyển dụng tại {{company_name}}", active: true, lastEdited: "02/06/2026" },
    { id: "c4", name: "Hồ sơ bị từ chối", subject: "Cập nhật trạng thái đơn ứng tuyển của bạn", active: true, lastEdited: "30/05/2026" },
    { id: "c5", name: "CV được duyệt", subject: "✅ CV của bạn đã được duyệt bởi CareerConnect", active: false, lastEdited: "25/05/2026" },
  ],
  school: [
    { id: "sc1", name: "Kế hoạch thực tập đã gửi", subject: "📋 Kế hoạch thực tập của {{school_name}} đã được tiếp nhận", active: true, lastEdited: "03/06/2026" },
    { id: "sc2", name: "Doanh nghiệp đã match", subject: "🤝 {{company_name}} đã được match với sinh viên trường bạn", active: true, lastEdited: "02/06/2026" },
    { id: "sc3", name: "Hoàn tất thực tập", subject: "✅ Kết thúc đợt thực tập – Báo cáo tổng kết", active: true, lastEdited: "01/06/2026" },
    { id: "sc4", name: "Mời tham gia Company Tour", subject: "🏭 {{company_name}} mời {{school_name}} tham gia Company Tour", active: true, lastEdited: "29/05/2026" },
  ],
  "company-tour": [
    { id: "ct1", name: "Tour được phê duyệt", subject: "✅ Company Tour '{{tour_name}}' đã được phê duyệt", active: true, lastEdited: "05/06/2026" },
    { id: "ct2", name: "Trường được mời", subject: "📩 {{school_name}} được mời tham gia {{tour_name}}", active: true, lastEdited: "04/06/2026" },
    { id: "ct3", name: "Mở đăng ký", subject: "🔓 Đăng ký {{tour_name}} đã mở – Số lượng có hạn!", active: true, lastEdited: "03/06/2026" },
    { id: "ct4", name: "Nhắc lịch 3 ngày trước", subject: "⏰ Nhắc nhở: {{tour_name}} diễn ra sau 3 ngày", active: true, lastEdited: "02/06/2026" },
    { id: "ct5", name: "Nhắc lịch 1 ngày trước", subject: "⏰ Nhắc nhở: {{tour_name}} diễn ra vào ngày mai!", active: true, lastEdited: "01/06/2026" },
    { id: "ct6", name: "Cảm ơn sau tour", subject: "💙 Cảm ơn bạn đã tham gia {{tour_name}}!", active: true, lastEdited: "30/05/2026" },
  ],
  employer: [
    { id: "e1", name: "Đơn ứng tuyển mới", subject: "📥 Ứng viên mới ứng tuyển vào {{job_title}}", active: true, lastEdited: "04/06/2026" },
    { id: "e2", name: "Tài khoản được duyệt", subject: "✅ Tài khoản doanh nghiệp của bạn đã được kích hoạt", active: true, lastEdited: "02/06/2026" },
    { id: "e3", name: "Gói dịch vụ sắp hết hạn", subject: "⚠️ Gói {{plan_name}} của bạn sẽ hết hạn sau 7 ngày", active: true, lastEdited: "01/06/2026" },
  ],
  internship: [
    { id: "in1", name: "Yêu cầu thực tập mới", subject: "📋 Yêu cầu thực tập mới từ {{school_name}}", active: true, lastEdited: "03/06/2026" },
    { id: "in2", name: "Sinh viên được phân bổ", subject: "👤 {{student_name}} đã được phân bổ vào vị trí thực tập", active: true, lastEdited: "02/06/2026" },
    { id: "in3", name: "Hoàn tất thực tập", subject: "✅ {{student_name}} đã hoàn thành chương trình thực tập", active: false, lastEdited: "30/05/2026" },
  ],
  "career-fair": [
    { id: "cf1", name: "Xác nhận đăng ký", subject: "✅ Đăng ký Career Fair thành công!", active: true, lastEdited: "05/06/2026" },
    { id: "cf2", name: "Nhắc lịch sự kiện", subject: "📅 Career Fair diễn ra vào {{event_date}} – Đừng bỏ lỡ!", active: true, lastEdited: "03/06/2026" },
  ],
  payment: [
    { id: "p1", name: "Xác nhận thanh toán", subject: "✅ Thanh toán thành công – Gói {{plan_name}}", active: true, lastEdited: "04/06/2026" },
    { id: "p2", name: "Hóa đơn điện tử", subject: "📄 Hóa đơn #{{invoice_id}} từ CareerConnect.vn", active: true, lastEdited: "03/06/2026" },
  ],
  crm: [
    { id: "cr1", name: "Nhắc việc CRM", subject: "📋 Bạn có {{count}} nhiệm vụ CRM cần xử lý hôm nay", active: true, lastEdited: "02/06/2026" },
    { id: "cr2", name: "Cập nhật trạng thái lead", subject: "🔄 Lead {{company_name}} đã chuyển sang trạng thái {{status}}", active: false, lastEdited: "28/05/2026" },
  ],
  system: [
    { id: "sy1", name: "Cảnh báo hệ thống", subject: "⚠️ [Admin] Cảnh báo hệ thống CareerConnect", active: true, lastEdited: "05/06/2026" },
    { id: "sy2", name: "Backup thành công", subject: "✅ Backup dữ liệu hàng ngày hoàn tất", active: true, lastEdited: "05/06/2026" },
  ],
};

const VARIABLES = [
  "{{candidate_name}}", "{{student_name}}", "{{school_name}}", "{{company_name}}",
  "{{job_title}}", "{{tour_name}}", "{{event_date}}", "{{login_url}}",
  "{{invoice_id}}", "{{plan_name}}", "{{status}}", "{{count}}",
];

const SAMPLE_BODY = `Xin chào {{candidate_name}},

Chúng tôi xin thông báo rằng đơn ứng tuyển của bạn vào vị trí **{{job_title}}** tại **{{company_name}}** đã được tiếp nhận thành công.

Chúng tôi sẽ xem xét hồ sơ và phản hồi sớm nhất có thể. Bạn có thể theo dõi trạng thái đơn ứng tuyển tại:
{{login_url}}

Trân trọng,
Đội ngũ CareerConnect.vn`;

export default function EmailTemplates() {
  const [activeCategory, setActiveCategory] = useState("authentication");
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>("a1");
  const [editSubject, setEditSubject] = useState("[CareerConnect] Xác nhận địa chỉ email của bạn");
  const [editBody, setEditBody] = useState(SAMPLE_BODY);
  const [testEmail, setTestEmail] = useState("");
  const { toast } = useToast();

  const currentTemplates = TEMPLATES[activeCategory] ?? [];
  const currentCat = CATEGORIES.find(c => c.id === activeCategory)!;
  const selectedTpl = currentTemplates.find(t => t.id === selectedTemplate);

  return (
    <SuperAdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Mẫu Email Thông báo</h1>
            <p className="text-slate-500 text-sm mt-0.5">Quản lý toàn bộ template email hệ thống với dynamic variables</p>
          </div>
          <Button size="sm" className="bg-slate-800 hover:bg-slate-700 gap-1.5 rounded-xl"><Plus className="w-4 h-4" />Tạo template mới</Button>
        </div>

        <div className="flex flex-col gap-4 xl:h-[calc(100vh-180px)] xl:flex-row">
          {/* Column 1: Categories */}
          <div className="w-full shrink-0 xl:w-44">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden h-full">
              <div className="px-3 py-2.5 border-b border-slate-50"><p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Danh mục</p></div>
              <div className="grid grid-cols-2 overflow-y-auto sm:grid-cols-3 xl:block">
                {CATEGORIES.map(cat => {
                  const tpls = TEMPLATES[cat.id] ?? [];
                  const active = activeCategory === cat.id;
                  return (
                    <button key={cat.id} onClick={() => { setActiveCategory(cat.id); setSelectedTemplate(tpls[0]?.id ?? null); }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 text-sm transition-all ${active ? "bg-slate-800 text-white" : "hover:bg-slate-50 text-slate-700"}`}>
                      <span className="font-medium truncate">{cat.label}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold shrink-0 ml-1 ${active ? "bg-white/20 text-white" : cat.color}`}>{tpls.length}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Column 2: Templates list */}
          <div className="w-full shrink-0 xl:w-64">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden h-full flex flex-col">
              <div className="px-3 py-2.5 border-b border-slate-50 flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{currentCat.label}</p>
                <Badge className={currentCat.color}>{currentTemplates.length}</Badge>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-slate-50">
                {currentTemplates.map(tpl => (
                  <button key={tpl.id} onClick={() => setSelectedTemplate(tpl.id)}
                    className={`w-full text-left px-3 py-3 transition-all ${selectedTemplate === tpl.id ? "bg-blue-50 border-r-2 border-blue-500" : "hover:bg-slate-50"}`}>
                    <div className="flex items-start justify-between gap-1">
                      <span className="text-sm font-semibold text-slate-800 leading-tight">{tpl.name}</span>
                      <span className={`w-2 h-2 rounded-full mt-1 shrink-0 ${tpl.active ? "bg-emerald-400" : "bg-slate-200"}`} />
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{tpl.subject}</p>
                    <p className="text-xs text-slate-300 mt-1">{tpl.lastEdited}</p>
                  </button>
                ))}
              </div>
              <div className="p-3 border-t border-slate-50">
                <Button size="sm" variant="outline" className="w-full gap-1.5 rounded-xl text-xs"><Plus className="w-3.5 h-3.5" />Thêm template</Button>
              </div>
            </div>
          </div>

          {/* Column 3: Editor */}
          <div className="flex-1 min-w-0 flex flex-col gap-4 xl:overflow-y-auto">
            {selectedTpl ? (
              <>
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-blue-600" />
                      <h3 className="font-bold text-slate-800">{selectedTpl.name}</h3>
                      <span className={`w-2 h-2 rounded-full ${selectedTpl.active ? "bg-emerald-400" : "bg-slate-200"}`} />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="gap-1.5 rounded-xl text-xs"><Copy className="w-3.5 h-3.5" />Duplicate</Button>
                      <Button size="sm" variant="outline" className="gap-1.5 rounded-xl text-xs"><Eye className="w-3.5 h-3.5" />Preview</Button>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-medium text-slate-500 mb-1 block">Subject</label>
                      <Input value={editSubject} onChange={e => setEditSubject(e.target.value)} className="rounded-xl" />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-500 mb-1 block">Nội dung Email</label>
                      <textarea value={editBody} onChange={e => setEditBody(e.target.value)} rows={12}
                        className="w-full border border-input rounded-xl px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono" />
                    </div>
                  </div>
                </div>

                {/* Dynamic Variables */}
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                  <h4 className="text-sm font-bold text-slate-700 mb-2">Dynamic Variables</h4>
                  <div className="flex flex-wrap gap-2">
                    {VARIABLES.map(v => (
                      <button key={v} onClick={() => setEditBody(b => b + " " + v)}
                        className="font-mono text-xs px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors">
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-[180px] flex-1">
                      <label className="text-xs font-medium text-slate-500 mb-1 block">Gửi email test đến</label>
                      <Input value={testEmail} onChange={e => setTestEmail(e.target.value)} placeholder="email@example.com" className="rounded-xl" type="email" />
                    </div>
                    <Button className="mt-5 gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500" onClick={() => { if (!testEmail) return; toast({ title: "📧 Email test đã gửi", description: `Kiểm tra hộp thư: ${testEmail}` }); }}>
                      <Send className="w-4 h-4" />Gửi test
                    </Button>
                    <Button className="mt-5 gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500" onClick={() => toast({ title: "✅ Đã lưu template", description: `Template "${selectedTpl.name}" đã được cập nhật.` })}>
                      <CheckCircle className="w-4 h-4" />Lưu
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-center justify-center text-slate-400">
                <div className="text-center"><Mail className="w-10 h-10 mx-auto mb-2 opacity-30" /><p>Chọn một template để chỉnh sửa</p></div>
              </div>
            )}
          </div>
        </div>
      </div>
    </SuperAdminLayout>
  );
}
