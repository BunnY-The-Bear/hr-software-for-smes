import { useEffect, useState } from "react";
import { Check, LoaderCircle, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

/** Owner/admin settings for late calculation: work start time + grace minutes. */
export default function AttendanceSettingsPanel() {
  const utils = trpc.useUtils();
  const meQuery = trpc.auth.me.useQuery(undefined, { retry: false, refetchOnWindowFocus: false });
  const isAdmin = meQuery.data?.role === "admin";
  const settingsQuery = trpc.settings.get.useQuery(undefined, { enabled: isAdmin, retry: false });
  const [workStartTime, setWorkStartTime] = useState("09:00");
  const [lateGraceMinutes, setLateGraceMinutes] = useState(15);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (settingsQuery.data && !dirty) {
      setWorkStartTime(settingsQuery.data.workStartTime);
      setLateGraceMinutes(settingsQuery.data.lateGraceMinutes);
    }
  }, [settingsQuery.data, dirty]);

  const updateSettings = trpc.settings.update.useMutation({
    onSuccess: async () => {
      toast.success("တက်ရောက်မှု setting သိမ်းပြီးပါပြီ");
      setDirty(false);
      await utils.settings.get.invalidate();
    },
    onError: error => toast.error(`မသိမ်းနိုင်ပါ — ${error.message}`),
  });

  if (meQuery.isLoading) return null;

  if (!isAdmin) {
    return (
      <section className="panel settings-panel">
        <div className="settings-head"><Settings2 size={15} /><h2>ရုံးတက်ချိန် setting</h2></div>
        <p className="account-panel-note">
          ရုံးတက်ချိန်နှင့် နောက်ကျ grace မိနစ်ကို ပိုင်ရှင်/admin သာ ပြင်နိုင်ပါသည်။
        </p>
      </section>
    );
  }

  return (
    <section className="panel settings-panel">
      <div className="settings-head"><Settings2 size={15} /><h2>ရုံးတက်ချိန် setting</h2></div>
      {settingsQuery.isLoading ? (
        <p className="account-panel-note">Setting ဖတ်နေသည်…</p>
      ) : settingsQuery.isError ? (
        <p className="account-panel-note error-text">
          Setting မရနိုင်ပါ။{" "}
          <button type="button" className="text-link" onClick={() => void settingsQuery.refetch()}>
            ပြန်စမ်းရန်
          </button>
        </p>
      ) : (
        <form
          className="settings-form"
          onSubmit={event => {
            event.preventDefault();
            updateSettings.mutate({ workStartTime, lateGraceMinutes });
          }}
        >
          <label>
            ရုံးတက်ချိန်
            <input
              className="hr-input"
              type="time"
              required
              value={workStartTime}
              onChange={event => { setWorkStartTime(event.target.value); setDirty(true); }}
            />
          </label>
          <label>
            နောက်ကျ grace (မိနစ်)
            <input
              className="hr-input"
              type="number"
              min={0}
              max={120}
              required
              value={lateGraceMinutes}
              onChange={event => { setLateGraceMinutes(Number(event.target.value)); setDirty(true); }}
            />
          </label>
          <button type="submit" className="button-primary" disabled={updateSettings.isPending || !dirty}>
            {updateSettings.isPending ? <LoaderCircle size={15} className="spin" /> : <Check size={15} />}
            သိမ်းရန်
          </button>
          <p className="account-panel-note settings-note">
            ရုံးတက်ချိန် + grace ကျော်မှ check-in လုပ်လျှင် “နောက်ကျ” ဟု မှတ်ပါမည်။
          </p>
        </form>
      )}
    </section>
  );
}
