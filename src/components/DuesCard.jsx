import { useState } from "react";
import { api } from "../api";

export const inr = (n) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const badgeStyle = {
    paid: "bg-green-100 text-green-800",
    due: "bg-amber-100 text-amber-800",
    overdue: "bg-red-100 text-red-800",
};
const badgeText = { paid: "Paid", due: "Payment due", overdue: "Overdue" };
const fmtDate = (d) => new Date(d).toLocaleDateString("en-IN");

function Row({ label, value }) {
    return (
        <div className="flex justify-between py-2 border-b border-slate-100 text-sm">
            <span className="text-slate-500">{label}</span>
            <span className="font-medium text-slate-800">{value}</span>
        </div>
    );
}

export default function DuesCard({ property }) {
    const [method, setMethod] = useState("UPI");
    const [receipt, setReceipt] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const status = receipt ? "paid" : property.status;
    const total = property.annual_tax + property.penalty;

    async function handlePay() {
        setBusy(true);
        setError("");
        try {
            const r = await api.pay(property.property_id, method);
            setReceipt({ no: r.receipt_no, date: fmtDate(r.paid_on), method: r.method });
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-start justify-between mb-4">
                <div>
                    <p className="text-xs text-slate-500">Property ID</p>
                    <h2 className="text-xl font-semibold text-slate-900">{property.property_id}</h2>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${badgeStyle[status]}`}>
                    {badgeText[status]}
                </span>
            </div>

            <Row label="Owner" value={property.owner_name} />
            <Row label="Ward" value={property.ward} />
            <Row label="Property type" value={property.property_type} />
            <Row label={`Annual house tax (${property.fy})`} value={inr(property.annual_tax)} />
            {property.penalty > 0 && !receipt && <Row label="Late penalty" value={inr(property.penalty)} />}
            <Row label="Due date" value={fmtDate(property.due_date)} />

            {status !== "paid" && (
                <div className="mt-5">
                    <div className="flex justify-between items-center mb-3">
                        <span className="text-slate-600">Total payable</span>
                        <span className="text-2xl font-bold text-slate-900">{inr(total)}</span>
                    </div>
                    <label className="block text-sm text-slate-600 mb-1">Payment method</label>
                    <select
                        value={method}
                        onChange={(e) => setMethod(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 mb-4 bg-white"
                    >
                        <option>UPI</option>
                        <option>Debit / Credit card</option>
                        <option>Net banking</option>
                    </select>
                    <button
                        onClick={handlePay}
                        disabled={busy}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold rounded-lg py-3 transition"
                    >
                        {busy ? "Processing..." : `Pay ${inr(total)} now`}
                    </button>
                    {error && <p className="text-sm text-red-600 mt-2 text-center">{error}</p>}
                    <p className="text-xs text-slate-400 mt-2 text-center">Demo payment: no real money is charged.</p>
                </div>
            )}

            {status === "paid" && (
                <div className="mt-5 bg-green-50 border border-green-200 rounded-xl p-4">
                    <p className="font-semibold text-green-800 mb-1">Payment successful</p>
                    <p className="text-sm text-green-900">Receipt no: {receipt ? receipt.no : property.receipt_no}</p>
                    <p className="text-sm text-green-900">
                        Paid on: {receipt ? receipt.date : fmtDate(property.paid_on)}
                        {receipt ? ` via ${receipt.method}` : ""}
                    </p>
                    <button onClick={() => window.print()} className="mt-3 text-sm text-green-800 underline">
                        Print receipt
                    </button>
                </div>
            )}
        </div>
    );
}