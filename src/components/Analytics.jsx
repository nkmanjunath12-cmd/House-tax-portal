import { useEffect, useState } from "react";
import { api } from "../api";

function Card({ label, value, note }) {
    return (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{value}</p>
            <p className="text-xs text-slate-400 mt-1">{note}</p>
        </div>
    );
}

function Bars({ title, rows, field, unit }) {
    const max = Math.max(...rows.map((r) => r[field]), 1);
    return (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-900 mb-3">{title}</h3>
            <div className="space-y-2">
                {rows.map((r) => (
                    <div key={r.fy + r.group} className="flex items-center gap-2 text-xs">
                        <span className="w-28 shrink-0 text-slate-600">{r.fy} {r.group === "pilot" ? "pilot" : "control"}</span>
                        <div className="flex-1 h-4 bg-slate-100 rounded">
                            <div className={`h-4 rounded ${r.group === "pilot" && r.fy === "2025-26" ? "bg-emerald-500" : "bg-slate-400"}`}
                                style={{ width: `${(r[field] / max) * 100}%` }} />
                        </div>
                        <span className="w-16 text-right text-slate-700">{r[field]}{unit}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function Analytics() {
    const [data, setData] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        api.analytics().then(setData).catch((e) => setError(e.message));
    }, []);

    if (error) return <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">{error}</div>;
    if (!data) return <p className="text-slate-500">Loading...</p>;

    const i = data.improvement;
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-xl font-semibold text-slate-900">Impact of the digital workflow ({data.fy})</h2>
                <p className="text-sm text-slate-500">Pilot group (reminders and online payment) compared with the control group (existing process). Simulated data.</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Card label="On-time payment" value={`+${i.on_time_points} pts`} note="Compliance" />
                <Card label="Paid in the year" value={`+${i.paid_points} pts`} note="Compliance" />
                <Card label="Time to pay" value={`-${i.time_reduction_pct}%`} note="Convenience" />
                <Card label="Query response time" value={`-${i.response_reduction_pct}%`} note="Response time" />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
                <Bars title="On-time payment rate" rows={data.rows} field="on_time_pct" unit="%" />
                <Bars title="Average time to pay (minutes)" rows={data.rows} field="avg_minutes" unit="" />
                <Bars title="Average query response (hours)" rows={data.rows} field="avg_response_hours" unit="" />
                <Bars title="Paid at any time" rows={data.rows} field="paid_pct" unit="%" />
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 overflow-x-auto">
                <h3 className="font-semibold text-slate-900 mb-3">Full comparison</h3>
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-slate-500 border-b">
                            <th className="py-2">Year / group</th><th>On-time</th><th>Paid</th><th>Avg min</th><th>Avg response (h)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.rows.map((r) => (
                            <tr key={r.fy + r.group} className="border-b border-slate-100">
                                <td className="py-2">{r.fy} / {r.group}</td>
                                <td>{r.on_time_pct}%</td><td>{r.paid_pct}%</td><td>{r.avg_minutes}</td><td>{r.avg_response_hours}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}