import { useState } from "react";
import { Bot, LoaderCircle, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { trpc } from "@/lib/trpc";

function currentMonth() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Yangon", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}`;
}

export default function HRAssistant() {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(currentMonth());
  const [question, setQuestion] = useState("");
  const [lastQuestion, setLastQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const utils = trpc.useUtils();
  const usage = trpc.ai.usage.useQuery(undefined, { refetchInterval: 60_000 });
  const ask = trpc.ai.chat.useMutation({
    onSuccess: async result => {
      setAnswer(result.answer);
      setLastQuestion(question.trim());
      setQuestion("");
      await utils.ai.usage.invalidate();
    },
    onError: async () => { await utils.ai.usage.invalidate(); },
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const value = question.trim();
    if (!value || !month || ask.isPending || !usage.data || usage.data.remaining === 0) return;
    setLastQuestion(value);
    setAnswer("");
    ask.mutate({ month, question: value });
  };

  const remaining = usage.data?.remaining;
  const suggestions = ["ဒီလ attendance အကျဉ်းချုပ်ကို ပြောပြပါ", "ဝန်ထမ်းစာရင်းမှာ အချက်အလက် ဘယ်လိုပြင်မလဲ?", "လစာကို AI ကတွက်ပေးသလား?"];

  return <div className="hr-ai-root">
    {open && <section className="hr-ai-panel" role="dialog" aria-label="HR AI Assistant">
      <header className="hr-ai-header">
        <div className="hr-ai-avatar"><Bot size={19} /></div>
        <div className="hr-ai-heading"><strong>HR Assistant</strong><span>HR Lite ထဲတွင် မေးမြန်းနိုင်သည်</span></div>
        <button className="icon-button" aria-label="Assistant ပိတ်ရန်" onClick={() => setOpen(false)}><X size={18} /></button>
      </header>
      <div className="hr-ai-usage">
        <div><span>ယနေ့ အသုံးပြုနိုင်မှု</span><b>{usage.isLoading ? "…" : `${remaining ?? "—"} / ${usage.data?.limit ?? 5} ကျန်`}</b></div>
        <div className="hr-ai-meter" aria-label={`ယနေ့ ${usage.data?.used ?? 0} of ${usage.data?.limit ?? 5} requests used`}><i style={{ width: `${Math.min(100, ((usage.data?.used ?? 0) / (usage.data?.limit ?? 5)) * 100)}%` }} /></div>
        <small>{usage.error && !usage.data ? "နေ့စဉ် quota ကို မစစ်ဆေးနိုင်ပါ။ ပြန်လည်ဝင်ရောက်ကြည့်ပြီးမှ AI ကိုအသုံးပြုပါ။" : "မြန်မာစံတော်ချိန်အလိုက် နေ့စဉ် ၅ ကြိမ်၊ assistant နှင့် form အကြံပြုချက်တို့ မျှဝေသုံးစွဲသည်။"}</small>
        <label className="hr-ai-month-select" htmlFor="hr-ai-month">တက်ရောက်မှုအချက်အလက်လ <input id="hr-ai-month" type="month" max={currentMonth()} value={month} onChange={event => setMonth(event.target.value)} /></label>
      </div>
      <div className="hr-ai-messages" aria-live="polite">
        {!answer && <div className="hr-ai-welcome"><div className="hr-ai-welcome-icon"><Sparkles size={18} /></div><strong>HR လုပ်ငန်းအတွက် ဘာကူညီပေးရမလဲ?</strong><p>လစဉ် attendance စုစုပေါင်းနှင့် app အသုံးပြုပုံကို မေးနိုင်ပါတယ်။</p></div>}
        {lastQuestion && <div className="hr-ai-message hr-ai-user-message">{lastQuestion}</div>}
        {answer && <div className="hr-ai-message hr-ai-answer"><b>HR Assistant</b><span>{answer}</span></div>}
        {ask.isPending && <div className="hr-ai-thinking"><LoaderCircle size={15} className="spin" /> စဉ်းစားနေသည်…</div>}
        {ask.error && <div className="hr-ai-error" role="alert">{ask.error.message}</div>}
        {!answer && !ask.isPending && <div className="hr-ai-suggestions">{suggestions.map(item => <button type="button" key={item} onClick={() => setQuestion(item)}>{item}</button>)}</div>}
      </div>
      <form className="hr-ai-form" onSubmit={submit}>
        <textarea aria-label="HR မေးခွန်း" maxLength={500} disabled={ask.isPending} value={question} onChange={event => setQuestion(event.target.value)} placeholder="HR ဆိုင်ရာ မေးခွန်း ရေးပါ…" />
        <div className="hr-ai-form-footer"><small>{question.length}/500</small><button className="button-primary" disabled={ask.isPending || !question.trim() || !month || !usage.data || remaining === 0} aria-label="မေးခွန်းပို့ရန်">{ask.isPending ? <LoaderCircle size={15} className="spin" /> : <><Send size={14} /> မေးရန်</>}</button></div>
        <p className="hr-ai-disclosure">Prompt ကို Manus AI သို့ ပို့ပြီး လက်ရှိလစာ/တစ်ဦးချင်းမှတ်တမ်းများ မပို့ပါ။ အမည်၊ ဖုန်း၊ email၊ ကိုယ်ရေးအချက်အလက် မထည့်ပါနှင့်။ AI သုံးစွဲမှုသည် project monthly allowance ကိုသုံးပြီး ကုန်သွားပါက paid WebDev balance ကောက်ခံနိုင်သည်—အခမဲ့ဖြစ်မည်ဟု အာမခံမထားပါ။</p>
      </form>
    </section>}
    <button className={`hr-ai-launcher ${open ? "hr-ai-launcher-open" : ""}`} aria-label={open ? "HR Assistant ပိတ်ရန်" : "HR Assistant ဖွင့်ရန်"} onClick={() => setOpen(value => !value)}>
      {open ? <X size={19} /> : <><MessageCircle size={18} /><span>AI Assistant</span></>}
    </button>
  </div>;
}
