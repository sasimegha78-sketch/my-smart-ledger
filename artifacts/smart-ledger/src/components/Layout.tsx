import { useState } from "react";
import { Link, useLocation } from "wouter";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { usePin } from "@/context/PinContext";
import {
  LayoutDashboard, List, BarChart3, LogOut, Menu, X,
  Plus, Sparkles, Landmark, TrendingUp, CreditCard, Settings,
  Sun, Moon, Lock, Shield, Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

const mainNav = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: List },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/insights", label: "AI Insights", icon: Sparkles },
];

const toolsNav = [
  { href: "/networth", label: "Net Worth", icon: Landmark },
  { href: "/investments", label: "Investments", icon: TrendingUp },
  { href: "/emis", label: "EMI & Subs", icon: CreditCard },
  { href: "/import", label: "Import", icon: Upload },
  { href: "/documents", label: "Documents", icon: Shield },
];

const bottomMobileNav = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/transactions", label: "Ledger", icon: List },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/insights", label: "Insights", icon: Sparkles },
  { href: "/settings", label: "Settings", icon: Settings },
];

interface LayoutProps {
  children: React.ReactNode;
  onAddTransaction?: () => void;
}

export default function Layout({ children, onAddTransaction }: LayoutProps) {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { pinEnabled, lockApp } = usePin();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => signOut(auth);

  const initials = user?.displayName
    ? user.displayName.slice(0, 2).toUpperCase()
    : user?.email?.slice(0, 2).toUpperCase() ?? "??";

  const NavItem = ({ href, label, icon: Icon }: { href: string; label: string; icon: React.ElementType }) => {
    const active = location === href;
    return (
      <Link href={href}>
        <div
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer",
            active
              ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400"
              : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
          )}
        >
          <Icon className={cn("w-4 h-4 shrink-0", active ? "text-emerald-600 dark:text-emerald-400" : "")} />
          {label}
        </div>
      </Link>
    );
  };

  const SidebarContent = () => (
    <>
      <div className="flex items-center gap-3 px-6 py-5 border-b border-border">
        <img src="/logo.png" alt="My Smart Ledger" className="w-9 h-9 rounded-xl shrink-0 object-contain" />
        <div>
          <div className="font-bold text-foreground text-sm leading-tight">My Smart Ledger</div>
          <div className="text-xs text-muted-foreground">Digital Passbook</div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-0.5 overflow-y-auto">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3 mb-1">Main</p>
        {mainNav.map((item) => <NavItem key={item.href} {...item} />)}
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3 mt-4 mb-1">Tools</p>
        {toolsNav.map((item) => <NavItem key={item.href} {...item} />)}
        <NavItem href="/settings" label="Settings" icon={Settings} />
      </nav>

      <div className="p-4 border-t border-border space-y-2">
        {onAddTransaction && (
          <Button
            onClick={onAddTransaction}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
            size="sm"
          >
            <Plus className="w-4 h-4 mr-1" /> Add Transaction
          </Button>
        )}
        <div className="flex items-center gap-2 px-1">
          <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-foreground truncate">{user?.displayName ?? "User"}</div>
            <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
          </div>
          <div className="flex gap-1">
            <button onClick={toggleTheme} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
              {theme === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            {pinEnabled && (
              <button onClick={lockApp} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 transition-colors">
                <Lock className="w-3.5 h-3.5" />
              </button>
            )}
            <button onClick={handleLogout} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-red-500 transition-colors">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-60 bg-card border-r border-border shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-card border-b border-border px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/logo.png" alt="My Smart Ledger" className="w-7 h-7 rounded-lg object-contain shrink-0" />
          <span className="font-bold text-foreground text-sm">My Smart Ledger</span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={toggleTheme} className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-700">
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          {onAddTransaction && (
            <Button onClick={onAddTransaction} size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 px-2">
              <Plus className="w-4 h-4" />
            </Button>
          )}
          <button onClick={() => setMobileOpen(true)} className="p-2 text-slate-600 dark:text-slate-300">
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setMobileOpen(false)} />
            <motion.div
              initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="lg:hidden fixed left-0 top-0 bottom-0 z-50 w-64 bg-card shadow-xl flex flex-col"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <div className="flex items-center gap-2">
                  <img src="/logo.png" alt="My Smart Ledger" className="w-7 h-7 rounded-lg object-contain shrink-0" />
                  <span className="font-bold text-sm text-foreground">My Smart Ledger</span>
                </div>
                <button onClick={() => setMobileOpen(false)}>
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
              <div className="flex-1 flex flex-col overflow-hidden">
                <SidebarContent />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <main className="flex-1 overflow-auto lg:pt-0 pt-14 pb-16 lg:pb-0">
        {children}
      </main>

      {/* Mobile bottom nav */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-card border-t border-border flex">
        {bottomMobileNav.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex-1">
            <div className={cn(
              "flex flex-col items-center py-2 gap-0.5 cursor-pointer transition-colors",
              location === href ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 dark:text-slate-500"
            )}>
              <Icon className="w-5 h-5" />
              <span className="text-[10px]">{label}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
