import { useState } from "react";
import { useCreateJob, useCreateInternship, useListCompanies, getListCompaniesQueryKey } from "@workspace/api-client-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Briefcase, GraduationCap, CheckCircle, MapPin, DollarSign, Building2, Clock } from "lucide-react";
import { ProvincePicker } from "@/components/ui/province-selector";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useJobIndustries } from "@/hooks/use-job-industries";

type PostType = "job" | "internship";

const JOB_TYPES = ["full-time", "part-time", "remote", "contract"];
const JOB_TYPE_LABELS: Record<string, string> = {
  "full-time": "Toàn thời gian",
  "part-time": "Bán thời gian",
  "remote": "Remote / Từ xa",
  "contract": "Hợp đồng ngắn hạn",
};

export default function PostJob() {
  const { data: industryCatalog = [] } = useJobIndustries();
  const industries = industryCatalog.map(item => item.label);
  const [postType, setPostType] = useState<PostType>("job");
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const { data: companies } = useListCompanies({}, { query: { queryKey: getListCompaniesQueryKey({}) } });
  const { mutate: createJob, isPending: jobPending } = useCreateJob();
  const { mutate: createInternship, isPending: internPending } = useCreateInternship();
  const isPending = jobPending || internPending;

  const [form, setForm] = useState({
    title: "", companyId: "1", location: "", province: "Hà Nội", industry: "Công nghệ thông tin",
    jobType: "full-time", salaryMin: "", salaryMax: "", description: "", requirements: "",
    duration: "3 tháng", stipend: "",
  });

  function set(key: keyof typeof form, value: string) {
    setForm(f => ({ ...f, [key]: value }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title || !form.location || !form.description) {
      toast({ title: "Vui lòng điền đầy đủ thông tin bắt buộc", variant: "destructive" });
      return;
    }

    if (postType === "job") {
      createJob(
        {
          data: {
            title: form.title, companyId: Number(form.companyId), location: form.location,
            province: form.province, industry: form.industry, jobType: form.jobType,
            salaryMin: form.salaryMin ? Number(form.salaryMin) : undefined,
            salaryMax: form.salaryMax ? Number(form.salaryMax) : undefined,
            description: form.description, requirements: form.requirements, status: "active",
          }
        },
        { onSuccess: () => { setSubmitted(true); toast({ title: "Đăng tin thành công! 🎉", description: "Tin tuyển dụng của bạn đã được đăng." }); } }
      );
    } else {
      createInternship(
        {
          data: {
            title: form.title, companyId: Number(form.companyId), location: form.location,
            province: form.province, industry: form.industry, duration: form.duration,
            stipend: form.stipend ? Number(form.stipend) : undefined,
            description: form.description, requirements: form.requirements, status: "active",
          }
        },
        { onSuccess: () => { setSubmitted(true); toast({ title: "Đăng tin thực tập thành công! 🎉", description: "Vị trí thực tập của bạn đã được đăng." }); } }
      );
    }
  }

  if (submitted) {
    return (
      <DashboardLayout>
        <div className="max-w-lg mx-auto text-center py-20">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold font-display mb-3">
            {postType === "job" ? "Đăng tin tuyển dụng thành công!" : "Đăng tin thực tập thành công!"}
          </h2>
          <p className="text-slate-500 mb-8">
            Tin của bạn đã được đăng lên nền tảng. Ứng viên có thể tìm thấy và ứng tuyển ngay bây giờ.
          </p>
          <div className="flex gap-3 justify-center">
            <Button onClick={() => { setSubmitted(false); setForm({ title: "", companyId: "1", location: "", province: "Hà Nội", industry: "Công nghệ thông tin", jobType: "full-time", salaryMin: "", salaryMax: "", description: "", requirements: "", duration: "3 tháng", stipend: "" }); }}>
              Đăng tin khác
            </Button>
            <Button variant="outline" onClick={() => navigate("/dashboard")}>Về Dashboard</Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h2 className="text-2xl font-bold font-display">Đăng tin tuyển dụng</h2>
          <p className="text-slate-500 text-sm mt-0.5">Tạo tin tuyển dụng hoặc thực tập để thu hút ứng viên phù hợp.</p>
        </div>

        {/* Type toggle */}
        <div className="bg-white rounded-2xl border shadow-sm p-5">
          <Label className="text-sm font-semibold text-slate-700 mb-3 block">Loại tin đăng</Label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPostType("job")}
              className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left ${postType === "job" ? "border-primary bg-primary/5" : "border-slate-200 hover:border-slate-300"}`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${postType === "job" ? "bg-primary text-white" : "bg-slate-100 text-slate-500"}`}>
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <p className={`font-semibold text-sm ${postType === "job" ? "text-primary" : "text-slate-700"}`}>Việc làm</p>
                <p className="text-xs text-slate-500">Tuyển dụng toàn thời gian</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setPostType("internship")}
              className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left ${postType === "internship" ? "border-blue-500 bg-blue-50" : "border-slate-200 hover:border-slate-300"}`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${postType === "internship" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500"}`}>
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <p className={`font-semibold text-sm ${postType === "internship" ? "text-blue-700" : "text-slate-700"}`}>Thực tập</p>
                <p className="text-xs text-slate-500">Chương trình thực tập</p>
              </div>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Basic info */}
          <div className="bg-white rounded-2xl border shadow-sm p-5 space-y-5">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-primary" /> Thông tin cơ bản
            </h3>

            <div>
              <Label htmlFor="title" className="text-sm font-medium text-slate-700 mb-1.5 block">
                Tiêu đề tin đăng <span className="text-red-500">*</span>
              </Label>
              <Input
                id="title"
                value={form.title}
                onChange={e => set("title", e.target.value)}
                placeholder={postType === "job" ? "VD: Senior Frontend Developer" : "VD: Thực tập Kỹ sư phần mềm"}
                className="rounded-xl"
                required
              />
            </div>

            <div>
              <Label className="text-sm font-medium text-slate-700 mb-1.5 block">
                Công ty <span className="text-red-500">*</span>
              </Label>
              <select
                value={form.companyId}
                onChange={e => set("companyId", e.target.value)}
                className="w-full border rounded-xl px-3 py-2.5 text-sm text-slate-800 outline-none focus:ring-1 focus:ring-primary/30 bg-white"
              >
                {companies?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-slate-700 mb-1.5 block">Ngành nghề</Label>
                <select
                  value={form.industry}
                  onChange={e => set("industry", e.target.value)}
                  className="w-full border rounded-xl px-3 py-2.5 text-sm text-slate-800 outline-none focus:ring-1 focus:ring-primary/30 bg-white"
                >
                  {industries.map(i => <option key={i} value={i}>{i}</option>)}
                </select>
              </div>
              <div>
                <Label className="text-sm font-medium text-slate-700 mb-1.5 block">Tỉnh / Thành phố</Label>
                <ProvincePicker
                  value={form.province}
                  onChange={v => set("province", v)}
                  placeholder="Chọn tỉnh thành..."
                />
              </div>
            </div>

            <div>
              <Label htmlFor="location" className="text-sm font-medium text-slate-700 mb-1.5 block">
                Địa chỉ cụ thể <span className="text-red-500">*</span>
              </Label>
              <Input
                id="location"
                value={form.location}
                onChange={e => set("location", e.target.value)}
                placeholder="VD: Quận Cầu Giấy, Hà Nội"
                className="rounded-xl"
                required
              />
            </div>
          </div>

          {/* Job-specific or Internship-specific */}
          <div className="bg-white rounded-2xl border shadow-sm p-5 space-y-5">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              {postType === "job" ? <><DollarSign className="w-4 h-4 text-green-600" /> Điều kiện làm việc</> : <><Clock className="w-4 h-4 text-blue-600" /> Thông tin thực tập</>}
            </h3>

            {postType === "job" ? (
              <>
                <div>
                  <Label className="text-sm font-medium text-slate-700 mb-2 block">Hình thức làm việc</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {JOB_TYPES.map(type => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => set("jobType", type)}
                        className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all ${form.jobType === type ? "border-primary bg-primary/10 text-primary" : "border-slate-200 text-slate-600 hover:border-slate-300"}`}
                      >
                        {JOB_TYPE_LABELS[type]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-slate-700 mb-1.5 block">Lương tối thiểu (USD)</Label>
                    <Input type="number" value={form.salaryMin} onChange={e => set("salaryMin", e.target.value)} placeholder="VD: 1000" className="rounded-xl" />
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-slate-700 mb-1.5 block">Lương tối đa (USD)</Label>
                    <Input type="number" value={form.salaryMax} onChange={e => set("salaryMax", e.target.value)} placeholder="VD: 2000" className="rounded-xl" />
                  </div>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-slate-700 mb-1.5 block">Thời gian thực tập</Label>
                  <select value={form.duration} onChange={e => set("duration", e.target.value)} className="w-full border rounded-xl px-3 py-2.5 text-sm text-slate-800 outline-none focus:ring-1 focus:ring-primary/30 bg-white">
                    {["1 tháng", "2 tháng", "3 tháng", "4 tháng", "5 tháng", "6 tháng"].map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <Label className="text-sm font-medium text-slate-700 mb-1.5 block">Trợ cấp hàng tháng (USD)</Label>
                  <Input type="number" value={form.stipend} onChange={e => set("stipend", e.target.value)} placeholder="VD: 200" className="rounded-xl" />
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="bg-white rounded-2xl border shadow-sm p-5 space-y-5">
            <h3 className="font-bold text-slate-800">Mô tả & Yêu cầu</h3>
            <div>
              <Label htmlFor="description" className="text-sm font-medium text-slate-700 mb-1.5 block">
                Mô tả công việc <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={e => set("description", e.target.value)}
                placeholder="Mô tả chi tiết về công việc, nhiệm vụ chính, môi trường làm việc..."
                rows={5}
                className="rounded-xl resize-none"
                required
              />
            </div>
            <div>
              <Label htmlFor="requirements" className="text-sm font-medium text-slate-700 mb-1.5 block">
                Yêu cầu ứng viên
              </Label>
              <Textarea
                id="requirements"
                value={form.requirements}
                onChange={e => set("requirements", e.target.value)}
                placeholder="Yêu cầu về kỹ năng, kinh nghiệm, bằng cấp, chứng chỉ..."
                rows={4}
                className="rounded-xl resize-none"
              />
            </div>
          </div>

          {/* Preview & Submit */}
          <div className="bg-gradient-to-br from-slate-50 to-blue-50 rounded-2xl border border-blue-200 p-5 flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
              <CheckCircle className="w-5 h-5 text-blue-600" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-slate-800 mb-1">Trước khi đăng tin</h4>
              <ul className="text-xs text-slate-600 space-y-1">
                <li>✓ Đảm bảo thông tin lương/trợ cấp chính xác để thu hút ứng viên tốt</li>
                <li>✓ Mô tả rõ ràng yêu cầu kỹ năng và nhiệm vụ công việc</li>
                <li>✓ Tin đăng sẽ hiển thị ngay sau khi gửi</li>
              </ul>
            </div>
          </div>

          <div className="flex gap-3">
            <Button type="submit" disabled={isPending} className="flex-1 rounded-xl py-3 text-base font-semibold">
              {isPending ? "Đang đăng tin..." : `Đăng tin ${postType === "job" ? "tuyển dụng" : "thực tập"}`}
            </Button>
            <Button type="button" variant="outline" className="rounded-xl px-6" onClick={() => navigate("/dashboard")}>
              Hủy
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
