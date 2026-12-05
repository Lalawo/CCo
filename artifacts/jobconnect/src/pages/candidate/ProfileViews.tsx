import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, TrendingUp, Building2, Calendar, ChevronRight, ArrowUp, Users, Briefcase } from "lucide-react";

const STATS = [
  { label:"Tổng lượt xem",      value:234, change:"+18%", up:true, icon:Eye,        color:"from-blue-500 to-cyan-600" },
  { label:"Tháng này",           value:47,  change:"+12%", up:true, icon:TrendingUp, color:"from-violet-500 to-purple-600" },
  { label:"DN xem nhiều nhất",   value:"FPT Software",    icon:Building2, color:"from-emerald-500 to-teal-600", noChange:true },
  { label:"Lượt xem hôm nay",    value:3,   change:"+2",   up:true, icon:Calendar,   color:"from-amber-500 to-orange-500" },
];

const VIEWS = [
  { date:"15/06/2026", time:"14:32", company:"FPT Software",      person:"Nguyễn Quang Huy · Technical Recruiter",  position:"React Developer",       viewed:"CV + Hồ sơ" },
  { date:"15/06/2026", time:"10:15", company:"Grab Vietnam",       person:"Trần Thị Mai · HR Manager",               position:"Frontend Engineer",      viewed:"Hồ sơ" },
  { date:"14/06/2026", time:"16:48", company:"Shopee Vietnam",     person:"Lê Văn Nam · Engineering Lead",           position:"Software Engineer",      viewed:"CV + Hồ sơ" },
  { date:"14/06/2026", time:"09:30", company:"VNG Corporation",    person:"Phạm Thị Lan · Tech Recruiter",           position:"Product Engineer",       viewed:"Hồ sơ" },
  { date:"13/06/2026", time:"15:20", company:"KMS Technology",     person:"Đặng Minh Tuấn · HR",                     position:"React Developer",        viewed:"CV + Hồ sơ" },
  { date:"13/06/2026", time:"11:05", company:"TMA Solutions",      person:"Trương Văn Phúc · Director",              position:"Senior Frontend",        viewed:"CV + Hồ sơ" },
  { date:"12/06/2026", time:"14:00", company:"Bosch Vietnam",      person:"Nguyễn Thị Thu · Recruiter",              position:"Embedded Engineer",      viewed:"Hồ sơ" },
  { date:"11/06/2026", time:"09:45", company:"VNPAY",              person:"Lê Đình Công · HR",                       position:"Backend Developer",      viewed:"CV" },
];

const CHART_DATA = [
  { week:"T2/06", views:12 }, { week:"T3/06", views:8 }, { week:"T4/06", views:15 },
  { week:"T5/06", views:6  }, { week:"T6/06", views:18 }, { week:"T7/06", views:9 },
  { week:"CN/06", views:4  }, { week:"T2/15", views:21 }, { week:"T3/15", views:14 },
  { week:"Hôm nay", views:3 },
];
const maxViews = Math.max(...CHART_DATA.map(d => d.views));

const TOP_COMPANIES = [
  { company:"FPT Software",    views:18, logo:"FPT" },
  { company:"Grab Vietnam",    views:12, logo:"GRB" },
  { company:"Shopee Vietnam",  views:9,  logo:"SHP" },
  { company:"VNG Corporation", views:7,  logo:"VNG" },
  { company:"KMS Technology",  views:6,  logo:"KMS" },
];

export default function CandidateProfileViews() {
  const [period, setPeriod] = useState("30d");

  return (
    <CandidateLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 via-violet-600 to-purple-600 rounded-2xl p-6 text-white">
          <h1 className="text-xl font-extrabold mb-1 flex items-center gap-2"><Eye className="w-6 h-6" />Nhà tuyển dụng xem hồ sơ</h1>
          <p className="text-blue-200 text-sm">Theo dõi ai đang quan tâm đến hồ sơ của bạn</p>
          <div className="flex gap-2 mt-4">
            {[["7d","7 ngày"],["30d","30 ngày"],["90d","3 tháng"]].map(([v,l]) => (
              <button key={v} onClick={() => setPeriod(v)}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${period===v ? "bg-white text-violet-700" : "bg-white/15 text-white hover:bg-white/25"}`}>{l}</button>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {STATS.map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={i} className="bg-white rounded-2xl border border-slate-100 p-4">
                <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center mb-3`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <p className="text-2xl font-extrabold text-slate-800 leading-none mb-1">{s.value}</p>
                <p className="text-xs text-slate-500 font-medium">{s.label}</p>
                {!s.noChange && s.change && (
                  <p className={`text-xs font-bold mt-1 flex items-center gap-0.5 ${s.up ? "text-emerald-600" : "text-red-500"}`}>
                    <ArrowUp className={`w-3 h-3 ${!s.up ? "rotate-180" : ""}`} />{s.change} so với tháng trước
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Chart */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 p-5">
            <h2 className="font-extrabold text-slate-800 mb-4 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-violet-600" />Lượt xem theo ngày</h2>
            <div className="flex items-end gap-1.5 h-36">
              {CHART_DATA.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs text-slate-400">{d.views}</span>
                  <div className="w-full bg-violet-100 rounded-t-lg hover:bg-violet-300 transition-colors cursor-pointer" style={{height:`${(d.views/maxViews)*100}%`, minHeight:"4px"}} />
                  <span className="text-xs text-slate-300 -rotate-45 origin-top-left whitespace-nowrap" style={{fontSize:"9px"}}>{d.week}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top companies */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5">
            <h2 className="font-extrabold text-slate-800 mb-4 flex items-center gap-2"><Building2 className="w-5 h-5 text-blue-600" />DN xem nhiều nhất</h2>
            <div className="space-y-3">
              {TOP_COMPANIES.map((c, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-violet-600 rounded-lg flex items-center justify-center text-white text-xs font-extrabold shrink-0">{c.logo.slice(0,2)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between mb-0.5"><p className="text-xs font-bold text-slate-700 truncate">{c.company}</p><span className="text-xs font-bold text-violet-600 shrink-0 ml-2">{c.views}</span></div>
                    <div className="h-1.5 bg-slate-100 rounded-full"><div className="h-full bg-gradient-to-r from-blue-500 to-violet-500 rounded-full" style={{width:`${(c.views/TOP_COMPANIES[0].views)*100}%`}} /></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Detailed view log */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-extrabold text-slate-800 flex items-center gap-2"><Users className="w-5 h-5 text-blue-600" />Lịch sử xem hồ sơ</h2>
            <span className="text-xs text-slate-400">{VIEWS.length} lượt xem</span>
          </div>
          <div className="space-y-2">
            {VIEWS.map((v, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-violet-100 rounded-xl flex items-center justify-center text-blue-700 font-extrabold text-sm shrink-0">
                  {v.company.split(" ").map(w => w[0]).join("").slice(0,2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-800 truncate">{v.person}</p>
                  <p className="text-xs text-slate-500">{v.company} · Tuyển: {v.position}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-semibold text-slate-600">{v.date}</p>
                  <p className="text-xs text-slate-400">{v.time} · {v.viewed}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </CandidateLayout>
  );
}
