import { Suspense, lazy } from "react";
import "@/App.css";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import ClerkAuthProvider from "@/components/auth/ClerkAuthProvider";
import Landing from "@/pages/Landing";
import Legal from "@/pages/Legal";

const AdminApp = lazy(() => import("@/pages/admin/AdminApp"));
const AuthPage = lazy(() => import("@/pages/AuthPage"));

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="min-h-screen bg-[#0B0420]" />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/syarat-ketentuan" element={<Legal kind="terms" />} />
          <Route path="/kebijakan-privasi" element={<Legal kind="privacy" />} />
          <Route path="/sign-in/*" element={<ClerkAuthProvider><AuthPage mode="in" /></ClerkAuthProvider>} />
          <Route path="/sign-up/*" element={<ClerkAuthProvider><AuthPage mode="up" /></ClerkAuthProvider>} />
          <Route path="/admin/*" element={<ClerkAuthProvider><AdminApp /></ClerkAuthProvider>} />
        </Routes>
      </Suspense>
      <Toaster theme="dark" position="top-center" />
    </BrowserRouter>
  );
}

export default App;
