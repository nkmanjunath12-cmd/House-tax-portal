import { useEffect, useState } from "react";
import { api } from "../api";
import DuesCard from "./DuesCard";
import QueryBox from "./QueryBox";

export default function CitizenPortal() {
    const [query, setQuery] = useState("");
    const [result, setResult] = useState(null);
    const [notFound, setNotFound] = useState(false);
    const [error, setError] = useState("");
    const [demoIds, setDemoIds] = useState([]);

    useEffect(() => {
        api.demoIds().then((d) => setDemoIds(d.ids)).catch((e) => setError(e.message));
    }, []);

    async function search(q) {
        if (!q.trim()) return;
        setError("");
        setNotFound(false);
        try {
            setResult(await api.search(q));
        } catch (e) {
            setResult(null);
            if (e.status === 404) setNotFound(true);
            else setError(e.message);
        }
    }

    return (
        <div>
            <form onSubmit={(e) => { e.preventDefault(); search(query); }} className="flex gap-2 mb-3">
                <input value={query} onChange={(e) => setQuery(e.target.value)}
                    placeholder="Enter Property ID (e.g. GP0001) or owner name"
                    className="flex-1 border border-slate-300 rounded-lg px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500" />
                <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg px-6">
                    Search
                </button>
            </form>

            {demoIds.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6 text-sm text-slate-500 items-center">
                    <span>Try a demo ID:</span>
                    {demoIds.map((id) => (
                        <button key={id} onClick={() => { setQuery(id); search(id); }}
                            className="px-2 py-1 rounded bg-white border border-slate-200 hover:bg-slate-100">
                            {id}
                        </button>
                    ))}
                </div>
            )}

            {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-4 text-sm">{error}</div>}

            {result && (
                <>
                    <DuesCard key={result.property_id} property={result} />
                    <QueryBox key={"q" + result.property_id} propertyId={result.property_id} />
                </>
            )}

            {notFound && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-slate-600">
                    No property found. Please check the Property ID or owner name and try again.
                </div>
            )}
        </div>
    );
}