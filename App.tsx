import type {
  ButtonHTMLAttributes,
  ChangeEvent,
  FormEvent,
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from "react";
import { useEffect, useMemo, useState } from "react";

type PaymentReviewStatus = "Pending" | "Approved" | "Rejected";
type BillStatus = "Paid" | "Unpaid" | "Pending" | "Rejected";

type Customer = {
  id: string;
  accountNumber: string;
  username: string;
  password: string;
  name: string;
  balance: number;
  dueDate: string;
  createdAt: string;
};

type Payment = {
  id: string;
  customerId: string;
  amount: number;
  referenceNumber: string;
  screenshot?: string;
  dateSubmitted: string;
  status: PaymentReviewStatus;
  reviewedAt?: string;
};

type BusinessSettings = {
  businessName: string;
  gcashNumber: string;
  gcashAccountName: string;
  gcashQrImage: string;
  instructions: string;
};

type Store = {
  admin: {
    username: string;
    password: string;
  };
  settings: BusinessSettings;
  customers: Customer[];
  payments: Payment[];
};

type Session = { role: "guest" } | { role: "customer"; customerId: string } | { role: "admin" };

type AdminTab = "overview" | "customers" | "history" | "settings";
type Portal = "customer" | "admin";

const STORAGE_KEY = "isp-billing-payment-approval-demo";

const defaultQrImage = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="420" height="420" viewBox="0 0 420 420">
  <rect width="420" height="420" rx="36" fill="#ffffff"/>
  <rect x="22" y="22" width="376" height="376" rx="28" fill="#0f172a"/>
  <g fill="#ffffff">
    <rect x="48" y="48" width="92" height="92" rx="10"/>
    <rect x="62" y="62" width="64" height="64" rx="6" fill="#0f172a"/>
    <rect x="78" y="78" width="32" height="32" rx="4"/>
    <rect x="280" y="48" width="92" height="92" rx="10"/>
    <rect x="294" y="62" width="64" height="64" rx="6" fill="#0f172a"/>
    <rect x="310" y="78" width="32" height="32" rx="4"/>
    <rect x="48" y="280" width="92" height="92" rx="10"/>
    <rect x="62" y="294" width="64" height="64" rx="6" fill="#0f172a"/>
    <rect x="78" y="310" width="32" height="32" rx="4"/>
    <rect x="176" y="52" width="18" height="18" rx="3"/>
    <rect x="212" y="52" width="18" height="18" rx="3"/>
    <rect x="230" y="70" width="18" height="18" rx="3"/>
    <rect x="176" y="88" width="18" height="18" rx="3"/>
    <rect x="194" y="106" width="18" height="18" rx="3"/>
    <rect x="212" y="124" width="18" height="18" rx="3"/>
    <rect x="248" y="106" width="18" height="18" rx="3"/>
    <rect x="176" y="176" width="18" height="18" rx="3"/>
    <rect x="194" y="194" width="18" height="18" rx="3"/>
    <rect x="230" y="176" width="18" height="18" rx="3"/>
    <rect x="248" y="194" width="18" height="18" rx="3"/>
    <rect x="266" y="212" width="18" height="18" rx="3"/>
    <rect x="176" y="230" width="18" height="18" rx="3"/>
    <rect x="212" y="230" width="18" height="18" rx="3"/>
    <rect x="248" y="248" width="18" height="18" rx="3"/>
    <rect x="284" y="176" width="18" height="18" rx="3"/>
    <rect x="302" y="194" width="18" height="18" rx="3"/>
    <rect x="320" y="212" width="18" height="18" rx="3"/>
    <rect x="176" y="302" width="18" height="18" rx="3"/>
    <rect x="194" y="320" width="18" height="18" rx="3"/>
    <rect x="230" y="302" width="18" height="18" rx="3"/>
    <rect x="248" y="320" width="18" height="18" rx="3"/>
    <rect x="284" y="284" width="18" height="18" rx="3"/>
    <rect x="302" y="302" width="18" height="18" rx="3"/>
    <rect x="320" y="320" width="18" height="18" rx="3"/>
    <rect x="338" y="284" width="18" height="18" rx="3"/>
    <rect x="338" y="338" width="18" height="18" rx="3"/>
  </g>
  <text x="210" y="398" font-family="Arial, sans-serif" font-size="20" text-anchor="middle" fill="#ffffff">Upload your real GCash QR in Admin Settings</text>
</svg>
`)}`;

const seedStore: Store = {
  admin: {
    username: "admin",
    password: "admin123",
  },
  settings: {
    businessName: "EMON IT SOLUTIONS - ISP Billing",
    gcashNumber: "0917-123-4567",
    gcashAccountName: "EMON IT SOLUTIONS Payments",
    gcashQrImage: defaultQrImage,
    instructions:
      "Send payment to this GCash number, then enter your reference number below. Screenshot upload is optional but recommended for faster approval.",
  },
  customers: [
    {
      id: "cust-1",
      accountNumber: "1001001",
      username: "juan.delacruz",
      password: "client123",
      name: "Juan Dela Cruz",
      balance: 1200,
      dueDate: "2026-03-15",
      createdAt: "2026-01-05T08:30:00.000Z",
    },
    {
      id: "cust-2",
      accountNumber: "1001002",
      username: "maria.santos",
      password: "client123",
      name: "Maria Santos",
      balance: 0,
      dueDate: "2026-03-12",
      createdAt: "2026-01-10T09:15:00.000Z",
    },
    {
      id: "cust-3",
      accountNumber: "1001003",
      username: "pedro.reyes",
      password: "client123",
      name: "Pedro Reyes",
      balance: 850,
      dueDate: "2026-03-18",
      createdAt: "2026-01-12T10:00:00.000Z",
    },
  ],
  payments: [
    {
      id: "pay-1",
      customerId: "cust-2",
      amount: 1500,
      referenceNumber: "GCASH-2403001",
      dateSubmitted: "2026-03-01T13:00:00.000Z",
      status: "Approved",
      reviewedAt: "2026-03-01T16:00:00.000Z",
    },
    {
      id: "pay-2",
      customerId: "cust-3",
      amount: 400,
      referenceNumber: "GCASH-2403002",
      dateSubmitted: "2026-03-03T08:20:00.000Z",
      status: "Rejected",
      reviewedAt: "2026-03-03T09:00:00.000Z",
    },
    {
      id: "pay-3",
      customerId: "cust-1",
      amount: 600,
      referenceNumber: "GCASH-2403003",
      dateSubmitted: "2026-03-05T11:40:00.000Z",
      status: "Pending",
    },
  ],
};

function loadStore(): Store {
  if (typeof window === "undefined") {
    return seedStore;
  }

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return seedStore;
    }

    return { ...seedStore, ...JSON.parse(saved) } as Store;
  } catch {
    return seedStore;
  }
}

