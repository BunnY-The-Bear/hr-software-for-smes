import { LoaderCircle, Radio, RefreshCw } from "lucide-react";
import { trpc } from "@/lib/trpc";

type BoardState = "not_arrived" | "present" | "late" | "checked_out" | "absent" | "leave";

const stateLabel: Record<BoardState, string> = {
  not_arrived: "မရောက်သေး",
  present: "ရောက်ရှိ",
  late: "နောက်ကျ",
  checked_out: "ပြန်ပြီး",
  absent: "ပျက်ကွက်",
  leave: "ခွင့်ယူ",
};

const statePill: Record<BoardState, string> = {
  not_arrived: "state-leave",
  present: "state-active",
  late: "state-late",
  checked_out: "state-active",
  absent: "state-inactive",
  leave: "state-leave",
};

function formatWorked(minutes: number | null): string {
  if (minutes === null) return "—";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} မိနစ်`;
  return rest === 0 ? `${hours} နာရီ` : `${hours} နာရီ ${rest} မိနစ်`;
}

/** Live employer view of today's check-in/out, auto-refreshing every 30s. */
export default function TodayBoard() {
  const boardQuery = trpc.attendance.todayBoard.useQuery(undefined, {
    refetchInterval: 30_000,
  });
  const employees = boardQuery.data?.employees ?? [];
  const count = (states: BoardState[]) =>
    employees.filter(employee => states.includes(employee.state)).length;

  return (
    <section className="panel today-board">
      <div className="panel-toolbar">
        <div>
          <h2><Radio size={15} /> ဒီနေ့ live အခြေအနေ</h2>
          <span className="subtle-text">
            {boardQuery.data ? `${boardQuery.data.workDate} · ` : ""}
            စက္ကန့် ၃၀ တိုင်း အလိုအလျောက် refresh လုပ်သည်
          </span>
        </div>
        <button
          type="button"
          className="button-secondary"
          disabled={boardQuery.isFetching}
          onClick={() => void boardQuery.refetch()}
        >
          {boardQuery.isFetching ? <LoaderCircle size={15} className="spin" /> : <RefreshCw size={15} />}
          Refresh
        </button>
      </div>

      {boardQuery.isLoading ? (
        <div className="table-message">ဒီနေ့ အခြေအနေ ဖတ်နေသည်…</div>
      ) : boardQuery.isError ? (
        <div className="table-message error-text">
          Live အခြေအနေ မရနိုင်ပါ။{" "}
          <button type="button" className="text-link" onClick={() => void boardQuery.refetch()}>
            ပြန်စမ်းရန်
          </button>
        </div>
      ) : employees.length === 0 ? (
        <div className="table-message">အလုပ်လုပ်နေသော ဝန်ထမ်း မရှိသေးပါ။</div>
      ) : (
        <>
          <div className="today-board-summary">
            <span><i className="dot-present" /> ရောက်ရှိ <b>{count(["present"])}</b></span>
            <span><i className="dot-late" /> နောက်ကျ <b>{count(["late"])}</b></span>
            <span><i className="dot-leave" /> မရောက်သေး <b>{count(["not_arrived"])}</b></span>
            <span><i className="dot-present" /> ပြန်ပြီး <b>{count(["checked_out"])}</b></span>
            <span><i className="dot-absent" /> ပျက်ကွက်/ခွင့် <b>{count(["absent", "leave"])}</b></span>
          </div>
          <div className="table-wrap">
            <table className="hr-table today-board-table">
              <thead>
                <tr>
                  <th>ဝန်ထမ်း</th><th>အခြေအနေ</th><th>ဝင်ချိန်</th><th>ထွက်ချိန်</th>
                  <th>အလုပ်ချိန်</th><th>မှတ်တမ်းရင်းမြစ်</th>
                </tr>
              </thead>
              <tbody>
                {employees.map(employee => (
                  <tr key={employee.employeeId}>
                    <td>
                      <div className="employee-cell">
                        <div className={`employee-avatar avatar-${employee.employeeId % 5}`}>
                          {employee.employeeName.trim().slice(0, 1)}
                        </div>
                        <div className="employee-main">
                          <b>{employee.employeeName}</b>
                          <span>{employee.employeeCode}{employee.department ? ` · ${employee.department}` : ""}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`state-pill ${statePill[employee.state]}`}>
                        <i />{stateLabel[employee.state]}
                      </span>
                    </td>
                    <td>{employee.checkIn ?? <span className="muted-dash">—</span>}</td>
                    <td>{employee.checkOut ?? <span className="muted-dash">—</span>}</td>
                    <td>{formatWorked(employee.workedMinutes)}</td>
                    <td>
                      {employee.source === "android" ? "Android app" : employee.source === "manual" ? "HR မှတ်တမ်း" : <span className="muted-dash">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
