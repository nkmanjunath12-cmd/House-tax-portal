import { useState } from "react";
import CitizenPortal from "./components/CitizenPortal";
import Awareness from "./components/Awareness";
import OfficerDashboard from "./components/OfficerDashboard";
import Analytics from "./components/Analytics";

const TABS = [
  { id: "citizen", label: "Pay house tax" },
  { id: "awareness", label: "Awareness" },
  { id: "officer", label: "Officer" },
  { id: "analytics", label: "Impact" },
];

export default function App() {
  const [tab, setTab] = useState("citizen");

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-emerald-700 text-white">
        <div className="max-w-4xl mx-auto px-4 pt-6">
          <h1 className="text-2xl font-bold">Gram Panchayat House Tax Portal</h1>
          <p className="text-emerald-100 text-sm mt-1">Check your house tax and pay online, from home.</p>
          <nav className="flex gap-1 mt-5 overflow-x-auto">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 rounded-t-lg text-sm font-medium whitespace-nowrap ${tab === t.id ? "bg-slate-50 text-emerald-800" : "text-emerald-100 hover:bg-emerald-600"
                  }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {tab === "citizen" && <CitizenPortal />}
        {tab === "awareness" && <Awareness />}
        {tab === "officer" && <OfficerDashboard />}
        {tab === "analytics" && <Analytics />}
      </main>

      <footer className="text-center text-xs text-slate-400 pb-8">
        VTU Community Project: demo with simulated data
      </footer>
    </div>
  );
}