function money(value: number) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: value.includes("T") ? "numeric" : undefined,
    minute: value.includes("T") ? "2-digit" : undefined,
  }).format(new Date(value));
}

function sortPayments(payments: Payment[]) {
  return [...payments].sort(
    (a, b) => new Date(b.dateSubmitted).getTime() - new Date(a.dateSubmitted).getTime(),
  );
}

function getCustomerPayments(customerId: string, payments: Payment[]) {
  return sortPayments(payments.filter((payment) => payment.customerId === customerId));
}

function getLatestPayment(customerId: string, payments: Payment[]) {
  return getCustomerPayments(customerId, payments)[0];
}

function getBillStatus(customer: Customer, payments: Payment[]): BillStatus {
  const latestPayment = getLatestPayment(customer.id, payments);

  if (latestPayment?.status === "Pending") {
    return "Pending";
  }

  if (latestPayment?.status === "Rejected") {
    return "Rejected";
  }

  if (customer.balance <= 0) {
    return "Paid";
  }

  return "Unpaid";
}

function readImageAsDataUrl(file: File, onDone: (value: string) => void) {
  const reader = new FileReader();
  reader.onload = () => onDone(String(reader.result ?? ""));
  reader.readAsDataURL(file);
}

function statusClasses(status: string) {
  if (status === "Paid" || status === "Approved") {
    return "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30";
  }

  if (status === "Pending") {
    return "bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/30";
  }

  if (status === "Rejected") {
    return "bg-rose-500/15 text-rose-200 ring-1 ring-rose-400/30";
  }

  return "bg-slate-500/15 text-slate-200 ring-1 ring-slate-400/30";
}

function SectionCard({
  title,
  subtitle,
  children,
  action,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-slate-950/30 backdrop-blur">
      <div className="mb-5 flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">{title}</h2>
          {subtitle ? <p className="mt-1 text-sm text-slate-300">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-slate-200">{label}</span>
      {children}
    </label>
  );
}

function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-sky-400 focus:ring-2 focus:ring-sky-400/30 ${props.className ?? ""}`}
    />
  );
}

function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-sky-400 focus:ring-2 focus:ring-sky-400/30 ${props.className ?? ""}`}
    />
  );
}

function PrimaryButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center rounded-2xl bg-sky-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  );
}

function SecondaryButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  );
}

