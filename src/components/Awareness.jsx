const FAQ = [
    ["What is house tax?", "House tax is an annual tax on residential, commercial and vacant property. The panchayat uses it for street lights, drinking water, sanitation and local roads."],
    ["When is the last date to pay?", "The due date is shown on your dues card after you search for your property. In this demo it is 30 September. Pay before the date to avoid a late penalty."],
    ["What happens if I pay late?", "A late penalty is added to the tax. The amount is shown on your dues card before you pay. (Demo rate: 5%, replace with your panchayat's rule.)"],
    ["Can I still pay at the panchayat office?", "Yes. The counter stays open. Online payment is an extra option for people who prefer it."],
    ["How do I get my receipt?", "A receipt number is shown as soon as the payment succeeds and you can print it from the portal. Keep it for your records."],
    ["I think my tax amount or name is wrong. What should I do?", "Open the 'Pay house tax' page, search for your property and use the question box. The panchayat will reply and you can track the answer."],
];

const STEPS = [
    "Open the portal and enter your Property ID or your name.",
    "Check your owner details and the amount due.",
    "Choose UPI, card or net banking and tap Pay.",
    "Note your receipt number and print the receipt if you need it.",
];

const MESSAGES = [
    ["Before the due date", "Dear [Owner], your house tax of Rs. [amount] for [year] (Property [ID]) is due on [date]. Pay online from home to avoid the late penalty."],
    ["After the due date", "Dear [Owner], your house tax of Rs. [amount] for Property [ID] is overdue. A late penalty applies. Please pay online or at the panchayat office."],
    ["After payment", "Thank you. Your payment of Rs. [amount] has been received. Receipt no: [number]."],
];

export default function Awareness() {
    return (
        <div className="space-y-8">
            <section className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="text-xl font-semibold text-slate-900 mb-3">How to pay in 4 steps</h2>
                <ol className="space-y-2">
                    {STEPS.map((s, i) => (
                        <li key={i} className="flex gap-3 text-slate-700">
                            <span className="shrink-0 w-7 h-7 rounded-full bg-emerald-600 text-white text-sm font-semibold flex items-center justify-center">{i + 1}</span>
                            <span className="pt-0.5">{s}</span>
                        </li>
                    ))}
                </ol>
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="text-xl font-semibold text-slate-900 mb-3">Frequently asked questions</h2>
                <div className="divide-y divide-slate-100">
                    {FAQ.map(([q, a]) => (
                        <details key={q} className="py-3 group">
                            <summary className="cursor-pointer font-medium text-slate-800">{q}</summary>
                            <p className="text-slate-600 text-sm mt-2">{a}</p>
                        </details>
                    ))}
                </div>
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 p-6">
                <h2 className="text-xl font-semibold text-slate-900 mb-1">Reminders you will receive</h2>
                <p className="text-sm text-slate-500 mb-4">Preview of the messages sent by SMS or WhatsApp.</p>
                <div className="space-y-3">
                    {MESSAGES.map(([title, text]) => (
                        <div key={title} className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                            <p className="text-xs font-semibold text-emerald-800 mb-1">{title}</p>
                            <p className="text-sm text-slate-700">{text}</p>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}