// SIMULATED demo data. Later this file is replaced by calls to the FastAPI backend.
export const FY = "2025-26";

export const mockProperties = [
    { property_id: "GP0001", owner_name: "Ramesh Gowda", ward: "Ward 1 - Hosahalli", property_type: "Residential", annual_tax: 1800, due_date: "2025-09-30", status: "due", penalty: 0 },
    { property_id: "GP0002", owner_name: "Lakshmi Naik", ward: "Ward 2 - Kereyur", property_type: "Residential", annual_tax: 2400, due_date: "2025-09-30", status: "overdue", penalty: 120 },
    { property_id: "GP0003", owner_name: "Manjunath Patil", ward: "Ward 3 - Basavanapura", property_type: "Residential", annual_tax: 1500, due_date: "2025-09-30", status: "paid", penalty: 0, paid_on: "2025-09-12", receipt_no: "RCPT-20250912" },
    { property_id: "GP0004", owner_name: "Shobha Hegde", ward: "Ward 4 - Doddakere", property_type: "Commercial", annual_tax: 5200, due_date: "2025-09-30", status: "due", penalty: 0 },
    { property_id: "GP0005", owner_name: "Nagaraj Shetty", ward: "Ward 5 - Sannakki", property_type: "Vacant plot", annual_tax: 700, due_date: "2025-09-30", status: "overdue", penalty: 35 },
];