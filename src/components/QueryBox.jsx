import { useEffect, useState } from "react";
import { api } from "../api";

const TOPICS = ["Tax amount dispute", "Receipt not received", "Name correction",
    "Payment not reflected", "Rebate eligibility", "Due date query"];

export default function QueryBox({ propertyId }) {
    const [topic, setTopic] = useState(TOPICS[0]);
    const [details, setDetails] = useState("");
    const [list, setList] = useState([]);
    const [msg, setMsg] = useState("");

    useEffect(() => {
        api.propertyQueries(propertyId).then(setList).catch(() => { });
    }, [propertyId]);

    async function submit(e) {
        e.preventDefault();
        try {
            const q = await api.raiseQuery(propertyId, topic, details);
            setList((prev) => [...prev, q]);
            setDetails("");
            setMsg(`Query #${q.query_id} submitted. The panchayat will respond soon.`);
        } catch (err) {
            setMsg(err.message);
        }
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mt-6">
            <h3 className="font-semibold text-slate-900 mb-3">Have a question about this property?</h3>
            <form onSubmit={submit} className="space-y-3">
                <select value={topic} onChange={(e) => setTopic(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
                    {TOPICS.map((t) => <option key={t}>{t}</option>)}
                </select>
                <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={3}
                    placeholder="Describe your question (optional)"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2" />
                <button className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg px-5 py-2">
                    Submit query
                </button>
            </form>
            {msg && <p className="text-sm text-emerald-700 mt-3">{msg}</p>}

            {list.length > 0 && (
                <div className="mt-4 space-y-2">
                    {list.map((q) => (
                        <div key={q.query_id} className="border border-slate-200 rounded-lg p-3 text-sm">
                            <div className="flex justify-between">
                                <span className="font-medium text-slate-800">#{q.query_id} {q.topic}</span>
                                <span className={q.status === "open" ? "text-amber-700" : "text-green-700"}>
                                    {q.status === "open" ? "Open" : "Resolved"}
                                </span>
                            </div>
                            {q.response && <p className="text-slate-600 mt-1">Reply: {q.response}</p>}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}