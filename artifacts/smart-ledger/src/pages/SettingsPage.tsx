import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { usePin } from "@/context/PinContext";
import { getCustomCategories, addCustomCategory, deleteCustomCategory } from "@/lib/firestore";
import { updateUserProfile } from "@/lib/firestore";
import type { CustomCategory } from "@/lib/types";
import { CURRENCIES } from "@/lib/types";
import { useTransactions } from "@/context/TransactionContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { Settings, Moon, Sun, Lock, Tag, Globe, Download, Upload, Trash2, Plus, Shield } from "lucide-react";

export default function SettingsPage() {
  const { user } = useAuth();
  const { theme, toggleTheme, baseCurrency, setBaseCurrency } = useTheme();
  const { pinEnabled, setupPin, verifyPin, disablePin } = usePin();
  const { transactions } = useTransactions();
  const { toast } = useToast();

  const [customCats, setCustomCats] = useState<CustomCategory[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [newCatType, setNewCatType] = useState<"income" | "expense">("expense");

  // PIN
  const [pinMode, setPinMode] = useState<"view" | "setup" | "disable">("view");
  const [pin1, setPin1] = useState("");
  const [pin2, setPin2] = useState("");
  const [oldPin, setOldPin] = useState("");

  useEffect(() => {
    if (!user) return;
    getCustomCategories(user.uid).then(setCustomCats);
  }, [user]);

  // Custom categories
  const handleAddCategory = async () => {
    if (!user || !newCatName.trim()) return;
    const cat = await addCustomCategory(user.uid, { name: newCatName.trim(), type: newCatType, createdAt: new Date().toISOString() });
    setCustomCats((prev) => [...prev, cat]);
    setNewCatName("");
    toast({ title: "Category added" });
  };

  const handleDeleteCategory = async (catId: string) => {
    if (!user) return;
    await deleteCustomCategory(user.uid, catId);
    setCustomCats((prev) => prev.filter((c) => c.id !== catId));
    toast({ title: "Category deleted" });
  };

  // PIN setup
  const handleSetupPin = () => {
    if (pin1.length !== 4 || !/^\d{4}$/.test(pin1)) return toast({ title: "PIN must be 4 digits", variant: "destructive" });
    if (pin1 !== pin2) return toast({ title: "PINs don't match", variant: "destructive" });
    setupPin(pin1);
    setPin1(""); setPin2("");
    setPinMode("view");
    toast({ title: "PIN set successfully" });
  };

  const handleDisablePin = () => {
    if (!verifyPin(oldPin)) return toast({ title: "Incorrect PIN", variant: "destructive" });
    disablePin();
    setOldPin("");
    setPinMode("view");
    toast({ title: "PIN removed" });
  };

  // Backup
  const handleExport = () => {
    const data = JSON.stringify({ transactions, exportedAt: new Date().toISOString(), version: 1 }, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `smart-ledger-backup-${new Date().toISOString().split("T")[0]}.json`;
    a.click(); URL.revokeObjectURL(url);
    toast({ title: "Backup exported" });
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        toast({ title: "Import preview", description: `Found ${data.transactions?.length ?? 0} transactions. Restore via Firestore console or re-add key ones.` });
      } catch { toast({ title: "Invalid backup file", variant: "destructive" }); }
    };
    reader.readAsText(file);
  };

  const handleCurrencyChange = async (currency: string) => {
    setBaseCurrency(currency);
    if (user) await updateUserProfile(user.uid, { baseCurrency: currency });
    toast({ title: `Base currency set to ${currency}` });
  };

  const Section = ({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) => (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-2xl overflow-hidden mb-4">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
        <Icon className="w-4 h-4 text-muted-foreground" />
        <h2 className="font-semibold text-foreground text-sm">{title}</h2>
      </div>
      <div className="p-4">{children}</div>
    </motion.div>
  );

  return (
    <div className="p-4 lg:p-6 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex items-center gap-2">
        <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl"><Settings className="w-5 h-5 text-slate-600 dark:text-slate-400" /></div>
        <div><h1 className="text-xl font-bold text-foreground">Settings</h1><p className="text-sm text-muted-foreground">Customize your ledger</p></div>
      </motion.div>

      {/* Appearance */}
      <Section title="Appearance" icon={theme === "dark" ? Moon : Sun}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">Dark Mode</p>
            <p className="text-xs text-muted-foreground">Switch between light and dark theme</p>
          </div>
          <button onClick={toggleTheme}
            className={`relative w-12 h-6 rounded-full transition-colors ${theme === "dark" ? "bg-emerald-500" : "bg-slate-200 dark:bg-slate-700"}`}>
            <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${theme === "dark" ? "translate-x-6" : ""}`} />
          </button>
        </div>
      </Section>

      {/* Currency */}
      <Section title="Currency" icon={Globe}>
        <div>
          <Label className="text-sm text-muted-foreground">Base Currency</Label>
          <Select value={baseCurrency} onValueChange={handleCurrencyChange}>
            <SelectTrigger className="mt-2 w-full max-w-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {CURRENCIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.symbol} {c.name} ({c.code})</SelectItem>)}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground mt-2">Used as default currency for new transactions.</p>
        </div>
      </Section>

      {/* Custom Categories */}
      <Section title="Custom Categories" icon={Tag}>
        <div className="space-y-3">
          {customCats.length > 0 && (
            <div className="space-y-1.5">
              {customCats.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between p-2.5 bg-muted/50 rounded-xl">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cat.type === "income" ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400" : "bg-red-100 dark:bg-red-900/30 text-red-600"}`}>{cat.type}</span>
                    <span className="text-sm text-foreground">{cat.name}</span>
                  </div>
                  <button onClick={() => handleDeleteCategory(cat.id)} className="p-1 text-muted-foreground hover:text-red-500 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <div className="flex rounded-xl overflow-hidden border border-border shrink-0">
              {(["expense","income"] as const).map((t) => (
                <button key={t} onClick={() => setNewCatType(t)} className={`px-2.5 py-1.5 text-xs font-medium transition-colors capitalize ${newCatType === t ? (t === "income" ? "bg-emerald-500 text-white" : "bg-red-500 text-white") : "bg-background text-muted-foreground"}`}>{t}</button>
              ))}
            </div>
            <Input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="Category name" className="flex-1" onKeyDown={(e) => e.key === "Enter" && handleAddCategory()} />
            <Button onClick={handleAddCategory} size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"><Plus className="w-4 h-4" /></Button>
          </div>
        </div>
      </Section>

      {/* PIN Lock */}
      <Section title="PIN Lock" icon={Shield}>
        {pinMode === "view" && (
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">4-Digit PIN Lock</p>
              <p className="text-xs text-muted-foreground">{pinEnabled ? "PIN is enabled — app locks when you sign out" : "Add an extra layer of security"}</p>
            </div>
            <Button size="sm" variant={pinEnabled ? "destructive" : "default"} onClick={() => setPinMode(pinEnabled ? "disable" : "setup")}
              className={pinEnabled ? "" : "bg-emerald-600 hover:bg-emerald-700 text-white"}>
              {pinEnabled ? "Remove PIN" : "Set PIN"}
            </Button>
          </div>
        )}
        {pinMode === "setup" && (
          <div className="space-y-3">
            <div><Label className="text-sm text-muted-foreground">New PIN (4 digits)</Label>
              <Input type="password" maxLength={4} value={pin1} onChange={(e) => setPin1(e.target.value.replace(/\D/g,"").slice(0,4))} className="mt-1 tracking-widest text-center text-lg w-32" />
            </div>
            <div><Label className="text-sm text-muted-foreground">Confirm PIN</Label>
              <Input type="password" maxLength={4} value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g,"").slice(0,4))} className="mt-1 tracking-widest text-center text-lg w-32" />
            </div>
            <div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => { setPinMode("view"); setPin1(""); setPin2(""); }}>Cancel</Button><Button size="sm" onClick={handleSetupPin} className="bg-emerald-600 hover:bg-emerald-700 text-white"><Lock className="w-3.5 h-3.5 mr-1" />Set PIN</Button></div>
          </div>
        )}
        {pinMode === "disable" && (
          <div className="space-y-3">
            <div><Label className="text-sm text-muted-foreground">Enter current PIN to disable</Label>
              <Input type="password" maxLength={4} value={oldPin} onChange={(e) => setOldPin(e.target.value.replace(/\D/g,"").slice(0,4))} className="mt-1 tracking-widest text-center text-lg w-32" />
            </div>
            <div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => { setPinMode("view"); setOldPin(""); }}>Cancel</Button><Button variant="destructive" size="sm" onClick={handleDisablePin}>Remove PIN</Button></div>
          </div>
        )}
      </Section>

      {/* Backup & Restore */}
      <Section title="Backup & Restore" icon={Download}>
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={handleExport} variant="outline" className="flex items-center gap-2">
              <Download className="w-4 h-4" />Export JSON Backup
            </Button>
            <label className="cursor-pointer">
              <Button asChild variant="outline"><span className="flex items-center gap-2"><Upload className="w-4 h-4" />Import Backup</span></Button>
              <input type="file" accept=".json" className="hidden" onChange={handleImport} />
            </label>
          </div>
          <p className="text-xs text-muted-foreground">Backup exports all transactions to a JSON file. Import previews the data before restore.</p>
        </div>
      </Section>

      {/* Account info */}
      <Section title="Account" icon={Settings}>
        <div className="space-y-2 text-sm text-muted-foreground">
          <p><span className="font-medium text-foreground">Email:</span> {user?.email}</p>
          <p><span className="font-medium text-foreground">UID:</span> <span className="font-mono text-xs">{user?.uid?.slice(0, 16)}…</span></p>
          <p><span className="font-medium text-foreground">Transactions:</span> {transactions.length}</p>
        </div>
      </Section>
    </div>
  );
}
