import { Link, useLocation } from "wouter";
import { CalendarDays, ChevronDown, CircleHelp, LayoutDashboard, LogOut, Users, WalletCards, Menu, X, ClipboardCheck, Flower2 } from "lucide-react";
import { useState } from "react";

const navItems = [
  { href: "/", label: "အကျဉ်းချုပ်", icon: LayoutDashboard },
  { href: "/employees", label: "ဝန်ထမ်းစာရင်း", icon: Users },
  { href: "/attendance", label: "တက်ရောက်မှု", icon: CalendarDays },
];
const futureItems = [
  { label: "ခွင့်ရက်", icon: ClipboardCheck },
  { label: "လစာ", icon: WalletCards },
];

export default function HRShell({ children, user, onLogout }: { children: React.ReactNode; user: { name?: string | null; email?: string | null } | null; onLogout: () => void }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const initials = (user?.name || user?.email || "HR").slice(0, 2).toUpperCase();

  return <div className="hr-app">
    {mobileOpen && <button className="mobile-scrim" aria-label="မီနူးပိတ်ရန်" onClick={() => setMobileOpen(false)} />}
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
      <div className="brand"><div className="brand-mark"><Flower2 size={21} strokeWidth={1.8} /></div><div><strong>HR Lite</strong><small>People · Presence · Progress</small></div><button className="mobile-close" onClick={() => setMobileOpen(false)} aria-label="ပိတ်ရန်"><X size={18} /></button></div>
      <div className="workspace-switch"><div className="workspace-monogram">N</div><div className="workspace-label"><b>Netstrix</b><span>လုပ်ငန်းအဖွဲ့</span></div><ChevronDown size={15} /></div>
      <div className="nav-caption">အလုပ်နေရာ</div>
      <nav className="main-nav" aria-label="အဓိကမီနူး">
        {navItems.map(item => { const Icon = item.icon; const active = location === item.href || (item.href !== "/" && location.startsWith(item.href)); return <Link key={item.href} href={item.href} className={`nav-link ${active ? "active" : ""}`} onClick={() => setMobileOpen(false)}><Icon size={18} strokeWidth={1.9} /><span>{item.label}</span>{item.href === "/attendance" && <span className="nav-dot" />}</Link>; })}
      </nav>
      <div className="nav-caption future-caption">နောက်ပိုင်းတွင် ထပ်တိုးနိုင်သည်</div>
      <div className="future-nav">{futureItems.map(item => { const Icon = item.icon; return <div className="nav-link nav-disabled" key={item.label} title="လာမည့်ဗားရှင်းတွင် ထည့်သွင်းနိုင်သည်"><Icon size={18} /><span>{item.label}</span><span className="soon-tag">နောက်မှ</span></div>; })}</div>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><div><b>အကူအညီလိုပါသလား?</b><span>HR လုပ်ငန်းစဉ်များကို စတင်ပါ</span></div><ChevronDown size={15} /></div><div className="profile-row"><div className="profile-avatar">{initials}</div><div className="profile-info"><b>{user?.name || "အကောင့်အသုံးပြုသူ"}</b><span>{user?.email || "ဝင်ရောက်ထားသည်"}</span></div><button className="icon-button logout-button" title="ထွက်ရန်" onClick={onLogout}><LogOut size={17} /></button></div></div>
    </aside>
    <main className="main-panel"><header className="topbar"><button className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="မီနူးဖွင့်ရန်"><Menu size={20} /></button><div className="topbar-breadcrumb"><span>HR Lite</span><span className="crumb-sep">/</span><strong>{navItems.find(item => item.href === location)?.label || (location.startsWith("/employees") ? "ဝန်ထမ်းစာရင်း" : location.startsWith("/attendance") ? "တက်ရောက်မှု" : "အကျဉ်းချုပ်")}</strong></div><div className="topbar-date"><span className="status-live" /> လူ့စွမ်းအားအရင်းအမြစ်</div></header>{children}</main>
  </div>;
}
