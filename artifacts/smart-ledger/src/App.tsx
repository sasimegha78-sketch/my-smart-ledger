import { useState } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { TransactionProvider } from "@/context/TransactionContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { PinProvider, usePin } from "@/context/PinContext";
import Layout from "@/components/Layout";
import PinLock from "@/components/PinLock";
import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import TransactionsPage from "@/pages/TransactionsPage";
import ReportsPage from "@/pages/ReportsPage";
import InsightsPage from "@/pages/InsightsPage";
import NetWorthPage from "@/pages/NetWorthPage";
import InvestmentsPage from "@/pages/InvestmentsPage";
import EMIPage from "@/pages/EMIPage";
import SettingsPage from "@/pages/SettingsPage";
import TransactionForm from "@/components/TransactionForm";
import DocumentsPage from "@/pages/DocumentsPage";
import ImportPage from "@/pages/ImportPage";

function AppRoutes() {
  const { user, loading } = useAuth();
  const { pinLocked } = usePin();
  const [addOpen, setAddOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-[3px] border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading your ledger...</p>
        </div>
      </div>
    );
  }

  if (!user) return <LoginPage />;
  if (pinLocked) return <PinLock />;

  return (
    <TransactionProvider>
      <Layout onAddTransaction={() => setAddOpen(true)}>
        <Switch>
          <Route path="/" component={DashboardPage} />
          <Route path="/transactions" component={TransactionsPage} />
          <Route path="/reports" component={ReportsPage} />
          <Route path="/insights" component={InsightsPage} />
          <Route path="/networth" component={NetWorthPage} />
          <Route path="/investments" component={InvestmentsPage} />
          <Route path="/emis" component={EMIPage} />
          <Route path="/import" component={ImportPage} />
          <Route path="/documents" component={DocumentsPage} />
          <Route path="/settings" component={SettingsPage} />
          <Route>
            <div className="flex items-center justify-center h-full">
              <p className="text-muted-foreground">Page not found</p>
            </div>
          </Route>
        </Switch>
      </Layout>
      <TransactionForm open={addOpen} onClose={() => setAddOpen(false)} />
    </TransactionProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <PinProvider>
        <AuthProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <AppRoutes />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </PinProvider>
    </ThemeProvider>
  );
}
