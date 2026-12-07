import { useState } from "react";
import { BarChart3, CalendarDays, Download, Users, WalletCards } from "lucide-react";
import { trpc } from "@/lib/trpc";

function currentMonth() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; }
const mmk = (value: number) => `${new Intl.NumberFormat("en-US").format(value)} ကျပ်`;
export default function Reports() {
  const [month, setMonth] = useState(currentMonth());
  const report = trpc.reports.monthly.useQuery({ month });
  const data = report.data;
  const downloadCsv = () => {
    if (!data) return;
    const lines = [["Employee Code", "Name", "Department", "Present", "Late", "Absent", "Leave", "Gross MMK", "Deduction MMK", "Net MMK", "Payroll status"], ...data.employees.map(e => [e.employeeCode, e.name, e.department ?? "", e.present, e.late, e.absent, e.leave, e.grossPay, e.deduction, e.netPay, e.payrollStatus ?? "No payroll"])];
    const csv = "\uFEFF" + lines.map(row => row.map(cell => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `hr-monthly-${month}.csv`; a.click(); URL.revokeObjectURL(url);
  };
  return <div className="page-content">
    <div className="page-heading-row"><div><div className="eyebrow"><BarChart3 size={14} /> MONTHLY REPORTS</div><h1>လစဉ်အစီရင်ခံစာ</h1><p>တက်ရောက်မှုနှင့် လစာအကျဉ်းချုပ်ကို တစ်လချင်းစီ ကြည့်ရှုပါ။</p></div><div className="report-actions"><input className="filter-select month-input" type="month" value={month} onChange={event => setMonth(event.target.value)} aria-label="အစီရင်ခံစာ လရွေးရန်" /><button className="button-secondary" onClick={downloadCsv} disabled={!data}><Download size={15} /> CSV ထုတ်ရန်</button></div></div>
    {report.isLoading ? <section className="panel table-message">လစဉ်အစီရင်ခံစာကို ပြုစုနေသည်…</section> : report.isError ? <section className="panel table-message error-text">အစီရင်ခံစာမရနိုင်ပါ။ {report.error.message}</section> : data && <>
      <div className="report-month-banner"><div><div className="eyebrow"><CalendarDays size={13} /> SELECTED PERIOD</div><h2>{new Date(`${month}-01T12:00:00`).toLocaleDateString("my-MM", { month: "long", year: "numeric" })} အစီရင်ခံစာ</h2></div><div className="report-headcount"><Users size={18} /><span><b>{data.activeHeadcount}</b> လက်ရှိဝန်ထမ်း</span></div></div>
      <div className="report-grid"><section className="panel report-card"><div className="report-card-title"><div className="quick-icon green"><CalendarDays size={18} /></div><div><h3>တက်ရောက်မှု</h3><span>မှတ်တမ်းရက်အရေအတွက်</span></div></div><div className="report-metrics"><div><span>ရောက်ရှိ</span><b>{data.attendance.present}</b></div><div><span>နောက်ကျ</span><b>{data.attendance.late}</b></div><div><span>ပျက်ကွက်</span><b>{data.attendance.absent}</b></div><div><span>ခွင့်ယူ</span><b>{data.attendance.leave}</b></div></div></section><section className="panel report-card"><div className="report-card-title"><div className="quick-icon purple"><WalletCards size={18} /></div><div><h3>Payroll အကျဉ်းချုပ်</h3><span>{data.payroll.records} မှတ်တမ်း · {data.payroll.paid} ပေးချေပြီး · {data.payroll.draft} draft</span></div></div><div className="payroll-report-totals"><div><span>Gross စုစုပေါင်း</span><b>{mmk(data.payroll.grossTotal)}</b></div><div><span>ဖြတ်တောက်မှု</span><b>{mmk(data.payroll.deductionTotal)}</b></div><div className="report-net"><span>Net စုစုပေါင်း</span><b>{mmk(data.payroll.netTotal)}</b></div></div><small>ဖြတ်တောက်မှုများကို လူကိုယ်တိုင်ထည့်သွင်းထားသည်။ ဥပဒေ/အခွန်တွက်ချက်မှုကို အလိုအလျောက် မလုပ်ပါ။</small></section></div>
      <section className="panel report-table-panel"><div className="panel-toolbar"><div><h2>ဝန်ထမ်းတစ်ဦးချင်း အကျဉ်းချုပ်</h2><span className="subtle-text">{data.employees.length} ဦး · {month}</span></div></div><div className="table-wrap"><table className="hr-table report-table"><thead><tr><th>ဝန်ထမ်း</th><th>ရောက်ရှိ</th><th>နောက်ကျ</th><th>ပျက်ကွက်</th><th>ခွင့်ယူ</th><th>Gross</th><th>ဖြတ်တောက်</th><th>Net</th><th>Payroll</th></tr></thead><tbody>{data.employees.map(e => <tr key={e.id}><td><div className="employee-cell"><div className={`employee-avatar avatar-${e.id % 5}`}>{e.name.slice(0, 1)}</div><div className="employee-main"><b>{e.name}</b><span>{e.employeeCode} · {e.department || "—"}</span></div></div></td><td>{e.present}</td><td>{e.late}</td><td>{e.absent}</td><td>{e.leave}</td><td>{e.grossPay ? mmk(e.grossPay) : "—"}</td><td>{e.deduction ? mmk(e.deduction) : "—"}</td><td>{e.netPay ? mmk(e.netPay) : "—"}</td><td>{e.payrollStatus ? <span className={`state-pill ${e.payrollStatus === "paid" ? "state-active" : "state-late"}`}><i />{e.payrollStatus === "paid" ? "paid" : "draft"}</span> : <span className="muted-dash">မရှိ</span>}</td></tr>)}</tbody></table></div>{data.employees.length === 0 && <div className="empty-state"><h3>ဝန်ထမ်းစာရင်း မရှိသေးပါ</h3></div>}</section>
    </>}
  </div>;
}
