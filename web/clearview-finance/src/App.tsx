import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "@clerk/react";
import { setGetTokenFunction } from "@/lib/api";
import Index from "./pages/Index";
import Analytics from "./pages/Analytics";
import CreateTransaction from "./pages/CreateTransaction";
import EditTransaction from "./pages/EditTransaction";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import Budgets from "./pages/Budgets";
import Debts from "./pages/Debts";
import Savings from "./pages/Savings";
import Bills from "./pages/Bills";
import SettingsPage from "./pages/Settings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const AppContent = () => {
  return (
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/analytics" element={<Analytics />} />
      <Route path="/create" element={<CreateTransaction />} />
      <Route path="/edit/:id" element={<EditTransaction />} />
      <Route path="/sign-in" element={<SignIn />} />
      <Route path="/sign-up" element={<SignUp />} />
      <Route path="/budgets" element={<Budgets />} />
      <Route path="/debts" element={<Debts />} />
      <Route path="/savings" element={<Savings />} />
      <Route path="/bills" element={<Bills />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const TokenAwareContent = () => {
  const { getToken } = useAuth();
  
  useEffect(() => {
    setGetTokenFunction(async () => {
      try {
        return await getToken({ template: "access_token" });
      } catch (e) {
        console.error("Failed to get token:", e);
        return null;
      }
    });
  }, [getToken]);

  return <AppContent />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <TokenAwareContent />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
