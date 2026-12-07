import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Employees from "./pages/Employees";
import Attendance from "./pages/Attendance";
import Payroll from "./pages/Payroll";
import Reports from "./pages/Reports";
import HRShell from "./components/hr/HRShell";
import HRAssistant from "./components/hr/HRAssistant";
import { useAuth } from "./_core/hooks/useAuth";
import { startLogin } from "./const";
import { LoaderCircle, Flower2 } from "lucide-react";

function Workspace() {
  const auth = useAuth();
  if (auth.loading) return <div className="auth-state"><div className="auth-brand"><Flower2 size={21} /> HR Lite</div><LoaderCircle className="spin" size={28} /><p>လုံခြုံသော ဝင်ရောက်မှုကို စစ်ဆေးနေသည်…</p></div>;
  if (!auth.user) return <div className="auth-state"><div className="auth-brand"><Flower2 size={21} /> HR Lite</div><div className="auth-card"><div className="auth-mark"><Flower2 size={25} /></div><h1>HR အလုပ်နေရာသို့ ဝင်ပါ</h1><p>ဝန်ထမ်းနှင့် တက်ရောက်မှု အချက်အလက်များကို ကြည့်ရှုရန် သင့်အကောင့်ဖြင့် ဆက်လက်ပါ။</p><button className="button-primary" onClick={() => startLogin()}>Manus ဖြင့် ဝင်ရောက်ရန် <span>→</span></button><small>ခွင့်ပြုထားသော အကောင့်များသာ ဝင်ရောက်နိုင်သည်။</small></div></div>;
  return <HRShell user={auth.user} onLogout={() => void auth.logout()}><Switch><Route path="/" component={Home} /><Route path="/employees" component={Employees} /><Route path="/attendance" component={Attendance} /><Route path="/payroll" component={Payroll} /><Route path="/reports" component={Reports} /><Route component={NotFound} /></Switch><HRAssistant /></HRShell>;
}

function App() {
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><TooltipProvider><Toaster /><Workspace /></TooltipProvider></ThemeProvider></ErrorBoundary>;
}

export default App;
