import { useState } from "react";
import { api } from "../api";
import { inr } from "./DuesCard";

function Stat({ label, value }) {
    return (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{value}</p>
        </div>
    );
}

export default function OfficerDashboard() {
    const [token, setToken] = useState(null);
    const [creds, setCreds] = useState({ username: "", password: "" });
    const [error, setError] = useState("");
    const [summary, setSummary] = useState(null);
    const [queries, setQueries] = useState([]);
    const [replies, setReplies] = useState({});
    const [reminder, setReminder] = useState(null);

    async function load(tk) {
        setSummary(await api.summary(tk));
        setQueries(await api.openQueries(tk));
    }

    async function login(e) {
        e.preventDefault();
        setError("");
        try {
            const { token: tk } = await api.login(creds.username, creds.password);
            setToken(tk);
            await load(tk);
        } catch (err) {
            setError(err.message);
        }
    }

    async function remind(id) {
        try {
            const r = await api.remind(token, id);
            setReminder({ id, ...r });
            await load(token);
        } catch (err) {
            setError(err.message);
        }
    }

    async function respond(id) {
        const text = (replies[id] || "").trim();
        if (!text) return;
        try {
            await api.respond(token, id, text);
            await load(token);
        } catch (err) {
            setError(err.message);
        }
    }

    if (!token) {
        return (
            <form onSubmit={login} className="max-w-sm mx-auto bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
                <h2 className="text-lg font-semibold text-slate-900">Officer login</h2>
                <input placeholder="Username" value={creds.username}
                    onChange={(e) => setCreds({ ...creds, username: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2" />
                <input type="password" placeholder="Password" value={creds.password}
                    onChange={(e) => setCreds({ ...creds, password: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2" />
                {error && <p className="text-sm text-red-600">{error}</p>}
                <button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg py-2">Sign in</button>
                <p className="text-xs text-slate-400">Demo login: officer / officer123</p>
            </form>
        );
    }

    if (!summary) return <p className="text-slate-500">Loading...</p>;

    return (
        <div className="space-y-6">
            {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">{error}</div>}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Stat label={`Collection (${summary.fy})`} value={`${summary.collection_pct}%`} />
                <Stat label="Properties paid" value={`${summary.paid_count} / ${summary.total_properties}`} />
                <Stat label="Amount collected" value={inr(summary.collected)} />
                <Stat label="Open queries" value={summary.open_queries} />
            </div>

            <section className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="font-semibold text-slate-900 mb-3">Ward-wise collection</h2>
                <div className="space-y-3">
                    {summary.wards.map((w) => (
                        <div key={w.ward}>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-slate-700">{w.ward}</span>
                                <span className="text-slate-500">{w.paid}/{w.total} paid ({w.pct}%)</span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full">
                                <div className="h-2 bg-emerald-500 rounded-full" style={{ width: `${w.pct}%` }} />
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="font-semibold text-slate-900 mb-1">Top defaulters</h2>
                <p className="text-xs text-slate-500 mb-3">Highest unpaid amounts first.</p>
                {reminder && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 mb-3 text-sm">
                        <p className="font-medium text-emerald-800">Reminder for {reminder.id} (to {reminder.to}):</p>
                        <p className="text-slate-700 mt-1">{reminder.message}</p>
                    </div>
                )}
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-slate-500 border-b">
                                <th className="py-2">Property</th><th>Owner</th><th>Ward</th><th className="text-right">Payable</th><th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {summary.defaulters.map((d) => (
                                <tr key={d.property_id} className="border-b border-slate-100">
                                    <td className="py-2">{d.property_id}</td>
                                    <td>{d.owner_name}</td>
                                    <td>{d.ward}</td>
                                    <td className="text-right">{inr(d.payable)}</td>
                                    <td className="text-right">
                                        <button onClick={() => remind(d.property_id)}
                                            className="text-emerald-700 underline whitespace-nowrap">
                                            {d.reminder_sent ? "Remind again" : "Send reminder"}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="font-semibold text-slate-900 mb-3">Open queries</h2>
                {queries.length === 0 && <p className="text-sm text-slate-500">No open queries.</p>}
                <div className="space-y-3">
                    {queries.map((q) => (
                        <div key={q.query_id} className="border border-slate-200 rounded-lg p-3 text-sm">
                            <p className="font-medium text-slate-800">#{q.query_id} {q.topic} ({q.property_id})</p>
                            {q.details && <p className="text-slate-600 mt-1">{q.details}</p>}
                            <div className="flex gap-2 mt-2">
                                <input value={replies[q.query_id] || ""} placeholder="Type your reply"
                                    onChange={(e) => setReplies({ ...replies, [q.query_id]: e.target.value })}
                                    className="flex-1 border border-slate-300 rounded-lg px-3 py-1.5" />
                                <button onClick={() => respond(q.query_id)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4">Reply</button>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}