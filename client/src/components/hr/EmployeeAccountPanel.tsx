import { useState } from "react";
import { Check, Copy, KeyRound, LoaderCircle, ShieldCheck, UserRoundX } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

/**
 * Owner/admin management of one employee's Android login account.
 * Shown inside the employee detail modal. Temporary passwords are displayed
 * exactly once (create/reset response) and never stored in the UI afterwards.
 */
export default function EmployeeAccountPanel({
  employee,
}: {
  employee: { id: number; employeeCode: string; name: string; isActive: number };
}) {
  const utils = trpc.useUtils();
  const meQuery = trpc.auth.me.useQuery(undefined, { retry: false, refetchOnWindowFocus: false });
  const isAdmin = meQuery.data?.role === "admin";
  const accountsQuery = trpc.accounts.list.useQuery(undefined, { enabled: isAdmin, retry: false });
  const [username, setUsername] = useState(employee.employeeCode.trim().toLowerCase());
  const [issued, setIssued] = useState<{ username: string; temporaryPassword: string } | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [copied, setCopied] = useState(false);

  const account = accountsQuery.data?.find(row => row.employeeId === employee.id);
  const refresh = async () => {
    await utils.accounts.list.invalidate();
  };
  const onError = (error: { message: string }) =>
    toast.error(`မအောင်မြင်ပါ — ${error.message}`);

  const createAccount = trpc.accounts.create.useMutation({
    onSuccess: async result => {
      setIssued({ username: result.username, temporaryPassword: result.temporaryPassword });
      setCopied(false);
      toast.success("Login account ဖန်တီးပြီးပါပြီ");
      await refresh();
    },
    onError,
  });
  const resetPassword = trpc.accounts.resetPassword.useMutation({
    onSuccess: async result => {
      setIssued({ username: result.username, temporaryPassword: result.temporaryPassword });
      setConfirmingReset(false);
      setCopied(false);
      toast.success("Password အသစ် ထုတ်ပေးပြီးပါပြီ");
      await refresh();
    },
    onError,
  });
  const setAccountActive = trpc.accounts.setActive.useMutation({
    onSuccess: async (_result, variables) => {
      toast.success(variables.active ? "Account ပြန်ဖွင့်ပြီးပါပြီ" : "Account ပိတ်ပြီးပါပြီ");
      await refresh();
    },
    onError,
  });
  const busy = createAccount.isPending || resetPassword.isPending || setAccountActive.isPending;

  const copyIssued = async () => {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(
        `Username: ${issued.username}\nTemporary password: ${issued.temporaryPassword}`,
      );
      setCopied(true);
      toast.success("ကူးယူပြီးပါပြီ");
    } catch {
      toast.error("ကူးယူ၍ မရပါ — စာသားကို ကိုယ်တိုင် ကူးယူပါ");
    }
  };

  if (meQuery.isLoading) {
    return (
      <section className="account-panel">
        <div className="account-panel-head"><KeyRound size={15} /><h3>Android login account</h3></div>
        <p className="account-panel-note">စစ်ဆေးနေသည်…</p>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="account-panel">
        <div className="account-panel-head"><KeyRound size={15} /><h3>Android login account</h3></div>
        <p className="account-panel-note">
          ဝန်ထမ်း login account များကို ပိုင်ရှင်/admin သာ ဖန်တီး၊ reset လုပ်၊ ပိတ်နိုင်ပါသည်။
        </p>
      </section>
    );
  }

  return (
    <section className="account-panel">
      <div className="account-panel-head">
        <KeyRound size={15} />
        <h3>Android login account</h3>
        {account && (
          <span className={`state-pill ${account.accountStatus === "active" ? "state-active" : account.accountStatus === "disabled" ? "state-inactive" : "state-leave"}`}>
            <i />
            {account.accountStatus === "active" ? "အသုံးပြုနိုင်" : account.accountStatus === "disabled" ? "ပိတ်ထားသည်" : "မရှိသေး"}
          </span>
        )}
      </div>

      {accountsQuery.isLoading ? (
        <p className="account-panel-note">Account အခြေအနေ ဖတ်နေသည်…</p>
      ) : accountsQuery.isError ? (
        <p className="account-panel-note error-text">
          Account အခြေအနေ မရနိုင်ပါ။{" "}
          <button type="button" className="text-link" onClick={() => void accountsQuery.refetch()}>
            ပြန်စမ်းရန်
          </button>
        </p>
      ) : !account || account.accountStatus === "none" ? (
        <>
          <p className="account-panel-note">
            ဤဝန်ထမ်းအတွက် login account မရှိသေးပါ။ ဖန်တီးလိုက်လျှင် ယာယီ password ကို
            တစ်ကြိမ်သာ ပြသမည်ဖြစ်ပြီး ပထမ login တွင် ဝန်ထမ်းက password အသစ် ပြောင်းရပါမည်။
          </p>
          <div className="account-form-row">
            <label>
              Username
              <input
                className="hr-input"
                value={username}
                maxLength={64}
                onChange={event => setUsername(event.target.value)}
                placeholder="ဥပမာ ntx-001"
                aria-label="Username"
              />
            </label>
            <button
              type="button"
              className="button-primary"
              disabled={busy || !username.trim()}
              onClick={() =>
                createAccount.mutate({ employeeId: employee.id, username: username.trim() })
              }
            >
              {createAccount.isPending ? <LoaderCircle size={15} className="spin" /> : <ShieldCheck size={15} />}
              Account ဖန်တီးရန်
            </button>
          </div>
          {employee.isActive !== 1 && (
            <p className="account-panel-note">မှတ်ချက် — ဝန်ထမ်း ပိတ်ထားသောကြောင့် ပြန်မဖွင့်မချင်း login ဝင်၍ မရပါ။</p>
          )}
        </>
      ) : (
        <>
          <div className="account-meta">
            <span>Username <b>{account.username}</b></span>
            <span>
              နောက်ဆုံး login{" "}
              <b>
                {account.lastLoginAt
                  ? new Date(account.lastLoginAt).toLocaleString("en-GB", {
                      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
                    })
                  : "မဝင်ရသေး"}
              </b>
            </span>
            {account.mustChangePassword === 1 && <span>ယာယီ password မပြောင်းရသေး</span>}
          </div>
          {confirmingReset ? (
            <div className="account-confirm">
              <p>
                Password အသစ် ထုတ်ပေးမည်လား? လက်ရှိ password နှင့် login ဝင်ထားသော
                စက်အားလုံး အလုပ်မလုပ်တော့ပါ။
              </p>
              <div className="account-actions">
                <button type="button" className="button-plain" disabled={busy} onClick={() => setConfirmingReset(false)}>
                  မလုပ်တော့ပါ
                </button>
                <button
                  type="button"
                  className="button-primary"
                  disabled={busy || account.accountId === null}
                  onClick={() => account.accountId !== null && resetPassword.mutate({ accountId: account.accountId })}
                >
                  {resetPassword.isPending ? <LoaderCircle size={15} className="spin" /> : <KeyRound size={15} />}
                  Password အသစ် ထုတ်ရန်
                </button>
              </div>
            </div>
          ) : (
            <div className="account-actions">
              <button type="button" className="button-secondary" disabled={busy} onClick={() => setConfirmingReset(true)}>
                <KeyRound size={15} /> Password reset
              </button>
              <button
                type="button"
                className="button-secondary"
                disabled={busy || account.accountId === null}
                onClick={() =>
                  account.accountId !== null &&
                  setAccountActive.mutate({
                    accountId: account.accountId,
                    active: account.accountStatus !== "active",
                  })
                }
              >
                <UserRoundX size={15} />
                {account.accountStatus === "active" ? "Account ပိတ်ရန်" : "Account ပြန်ဖွင့်ရန်"}
              </button>
            </div>
          )}
        </>
      )}

      {issued && (
        <div className="issued-password" role="status">
          <b>ဝန်ထမ်းကို ပေးရန် (ယခုတစ်ကြိမ်သာ ပြသည်)</b>
          <span>Username: <code>{issued.username}</code></span>
          <span>ယာယီ password: <code>{issued.temporaryPassword}</code></span>
          <small>ဤ password ကို နောက်တစ်ကြိမ် ပြန်ကြည့်၍ မရပါ။ ပထမ login တွင် password အသစ် ပြောင်းရပါမည်။</small>
          <div className="account-actions">
            <button type="button" className="button-secondary" onClick={() => void copyIssued()}>
              {copied ? <Check size={15} /> : <Copy size={15} />} ကူးယူရန်
            </button>
            <button type="button" className="button-plain" onClick={() => setIssued(null)}>
              ပိတ်ရန်
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
