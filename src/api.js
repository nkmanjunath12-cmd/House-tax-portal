// All calls to the FastAPI backend live here.
const BASE = "http://localhost:8000/api";

async function request(path, options = {}, token) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["X-Officer-Token"] = token;
    let res;
    try {
        res = await fetch(BASE + path, { ...options, headers });
    } catch {
        const err = new Error("Cannot reach the server. Is the backend running on port 8000?");
        err.status = 0;
        throw err;
    }
    if (!res.ok) {
        let msg = "Something went wrong";
        try { msg = (await res.json()).detail || msg; } catch { /* ignore */ }
        const err = new Error(msg);
        err.status = res.status;
        throw err;
    }
    return res.json();
}

const post = (body) => ({ method: "POST", body: JSON.stringify(body) });

export const api = {
    demoIds: () => request("/demo-ids"),
    search: (q) => request("/properties/search?q=" + encodeURIComponent(q)),
    pay: (property_id, method) => request("/payments", post({ property_id, method })),
    raiseQuery: (property_id, topic, details) => request("/queries", post({ property_id, topic, details })),
    propertyQueries: (id) => request("/queries/" + id),
    analytics: () => request("/analytics"),
    login: (username, password) => request("/officer/login", post({ username, password })),
    summary: (token) => request("/officer/summary", {}, token),
    remind: (token, id) => request("/officer/remind/" + id, { method: "POST" }, token),
    openQueries: (token) => request("/officer/queries", {}, token),
    respond: (token, id, response) => request(`/officer/queries/${id}/respond`, post({ response }), token),
};