function Badge({ label }: { label: string }) {
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusClasses(label)}`}>{label}</span>;
}

export function App() {
  const [store, setStore] = useState<Store>(() => loadStore());
  const [session, setSession] = useState<Session>({ role: "guest" });
  const [portal, setPortal] = useState<Portal>("customer");
  const [adminTab, setAdminTab] = useState<AdminTab>("overview");

  const [customerLogin, setCustomerLogin] = useState({ identifier: "", password: "" });
  const [adminLogin, setAdminLogin] = useState({ username: "admin", password: "admin123" });
  const [loginMessage, setLoginMessage] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [adminMessage, setAdminMessage] = useState("");

  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    referenceNumber: "",
    screenshot: "",
  });

  const [newCustomerForm, setNewCustomerForm] = useState({
    name: "",
    accountNumber: "",
    username: "",
    password: "",
    balance: "",
    dueDate: "",
  });

  const [settingsForm, setSettingsForm] = useState<BusinessSettings>(store.settings);
  const [editingBalances, setEditingBalances] = useState<Record<string, string>>({});

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }, [store]);

  useEffect(() => {
    setSettingsForm(store.settings);
  }, [store.settings]);

  const currentCustomer = useMemo(
    () =>
      session.role === "customer"
        ? store.customers.find((customer) => customer.id === session.customerId) ?? null
        : null,
    [session, store.customers],
  );

  const currentCustomerPayments = useMemo(
    () => (currentCustomer ? getCustomerPayments(currentCustomer.id, store.payments) : []),
    [currentCustomer, store.payments],
  );

  const latestCustomerPayment = currentCustomerPayments[0];
  const pendingPayments = useMemo(
    () => sortPayments(store.payments.filter((payment) => payment.status === "Pending")),
    [store.payments],
  );
  const approvedPaymentsTotal = useMemo(
    () => store.payments.filter((payment) => payment.status === "Approved").reduce((sum, payment) => sum + payment.amount, 0),
    [store.payments],
  );

  function handleCustomerLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const identifier = customerLogin.identifier.trim().toLowerCase();
    const customer = store.customers.find(
      (item) =>
        (item.accountNumber.toLowerCase() === identifier || item.username.toLowerCase() === identifier) &&
        item.password === customerLogin.password,
    );

    if (!customer) {
      setLoginMessage("Invalid customer account number/username or password.");
      return;
    }

    setLoginMessage("");
    setPaymentMessage("");
    setPortal("customer");
    setSession({ role: "customer", customerId: customer.id });
  }

  function handleAdminLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (adminLogin.username === store.admin.username && adminLogin.password === store.admin.password) {
      setLoginMessage("");
      setAdminMessage("");
      setPortal("admin");
      setAdminTab("overview");
      setSession({ role: "admin" });
      return;
    }

    setLoginMessage("Invalid admin username or password.");
  }

  function handleLogout() {
    setSession({ role: "guest" });
    setLoginMessage("");
    setPaymentMessage("");
    setAdminMessage("");
  }

  function handlePaymentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!currentCustomer) {
      return;
    }

    const amount = Number(paymentForm.amount);
    if (!amount || amount <= 0) {
      setPaymentMessage("Please enter a valid payment amount.");
      return;
    }

    if (!paymentForm.referenceNumber.trim()) {
      setPaymentMessage("Please enter your GCash reference number.");
      return;
    }

    const newPayment: Payment = {
      id: `payment-${Date.now()}`,
      customerId: currentCustomer.id,
      amount,
      referenceNumber: paymentForm.referenceNumber.trim(),
      screenshot: paymentForm.screenshot || undefined,
      dateSubmitted: new Date().toISOString(),
      status: "Pending",
    };

    setStore((previous) => ({
      ...previous,
      payments: [newPayment, ...previous.payments],
    }));

    setPaymentForm({ amount: "", referenceNumber: "", screenshot: "" });
    setPaymentMessage("Payment submitted successfully. Status is now Pending Approval.");
  }

  function updatePaymentStatus(paymentId: string, status: "Approved" | "Rejected") {
    setStore((previous) => {
      const payment = previous.payments.find((item) => item.id === paymentId);
      if (!payment || payment.status !== "Pending") {
        return previous;
      }

      const updatedPayments = previous.payments.map((item) =>
        item.id === paymentId
          ? {
              ...item,
              status,
              reviewedAt: new Date().toISOString(),
            }
          : item,
      );

      const updatedCustomers =
        status === "Approved"
          ? previous.customers.map((customer) =>
              customer.id === payment.customerId
                ? { ...customer, balance: Math.max(0, customer.balance - payment.amount) }
                : customer,
            )
          : previous.customers;

      return {
        ...previous,
        customers: updatedCustomers,
        payments: updatedPayments,
      };
    });

    setAdminMessage(status === "Approved" ? "Payment approved successfully." : "Payment rejected successfully.");
  }

  function handleAddCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const balance = Number(newCustomerForm.balance);
    if (
      !newCustomerForm.name.trim() ||
      !newCustomerForm.accountNumber.trim() ||
      !newCustomerForm.username.trim() ||
      !newCustomerForm.password.trim() ||
      !newCustomerForm.dueDate
    ) {
      setAdminMessage("Please complete all required new customer fields.");
      return;
    }

    if (store.customers.some((customer) => customer.accountNumber === newCustomerForm.accountNumber.trim())) {
      setAdminMessage("Account number already exists.");
      return;
    }

    if (store.customers.some((customer) => customer.username.toLowerCase() === newCustomerForm.username.trim().toLowerCase())) {
      setAdminMessage("Username already exists.");
      return;
    }

    const newCustomer: Customer = {
      id: `customer-${Date.now()}`,
      name: newCustomerForm.name.trim(),
      accountNumber: newCustomerForm.accountNumber.trim(),
      username: newCustomerForm.username.trim(),
      password: newCustomerForm.password,
      balance: Number.isFinite(balance) ? balance : 0,
      dueDate: newCustomerForm.dueDate,
      createdAt: new Date().toISOString(),
    };

    setStore((previous) => ({
      ...previous,
      customers: [newCustomer, ...previous.customers],
    }));

    setNewCustomerForm({
      name: "",
      accountNumber: "",
      username: "",
      password: "",
      balance: "",
      dueDate: "",
    });
    setAdminMessage("New customer added successfully.");
  }

  function handleSaveBalance(customerId: string) {
    const nextValue = Number(editingBalances[customerId]);

    if (!Number.isFinite(nextValue) || nextValue < 0) {
      setAdminMessage("Please enter a valid balance amount.");
      return;
    }

    setStore((previous) => ({
      ...previous,
      customers: previous.customers.map((customer) =>
        customer.id === customerId ? { ...customer, balance: nextValue } : customer,
      ),
    }));

    setAdminMessage("Customer balance updated.");
  }

  function handleDeleteCustomer(customerId: string) {
    if (window.confirm("Are you sure you want to delete this customer and all their payments? This action cannot be undone.")) {
      setStore((previous) => ({
        ...previous,
        customers: previous.customers.filter((customer) => customer.id !== customerId),
        payments: previous.payments.filter((payment) => payment.customerId !== customerId),
      }));
      setAdminMessage("Customer and their payments deleted successfully.");
    }
  }

  function handleSettingsSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStore((previous) => ({
      ...previous,
      settings: settingsForm,
    }));
    setAdminMessage("Business payment settings saved.");
  }

  function handleResetDemoData() {
    setStore(seedStore);
    setSettingsForm(seedStore.settings);
    setSession({ role: "guest" });
    setPortal("customer");
    setAdminMessage("Demo data has been reset.");
    setLoginMessage("");
    setPaymentMessage("");
  }

  const shellHeader = (
    <header className="mb-10 flex flex-col gap-6 rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-2xl shadow-slate-950/30 backdrop-blur lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-4 space-y-3">
        <img src="https://i.ibb.co/34sWzJv/emon-logo.png" alt="EMON IT SOLUTIONS Logo" className="h-16 w-auto" />
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-200">
            Local ISP Billing & Manual Payment Approval
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">EMON IT SOLUTIONS - ISP Billing</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
              A simple billing portal where customers can submit GCash payments and admins can approve or reject them manually.
            </p>
          </div>
        </div>
      </div>
    </header>
  );

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.18),_transparent_28%),linear-gradient(180deg,_#020617,_#0f172a)] text-slate-100">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {shellHeader}

        {session.role === "guest" ? (
          <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <SectionCard
              title={portal === "customer" ? "Customer Login" : "Admin Login"}
              subtitle={
                portal === "customer"
                  ? "Customers can log in using account number or username and password."
                  : "Admin can review pending payments, manage customers, and update billing settings."
              }
              action={
                <div className="inline-flex rounded-2xl border border-white/10 bg-slate-950/50 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPortal("customer");
                      setLoginMessage("");
                    }}
                    className={`rounded-xl px-4 py-2 text-sm font-medium ${
                      portal === "customer" ? "bg-sky-500 text-slate-950" : "text-slate-300"
                    }`}
                  >
                    Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPortal("admin");
                      setLoginMessage("");
                    }}
                    className={`rounded-xl px-4 py-2 text-sm font-medium ${
                      portal === "admin" ? "bg-sky-500 text-slate-950" : "text-slate-300"
                    }`}
                  >
                    Admin
                  </button>
                </div>
              }
            >
              {portal === "customer" ? (
                <form className="space-y-4" onSubmit={handleCustomerLogin}>
                  <Field label="Account Number or Username">
                    <TextInput
                      placeholder="Enter account number or username"
                      value={customerLogin.identifier}
                      onChange={(event) => setCustomerLogin((previous) => ({ ...previous, identifier: event.target.value }))}
                    />
                  </Field>
                  <Field label="Password">
                    <TextInput
                      type="password"
                      placeholder="Enter password"
                      value={customerLogin.password}
                      onChange={(event) => setCustomerLogin((previous) => ({ ...previous, password: event.target.value }))}
                    />
                  </Field>
                  {loginMessage ? <p className="text-sm text-rose-300">{loginMessage}</p> : null}
                  <PrimaryButton type="submit" className="w-full">
                    Login as Customer
                  </PrimaryButton>
                </form>
              ) : (
                <form className="space-y-4" onSubmit={handleAdminLogin}>
                  <Field label="Admin Username">
                    <TextInput
                      placeholder="Enter admin username"
                      value={adminLogin.username}
                      onChange={(event) => setAdminLogin((previous) => ({ ...previous, username: event.target.value }))}
                    />
                  </Field>
                  <Field label="Admin Password">
                    <TextInput
                      type="password"
                      placeholder="Enter admin password"
                      value={adminLogin.password}
                      onChange={(event) => setAdminLogin((previous) => ({ ...previous, password: event.target.value }))}
                    />
                  </Field>
                  {loginMessage ? <p className="text-sm text-rose-300">{loginMessage}</p> : null}
                  <PrimaryButton type="submit" className="w-full">
                    Login as Admin
                  </PrimaryButton>
                </form>
              )}
            </SectionCard>

            <div className="grid gap-6">
              <SectionCard title="Included Features" subtitle="Everything runs in a single React app and persists locally in the browser.">
                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    "Customer account summary with balance, due date, and payment status",
                    "GCash payment submission form with reference number and screenshot upload",
                    "Admin pending approval dashboard with approve/reject actions",
                    "Customer list management with add customer and edit balance",
                    "Payment history views for both admin and customer",
                    "Editable business GCash number and QR image in admin settings",
                  ].map((item) => (
                    <div key={item} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-sm leading-6 text-slate-300">
                      {item}
                    </div>
                  ))}
                </div>
              </SectionCard>

              <SectionCard title="How this demo works" subtitle="This version is frontend-only so you can preview the full workflow immediately.">
                <div className="space-y-3 text-sm leading-6 text-slate-300">
                  <p>
                    Customer payment submissions are stored in browser local storage. Admin approvals instantly update payment history and reduce customer balances.
                  </p>
                  <p>
                    For a real production version, connect this interface to a Node.js/Express backend with SQLite or MySQL, then deploy the frontend and backend together.
                  </p>
                </div>
              </SectionCard>

              <SectionCard title="Setup, Code Structure, and Deployment Guide" subtitle="Step-by-step instructions requested for local use and future deployment.">
                <div className="grid gap-4 text-sm leading-6 text-slate-300">
                  <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                    <p className="font-semibold text-white">1. Local setup</p>
                    <ol className="mt-2 list-decimal space-y-1 pl-5">
                      <li>Install Node.js 18 or newer.</li>
                      <li>Open the project folder in a terminal.</li>
                      <li>Run <span className="rounded bg-white/10 px-2 py-1 text-xs text-sky-200">npm install</span>.</li>
                      <li>Run <span className="rounded bg-white/10 px-2 py-1 text-xs text-sky-200">npm run dev</span>.</li>
                      <li>Open the local Vite URL shown in your terminal.</li>
                    </ol>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                    <p className="font-semibold text-white">2. Project files</p>
                    <ul className="mt-2 space-y-1">
                      <li><span className="text-white">src/App.tsx</span> – main website UI and app logic</li>
                      <li><span className="text-white">src/main.tsx</span> – React app bootstrap</li>
                      <li><span className="text-white">src/index.css</span> – Tailwind import</li>
                      <li><span className="text-white">index.html</span> – page shell and browser tab title</li>
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                    <p className="font-semibold text-white">3. Free/simple deployment</p>
                    <ul className="mt-2 space-y-1">
                      <li>Build the site with <span className="rounded bg-white/10 px-2 py-1 text-xs text-sky-200">npm run build</span>.</li>
                      <li>Upload the generated <span className="text-white">dist</span> folder to Netlify, Vercel, or GitHub Pages.</li>
                      <li>For production with real users, connect this frontend to a backend API and database before deployment.</li>
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-amber-400/20 bg-amber-500/10 p-4 text-amber-100">
                    Important: This demo stores data only in the browser, so it is ideal for preview, mockup, and local business workflow testing.
                  </div>
                </div>
              </SectionCard>
            </div>
          </div>
        ) : null}

        {session.role === "customer" && currentCustomer ? (
          <div className="space-y-6">
            <div className="flex flex-col gap-4 rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-2xl shadow-slate-950/30 backdrop-blur lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm text-slate-300">Logged in as customer</p>
                <h2 className="text-2xl font-semibold text-white">Welcome, {currentCustomer.name}</h2>
                <p className="mt-1 text-sm text-slate-300">Account #{currentCustomer.accountNumber}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <SecondaryButton type="button" onClick={() => setPortal("customer")}>
                  Customer Portal
                </SecondaryButton>
                <SecondaryButton type="button" onClick={handleLogout}>
                  Logout
                </SecondaryButton>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm text-slate-300">Account Name</p>
                <p className="mt-2 text-lg font-semibold text-white">{currentCustomer.name}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm text-slate-300">Current Balance</p>
                <p className="mt-2 text-lg font-semibold text-white">{money(currentCustomer.balance)}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm text-slate-300">Due Date</p>
                <p className="mt-2 text-lg font-semibold text-white">{formatDate(currentCustomer.dueDate)}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm text-slate-300">Payment Status</p>
                <div className="mt-2">
                  <Badge label={getBillStatus(currentCustomer, store.payments)} />
                </div>
              </div>
            </div>

            {latestCustomerPayment?.status === "Approved" ? (
              <div className="rounded-3xl border border-emerald-400/30 bg-emerald-500/10 p-5 text-sm text-emerald-100">
                Payment Approved: Your latest submitted payment was approved on {latestCustomerPayment.reviewedAt ? formatDate(latestCustomerPayment.reviewedAt) : "recently"}.
              </div>
            ) : null}

            {latestCustomerPayment?.status === "Rejected" ? (
              <div className="rounded-3xl border border-rose-400/30 bg-rose-500/10 p-5 text-sm text-rose-100">
                Payment Rejected: Please review your payment details and resubmit the correct payment information.
              </div>
            ) : null}

            {latestCustomerPayment?.status === "Pending" ? (
              <div className="rounded-3xl border border-amber-400/30 bg-amber-500/10 p-5 text-sm text-amber-100">
                Pending Approval: Your latest payment is waiting for admin review.
              </div>
            ) : null}

            <div className="grid gap-6 xl:grid-cols-[1fr_1.05fr]">
              <SectionCard title="Pay Now" subtitle="Manual GCash payment instructions for customers.">
                <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
                  <div className="rounded-3xl border border-white/10 bg-slate-950/40 p-4">
                    <img
                      src={store.settings.gcashQrImage}
                      alt="GCash QR code"
                      className="aspect-square w-full rounded-2xl object-cover"
                    />
                  </div>
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                      <p className="text-sm text-slate-300">GCash Number</p>
                      <p className="mt-2 text-2xl font-semibold text-white">{store.settings.gcashNumber}</p>
                      <p className="mt-1 text-sm text-slate-400">Account Name: {store.settings.gcashAccountName}</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-sm leading-6 text-slate-300">
                      {store.settings.instructions}
                    </div>
                  </div>
                </div>
              </SectionCard>

              <SectionCard title="Submit Payment" subtitle="After sending payment, enter the details below for approval.">
                <form className="space-y-4" onSubmit={handlePaymentSubmit}>
                  <Field label="Amount Paid">
                    <TextInput
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Enter amount paid"
                      value={paymentForm.amount}
                      onChange={(event) => setPaymentForm((previous) => ({ ...previous, amount: event.target.value }))}
                    />
                  </Field>
                  <Field label="GCash Reference Number">
                    <TextInput
                      placeholder="Enter your reference number"
                      value={paymentForm.referenceNumber}
                      onChange={(event) => setPaymentForm((previous) => ({ ...previous, referenceNumber: event.target.value }))}
                    />
                  </Field>
                  <Field label="Upload Screenshot (optional but recommended)">
                    <input
                      type="file"
                      accept="image/*"
                      className="block w-full rounded-2xl border border-dashed border-white/15 bg-slate-950/30 px-4 py-3 text-sm text-slate-300 file:mr-4 file:rounded-xl file:border-0 file:bg-sky-500 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-slate-950"
                      onChange={(event: ChangeEvent<HTMLInputElement>) => {
                        const file = event.target.files?.[0];
                        if (!file) {
                          setPaymentForm((previous) => ({ ...previous, screenshot: "" }));
                          return;
                        }
                        readImageAsDataUrl(file, (image) => setPaymentForm((previous) => ({ ...previous, screenshot: image })));
                      }}
                    />
                  </Field>

                  {paymentForm.screenshot ? (
                    <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                      <p className="mb-3 text-sm text-slate-300">Screenshot Preview</p>
                      <img src={paymentForm.screenshot} alt="Payment screenshot preview" className="max-h-56 rounded-2xl object-contain" />
                    </div>
                  ) : null}

                  {paymentMessage ? <p className="text-sm text-sky-200">{paymentMessage}</p> : null}

                  <PrimaryButton type="submit" className="w-full">
                    Submit for Pending Approval
                  </PrimaryButton>
                </form>
              </SectionCard>
            </div>

            <SectionCard title="Payment History" subtitle="Your previous and current payment submissions.">
              <div className="grid gap-4">
                {currentCustomerPayments.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 bg-slate-950/30 p-5 text-sm text-slate-400">
                    No payment history yet.
                  </div>
                ) : (
                  currentCustomerPayments.map((payment) => (
                    <div key={payment.id} className="grid gap-4 rounded-3xl border border-white/10 bg-slate-950/35 p-5 lg:grid-cols-[1.2fr_1fr_auto] lg:items-center">
                      <div className="space-y-2">
                        <p className="text-base font-semibold text-white">{money(payment.amount)}</p>
                        <p className="text-sm text-slate-300">Reference: {payment.referenceNumber}</p>
                        <p className="text-sm text-slate-400">Submitted: {formatDate(payment.dateSubmitted)}</p>
                        {payment.reviewedAt ? <p className="text-sm text-slate-400">Reviewed: {formatDate(payment.reviewedAt)}</p> : null}
                      </div>
                      <div>
                        <Badge label={payment.status} />
                      </div>
                      <div className="justify-self-start lg:justify-self-end">
                        {payment.screenshot ? (
                          <a
                            href={payment.screenshot}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex rounded-2xl border border-white/10 px-4 py-2 text-sm text-white hover:bg-white/10"
                          >
                            View Screenshot
                          </a>
                        ) : (
                          <span className="text-sm text-slate-500">No screenshot</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </SectionCard>
          </div>
        ) : null}

        {session.role === "admin" ? (
          <div className="space-y-6">
            <div className="flex flex-col gap-4 rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-2xl shadow-slate-950/30 backdrop-blur lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm text-slate-300">Logged in as administrator</p>
                <h2 className="text-2xl font-semibold text-white">Admin Billing Dashboard</h2>
                <p className="mt-1 text-sm text-slate-300">Review payments, manage customers, and update your GCash collection settings.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <SecondaryButton type="button" onClick={() => setPortal("admin")}>
                  Admin Portal
                </SecondaryButton>
                <SecondaryButton type="button" onClick={handleLogout}>
                  Logout
                </SecondaryButton>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm text-slate-300">Total Customers</p>
                <p className="mt-2 text-3xl font-semibold text-white">{store.customers.length}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm text-slate-300">Pending Approvals</p>
                <p className="mt-2 text-3xl font-semibold text-white">{pendingPayments.length}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm text-slate-300">Approved Collections</p>
                <p className="mt-2 text-3xl font-semibold text-white">{money(approvedPaymentsTotal)}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm text-slate-300">Outstanding Balance</p>
                <p className="mt-2 text-3xl font-semibold text-white">{money(store.customers.reduce((sum, customer) => sum + customer.balance, 0))}</p>
              </div>
            </div>

            {adminTab === "overview" ? (
              <SectionCard title="Monthly Income Summary" subtitle="Total approved payments grouped by month.">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {(() => {
                    const monthlyIncome: Record<string, { total: number; count: number }> = {};
                    store.payments.forEach((payment) => {
                      if (payment.status === "Approved") {
                        const date = new Date(payment.dateSubmitted);
                        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                        if (!monthlyIncome[monthKey]) {
                          monthlyIncome[monthKey] = { total: 0, count: 0 };
                        }
                        monthlyIncome[monthKey].total += payment.amount;
                        monthlyIncome[monthKey].count += 1;
                      }
                    });

                    return Object.entries(monthlyIncome)
                      .sort((a, b) => b[0].localeCompare(a[0]))
                      .map(([key, data]) => {
                        const [year, month] = key.split('-');
                        const date = new Date(Number(year), Number(month) - 1);
                        const monthName = date.toLocaleDateString('en-PH', { month: 'long' });
                        return (
                          <div key={key} className="rounded-3xl border border-white/10 bg-white/5 p-5">
                            <p className="text-sm text-slate-300">{monthName} {year}</p>
                            <p className="mt-2 text-2xl font-semibold text-white">{money(data.total)}</p>
                            <p className="mt-1 text-sm text-slate-300">{data.count} payment{data.count !== 1 ? 's' : ''}</p>
                          </div>
                        );
                      });
                  })()}
                </div>
              </SectionCard>
            ) : null}

            <div className="flex flex-wrap gap-3">
              {[
                { key: "overview", label: "Pending Payments" },
                { key: "customers", label: "Customers" },
                { key: "history", label: "Payment History" },
                { key: "settings", label: "Settings" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setAdminTab(tab.key as AdminTab)}
                  className={`rounded-2xl px-4 py-3 text-sm font-medium transition ${
                    adminTab === tab.key ? "bg-sky-500 text-slate-950" : "border border-white/10 bg-white/5 text-white hover:bg-white/10"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {adminMessage ? <div className="rounded-3xl border border-sky-400/20 bg-sky-500/10 p-4 text-sm text-sky-100">{adminMessage}</div> : null}

            {adminTab === "overview" ? (
              <SectionCard title="Pending Payment Approvals" subtitle="Approve to reduce the customer's balance. Reject to ask the customer to resubmit.">
                <div className="grid gap-4">
                  {pendingPayments.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-white/15 bg-slate-950/30 p-5 text-sm text-slate-400">
                      No pending payments right now.
                    </div>
                  ) : (
                    pendingPayments.map((payment) => {
                      const customer = store.customers.find((item) => item.id === payment.customerId);
                      if (!customer) {
                        return null;
                      }

                      return (
                        <div key={payment.id} className="grid gap-4 rounded-3xl border border-white/10 bg-slate-950/35 p-5 xl:grid-cols-[1.2fr_1fr_220px] xl:items-center">
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-3">
                              <p className="text-lg font-semibold text-white">{customer.name}</p>
                              <Badge label={payment.status} />
                            </div>
                            <p className="text-sm text-slate-300">Account #: {customer.accountNumber}</p>
                            <p className="text-sm text-slate-300">Amount Paid: {money(payment.amount)}</p>
                            <p className="text-sm text-slate-300">Reference #: {payment.referenceNumber}</p>
                            <p className="text-sm text-slate-400">Date Submitted: {formatDate(payment.dateSubmitted)}</p>
                            <p className="text-sm text-slate-400">Current Balance: {money(customer.balance)}</p>
                          </div>

                          <div className="space-y-3">
                            {payment.screenshot ? (
                              <a
                                href={payment.screenshot}
                                target="_blank"
                                rel="noreferrer"
                                className="flex min-h-36 items-center justify-center rounded-3xl border border-white/10 bg-slate-900/60 p-3 hover:bg-white/10"
                              >
                                <img src={payment.screenshot} alt="Submitted payment screenshot" className="max-h-32 rounded-2xl object-contain" />
                              </a>
                            ) : (
                              <div className="flex min-h-36 items-center justify-center rounded-3xl border border-dashed border-white/15 bg-slate-950/30 p-4 text-sm text-slate-500">
                                No screenshot uploaded
                              </div>
                            )}
                          </div>

                          <div className="grid gap-3">
                            <PrimaryButton type="button" onClick={() => updatePaymentStatus(payment.id, "Approved")}>
                              Approve Payment
                            </PrimaryButton>
                            <SecondaryButton type="button" onClick={() => updatePaymentStatus(payment.id, "Rejected")} className="border-rose-400/30 text-rose-100 hover:bg-rose-500/10">
                              Reject Payment
                            </SecondaryButton>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </SectionCard>
            ) : null}

            {adminTab === "customers" ? (
              <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
                <SectionCard title="Add New Customer" subtitle="Create a customer account for billing portal access.">
                  <form className="grid gap-4" onSubmit={handleAddCustomer}>
                    <Field label="Customer Name">
                      <TextInput
                        placeholder="Enter full name"
                        value={newCustomerForm.name}
                        onChange={(event) => setNewCustomerForm((previous) => ({ ...previous, name: event.target.value }))}
                      />
                    </Field>
                    <Field label="Account Number">
                      <TextInput
                        placeholder="Enter unique account number"
                        value={newCustomerForm.accountNumber}
                        onChange={(event) => setNewCustomerForm((previous) => ({ ...previous, accountNumber: event.target.value }))}
                      />
                    </Field>
                    <Field label="Username">
                      <TextInput
                        placeholder="Enter username"
                        value={newCustomerForm.username}
                        onChange={(event) => setNewCustomerForm((previous) => ({ ...previous, username: event.target.value }))}
                      />
                    </Field>
                    <Field label="Password">
                      <TextInput
                        placeholder="Set password"
                        value={newCustomerForm.password}
                        onChange={(event) => setNewCustomerForm((previous) => ({ ...previous, password: event.target.value }))}
                      />
                    </Field>
                    <Field label="Starting Balance">
                      <TextInput
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={newCustomerForm.balance}
                        onChange={(event) => setNewCustomerForm((previous) => ({ ...previous, balance: event.target.value }))}
                      />
                    </Field>
                    <Field label="Due Date">
                      <TextInput
                        type="date"
                        value={newCustomerForm.dueDate}
                        onChange={(event) => setNewCustomerForm((previous) => ({ ...previous, dueDate: event.target.value }))}
                      />
                    </Field>
                    <PrimaryButton type="submit" className="w-full">
                      Add Customer
                    </PrimaryButton>
                  </form>
                </SectionCard>

                <SectionCard title="Customer List" subtitle="View balances, latest status, and payment history summary for every customer.">
                  <div className="grid gap-4">
                    {store.customers.map((customer) => {
                      const customerPayments = getCustomerPayments(customer.id, store.payments);
                      const latestPayment = customerPayments[0];
                      const currentBalanceText = editingBalances[customer.id] ?? String(customer.balance);

                      return (
                        <div key={customer.id} className="rounded-3xl border border-white/10 bg-slate-950/35 p-5">
                          <div className="flex flex-col gap-4 border-b border-white/10 pb-4 lg:flex-row lg:items-start lg:justify-between">
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-3">
                                <h3 className="text-lg font-semibold text-white">{customer.name}</h3>
                                <Badge label={getBillStatus(customer, store.payments)} />
                              </div>
                              <p className="text-sm text-slate-300">Account #: {customer.accountNumber}</p>
                              <p className="text-sm text-slate-300">Username: {customer.username}</p>
                              <p className="text-sm text-slate-400">Due Date: {formatDate(customer.dueDate)}</p>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-[180px_auto] sm:items-end">
                              <Field label="Edit Balance">
                                <TextInput
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={currentBalanceText}
                                  onChange={(event) =>
                                    setEditingBalances((previous) => ({
                                      ...previous,
                                      [customer.id]: event.target.value,
                                    }))
                                  }
                                />
                              </Field>
                              <div className="flex gap-3">
                                <PrimaryButton type="button" onClick={() => handleSaveBalance(customer.id)}>
                                  Save Balance
                                </PrimaryButton>
                                <SecondaryButton type="button" onClick={() => handleDeleteCustomer(customer.id)} className="border-rose-400/30 text-rose-100 hover:bg-rose-500/10">
                                  Delete Customer
                                </SecondaryButton>
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 grid gap-3 md:grid-cols-3">
                            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                              <p className="text-sm text-slate-300">Current Balance</p>
                              <p className="mt-2 text-xl font-semibold text-white">{money(customer.balance)}</p>
                            </div>
                            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                              <p className="text-sm text-slate-300">Payments Submitted</p>
                              <p className="mt-2 text-xl font-semibold text-white">{customerPayments.length}</p>
                            </div>
                            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                              <p className="text-sm text-slate-300">Latest Payment</p>
                              <div className="mt-2">{latestPayment ? <Badge label={latestPayment.status} /> : <span className="text-sm text-slate-500">No payments</span>}</div>
                            </div>
                          </div>

                          <div className="mt-4">
                            <p className="mb-3 text-sm font-medium text-slate-200">Recent Payment History</p>
                            <div className="grid gap-3">
                              {customerPayments.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-white/15 bg-slate-950/30 p-4 text-sm text-slate-500">
                                  No payment records yet.
                                </div>
                              ) : (
                                customerPayments.slice(0, 3).map((payment) => (
                                  <div key={payment.id} className="grid gap-3 rounded-2xl border border-white/10 bg-slate-950/30 p-4 md:grid-cols-[1fr_auto] md:items-center">
                                    <div className="space-y-1">
                                      <p className="text-sm text-white">{money(payment.amount)} • Ref {payment.referenceNumber}</p>
                                      <p className="text-xs text-slate-400">Submitted {formatDate(payment.dateSubmitted)}</p>
                                    </div>
                                    <Badge label={payment.status} />
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </SectionCard>
              </div>
            ) : null}

            {adminTab === "history" ? (
              <SectionCard title="All Payment History" subtitle="Combined payment history for all customers.">
                <div className="grid gap-4">
                  {sortPayments(store.payments).map((payment) => {
                    const customer = store.customers.find((item) => item.id === payment.customerId);
                    if (!customer) {
                      return null;
                    }

                    return (
                      <div key={payment.id} className="grid gap-4 rounded-3xl border border-white/10 bg-slate-950/35 p-5 lg:grid-cols-[1fr_auto_auto] lg:items-center">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-3">
                            <p className="text-lg font-semibold text-white">{customer.name}</p>
                            <Badge label={payment.status} />
                          </div>
                          <p className="text-sm text-slate-300">Account #: {customer.accountNumber}</p>
                          <p className="text-sm text-slate-300">Amount: {money(payment.amount)}</p>
                          <p className="text-sm text-slate-300">Reference #: {payment.referenceNumber}</p>
                          <p className="text-sm text-slate-400">Submitted: {formatDate(payment.dateSubmitted)}</p>
                          {payment.reviewedAt ? <p className="text-sm text-slate-400">Reviewed: {formatDate(payment.reviewedAt)}</p> : null}
                        </div>
                        <div>
                          {payment.screenshot ? (
                            <a
                              href={payment.screenshot}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex rounded-2xl border border-white/10 px-4 py-2 text-sm text-white hover:bg-white/10"
                            >
                              Open Screenshot
                            </a>
                          ) : (
                            <span className="text-sm text-slate-500">No screenshot</span>
                          )}
                        </div>
                        <div className="text-sm text-slate-400">Balance now: {money(customer.balance)}</div>
                      </div>
                    );
                  })}
                </div>
              </SectionCard>
            ) : null}

            {adminTab === "settings" ? (
              <div className="grid gap-6 xl:grid-cols-[1fr_0.85fr]">
                <SectionCard title="Business Payment Settings" subtitle="Update your GCash number, QR image, and customer instructions.">
                  <form className="grid gap-4" onSubmit={handleSettingsSave}>
                    <Field label="Business Name">
                      <TextInput
                        value={settingsForm.businessName}
                        onChange={(event) => setSettingsForm((previous) => ({ ...previous, businessName: event.target.value }))}
                      />
                    </Field>
                    <Field label="GCash Number">
                      <TextInput
                        value={settingsForm.gcashNumber}
                        onChange={(event) => setSettingsForm((previous) => ({ ...previous, gcashNumber: event.target.value }))}
                      />
                    </Field>
                    <Field label="GCash Account Name">
                      <TextInput
                        value={settingsForm.gcashAccountName}
                        onChange={(event) => setSettingsForm((previous) => ({ ...previous, gcashAccountName: event.target.value }))}
                      />
                    </Field>
                    <Field label="Customer Instructions">
                      <TextArea
                        rows={4}
                        value={settingsForm.instructions}
                        onChange={(event) => setSettingsForm((previous) => ({ ...previous, instructions: event.target.value }))}
                      />
                    </Field>
                    <Field label="Upload GCash QR Image">
                      <input
                        type="file"
                        accept="image/*"
                        className="block w-full rounded-2xl border border-dashed border-white/15 bg-slate-950/30 px-4 py-3 text-sm text-slate-300 file:mr-4 file:rounded-xl file:border-0 file:bg-sky-500 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-slate-950"
                        onChange={(event: ChangeEvent<HTMLInputElement>) => {
                          const file = event.target.files?.[0];
                          if (!file) {
                            return;
                          }
                          readImageAsDataUrl(file, (image) => setSettingsForm((previous) => ({ ...previous, gcashQrImage: image })));
                        }}
                      />
                    </Field>
                    <div className="flex flex-wrap gap-3">
                      <PrimaryButton type="submit">Save Settings</PrimaryButton>
                      <SecondaryButton type="button" onClick={() => setSettingsForm(seedStore.settings)}>
                        Restore Default QR & Text
                      </SecondaryButton>
                    </div>
                  </form>
                </SectionCard>

                <div className="grid gap-6">
                  <SectionCard title="QR Preview" subtitle="This image is shown on the customer Pay Now section.">
                    <div className="rounded-3xl border border-white/10 bg-slate-950/40 p-4">
                      <img src={settingsForm.gcashQrImage} alt="Current GCash QR" className="aspect-square w-full rounded-2xl object-cover" />
                    </div>
                  </SectionCard>

                  <SectionCard title="Maintenance" subtitle="Useful for local demo testing and presentation resets.">
                    <div className="space-y-4 text-sm text-slate-300">
                      <p>Resetting demo data restores the default admin login, sample customers, payment history, and QR placeholder.</p>
                      <SecondaryButton type="button" onClick={handleResetDemoData} className="w-full border-amber-400/30 text-amber-100 hover:bg-amber-500/10">
                        Reset Demo Data
                      </SecondaryButton>
                    </div>
                  </SectionCard>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
