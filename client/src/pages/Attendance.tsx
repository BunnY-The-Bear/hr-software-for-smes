import { useMemo, useState } from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Download, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import TodayBoard from "@/components/hr/TodayBoard";
import AttendanceSettingsPanel from "@/components/hr/AttendanceSettingsPanel";

type AttendanceStatus = "present" | "late" | "absent" | "leave";
const statusLabel: Record<AttendanceStatus, string> = { present: "ရောက်ရှိ", late: "နောက်ကျ", absent: "ပျက်ကွက်", leave: "ခွင့်ယူ" };
function todayIso() { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
function emptyDateInput(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
function AttendanceRow({ employee, record, workDate, onSave, saving }: { employee: { id: number; employeeCode: string; name: string; department: string | null; isActive: number }; record?: { status: AttendanceStatus; checkIn: string | null; checkOut: string | null; note: string | null }; workDate: string; onSave: (input: { employeeId: number; workDate: string; status: AttendanceStatus; checkIn?: string; checkOut?: string }) => void; saving: boolean }) {
  const [status, setStatus] = useState<AttendanceStatus>(record?.status ?? "present");
  const [checkIn, setCheckIn] = useState(record?.checkIn ?? "");
  const [checkOut, setCheckOut] = useState(record?.checkOut ?? "");
  const [changed, setChanged] = useState(false);
  return <tr><td><div className="employee-cell"><div className={`employee-avatar avatar-${employee.id % 5}`}>{employee.name.trim().slice(0, 1)}</div><div className="employee-main"><b>{employee.name}</b><span>{employee.employeeCode} · {employee.department || "ဌာန မသတ်မှတ်ရသေး"}</span></div></div></td><td><select aria-label={`${employee.name} တက်ရောက်မှု`} className={`status-select status-${status}`} value={status} onChange={event => { setStatus(event.target.value as AttendanceStatus); setChanged(true); }}><option value="present">● ရောက်ရှိ</option><option value="late">◷ နောက်ကျ</option><option value="absent">× ပျက်ကွက်</option><option value="leave">○ ခွင့်ယူ</option></select></td><td><div className="time-cell"><Clock3 size={14} /><input aria-label={`${employee.name} ирсэн цаг`} type="time" value={checkIn} onChange={event => { setCheckIn(event.target.value); setChanged(true); }} disabled={status === "absent" || status === "leave"} /></div></td><td><div className="time-cell"><Clock3 size={14} /><input aria-label={`${employee.name} ပြန်ချိန်`} type="time" value={checkOut} onChange={event => { setCheckOut(event.target.value); setChanged(true); }} disabled={status === "absent" || status === "leave"} /></div></td><td>{record ? <span className="saved-indicator"><i /> မှတ်တမ်းရှိ</span> : <span className="unmarked-indicator">မမှတ်ရသေး</span>}</td><td><button className={`save-row ${changed || !record ? "save-row-ready" : ""}`} disabled={saving || (!changed && Boolean(record))} onClick={() => onSave({ employeeId: employee.id, workDate, status, checkIn: checkIn || undefined, checkOut: checkOut || undefined })}>{saving ? "…" : changed || !record ? <><Check size={14} /> သိမ်း</> : "ပြီးပြီ"}</button></td></tr>;
}

export default function Attendance() {
  const utils = trpc.useUtils();
  const [workDate, setWorkDate] = useState(todayIso());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | AttendanceStatus>("all");
  const activeEmployeesQuery = trpc.employees.list.useQuery({ search, activeOnly: false });
  const recordsQuery = trpc.attendance.list.useQuery({ workDate, search, ...(statusFilter === "all" ? {} : { status: statusFilter }) });
  const mark = trpc.attendance.mark.useMutation({ onSuccess: async () => { toast.success("တက်ရောက်မှု မှတ်တမ်းသိမ်းပြီးပါပြီ"); await utils.attendance.list.invalidate(); await utils.attendance.todayBoard.invalidate(); } });
  const allEmployees = activeEmployeesQuery.data ?? [];
  const records = recordsQuery.data ?? [];
  const recordMap = useMemo(() => new Map(records.map(record => [record.employeeId, record])), [records]);
  const employees = useMemo(() => allEmployees.filter(employee => {
    const record = recordMap.get(employee.id);
    return employee.isActive === 1 || Boolean(record);
  }).filter(employee => statusFilter === "all" || recordMap.get(employee.id)?.status === statusFilter), [allEmployees, recordMap, statusFilter]);
  const summary = useMemo(() => ({
    present: records.filter(record => record.status === "present").length,
    late: records.filter(record => record.status === "late").length,
    absent: records.filter(record => record.status === "absent").length,
    leave: records.filter(record => record.status === "leave").length,
  }), [records]);
  const changeDay = (amount: number) => { const d = new Date(`${workDate}T12:00:00`); d.setDate(d.getDate() + amount); setWorkDate(emptyDateInput(d)); };
  const dateLabel = new Date(`${workDate}T12:00:00`).toLocaleDateString("my-MM", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const save = (input: { employeeId: number; workDate: string; status: AttendanceStatus; checkIn?: string; checkOut?: string }) => mark.mutate(input);

  return <div className="page-content">
    <div className="page-heading-row"><div><div className="eyebrow"><CalendarDays size={14} /> DAILY REGISTER</div><h1>တက်ရောက်မှု</h1><p>နေ့စဉ်အလုပ်တက်ရောက်မှုကို ကြည့်ရှုပြီး မှတ်တမ်းတင်ပါ။</p></div><button className="button-secondary export-disabled" title="အစီရင်ခံစာ export ကို နောက်ပိုင်းတွင် ထည့်သွင်းနိုင်သည်" disabled><Download size={16} /> အစီရင်ခံစာ</button></div>
    <div className="attendance-datebar"><div className="date-controls"><button className="icon-button date-arrow" onClick={() => changeDay(-1)} aria-label="ယခင်ရက်"><ChevronLeft size={18} /></button><label className="date-picker"><CalendarDays size={17} /><input type="date" value={workDate} onChange={event => setWorkDate(event.target.value)} aria-label="ရက်စွဲရွေးရန်" /></label><button className="icon-button date-arrow" onClick={() => changeDay(1)} aria-label="နောက်ရက်"><ChevronRight size={18} /></button><button className="today-button" onClick={() => setWorkDate(todayIso())}>ယနေ့</button></div><div className="long-date">{dateLabel}</div></div>
    <div className="stat-cards attendance-stats"><div className="stat-card"><span className="stat-label">ရောက်ရှိ</span><strong>{summary.present}</strong><span className="stat-foot"><i className="dot-present" /> တက်ရောက်သူ</span></div><div className="stat-card"><span className="stat-label">နောက်ကျ</span><strong>{summary.late}</strong><span className="stat-foot"><i className="dot-late" /> နောက်ကျသူ</span></div><div className="stat-card"><span className="stat-label">ပျက်ကွက်</span><strong>{summary.absent}</strong><span className="stat-foot"><i className="dot-absent" /> ပျက်ကွက်သူ</span></div><div className="stat-card"><span className="stat-label">ခွင့်ယူ</span><strong>{summary.leave}</strong><span className="stat-foot"><i className="dot-leave" /> ခွင့်ယူသူ</span></div></div>
    <TodayBoard /><AttendanceSettingsPanel /><section className="panel attendance-panel"><div className="panel-toolbar"><div><h2>နေ့စဉ်စာရင်း</h2><span className="subtle-text">{employees.length} ဦး · {workDate}</span></div><div className="toolbar-controls"><label className="search-box"><Search size={16} /><input aria-label="အမည် သို့မဟုတ် ကုဒ် ရှာရန်" placeholder="အမည်၊ ကုဒ် ရှာရန်" value={search} onChange={event => setSearch(event.target.value)} /></label><select className="filter-select" value={statusFilter} onChange={event => setStatusFilter(event.target.value as typeof statusFilter)} aria-label="တက်ရောက်မှုအခြေအနေ စစ်ထုတ်ရန်"><option value="all">အခြေအနေအားလုံး</option>{Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div></div>
      {activeEmployeesQuery.isLoading || recordsQuery.isLoading ? <div className="table-message">တက်ရောက်မှုကို ဖတ်နေသည်…</div> : activeEmployeesQuery.isError || recordsQuery.isError ? <div className="table-message error-text">မှတ်တမ်းများ မရနိုင်ပါ။ ပြန်လည်စမ်းကြည့်ပါ။</div> : employees.length === 0 ? <div className="empty-state"><div className="empty-icon"><Users size={25} /></div><h3>{allEmployees.length === 0 ? "ဝန်ထမ်းစာရင်း မရှိသေးပါ" : "ဤ filter နှင့် ကိုက်ညီသော မှတ်တမ်း မရှိပါ"}</h3><p>{allEmployees.length === 0 ? "တက်ရောက်မှုမှတ်ရန် ဝန်ထမ်းစာရင်းထဲသို့ ဦးစွာထည့်ပါ။" : "ရက်စွဲ၊ အမည် သို့မဟုတ် အခြေအနေကို ပြောင်းကြည့်ပါ။"}</p></div> : <><div className="table-wrap"><table className="hr-table attendance-table"><thead><tr><th>ဝန်ထမ်း</th><th>အခြေအနေ</th><th>ဝင်ချိန်</th><th>ထွက်ချိန်</th><th>မှတ်တမ်း</th><th>လုပ်ဆောင်ချက်</th></tr></thead><tbody>{employees.map(employee => <AttendanceRow key={`${employee.id}-${workDate}`} employee={employee} record={recordMap.get(employee.id)} workDate={workDate} onSave={save} saving={mark.isPending} />)}</tbody></table></div><div className="table-footer"><span>ပြသထားသော ဝန်ထမ်း {employees.length} ဦး</span><div className="attendance-note"><span className="saved-indicator"><i /> သိမ်းဆည်းပြီး</span></div></div></>}
    </section>
  </div>;
}
