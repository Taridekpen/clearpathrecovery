import { createContext, FormEvent, ReactNode, useContext, useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Activity, ArrowDownLeft, ArrowRight, Bell, BriefcaseBusiness, CheckCircle2, ChevronDown, CircleHelp,
  ClipboardList, Copy, FileCheck2, FileText, Headphones, Home, LockKeyhole, LogOut, Menu, MessageSquare,
  Plus, Search, Settings, ShieldCheck, UserRound, WalletCards, X,
} from "lucide-react";
import { api, messageFromError, RecoveryCase, User, WithdrawalRequest } from "./api";

type AuthValue = { user: User | null; setUser: (user: User | null) => void; logout: () => void; loading: boolean };
function useAuth(): AuthValue {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!localStorage.getItem("clearpath-token")) { setLoading(false); return; }
    api.get("/auth/me").then((r) => setUser(r.data.user)).catch(() => localStorage.removeItem("clearpath-token")).finally(() => setLoading(false));
  }, []);
  const logout = () => { localStorage.removeItem("clearpath-token"); setUser(null); };
  return { user, setUser, logout, loading };
}

function App() {
  const auth = useAuth();
  return <AuthContext.Provider value={auth}><Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<AuthPage kind="login" />} />
    <Route path="/register" element={<AuthPage kind="register" />} />
    <Route path="/forgot-password" element={<ResetPage />} />
    <Route path="/reset-password" element={<ResetPage reset />} />
    <Route path="/app/*" element={<PrivateArea />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></AuthContext.Provider>;
}

const AuthContext = createContext<AuthValue>({ user: null, setUser: () => undefined, logout: () => undefined, loading: true });
const useSession = () => useContext(AuthContext);

function Landing() {
  const [contactMessage, setContactMessage] = useState("");
  async function submitContact(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    try { await api.post("/contact", data); setContactMessage("Thank you. Your enquiry has been sent."); form.reset(); }
    catch (error) { setContactMessage(messageFromError(error)); }
  }
  return <div className="public-shell">
    <header className="public-nav">
      <a className="brand" href="#"><span className="brand-mark"><ShieldCheck size={19} /></span> clearpath</a>
      <nav className="desktop-nav"><a href="#services">Services</a><a href="#process">How it works</a><a href="#faq">FAQs</a><a href="#contact">Contact</a></nav>
      <div className="nav-actions"><Link className="text-button" to="/login">Sign in</Link><Link className="button button-small" to="/register">Create account</Link></div>
    </header>
    <main>
      <section className="hero">
        <div className="hero-copy"><span className="eyebrow"><span className="eyebrow-dot" /> CLEAR, HUMAN SUPPORT</span>
          <h1>Lost Funds? Let's Explore Your <em>Recovery Options.</em></h1>
          <p>Get clear guidance and a secure place to document what happened, organize evidence, and follow your assistance case.</p>
          <div className="hero-actions"><Link className="button" to="/register">Submit a Recovery Request <ArrowRight size={17} /></Link><Link className="button button-outline" to="/register">Create Account</Link></div>
          <p className="hero-note"><ShieldCheck size={15} /> Private case tracking. No recovery guarantees.</p>
        </div>
        <div className="hero-art"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
          <div className="hero-card"><div className="hero-card-head"><span className="icon-tile blue"><FileCheck2 size={20} /></span><span className="status-pill">Case received</span></div>
            <p className="small-muted">YOUR CASE OVERVIEW</p><h3>Support, with clarity.</h3><div className="mock-line"><span>Secure case tracking</span><CheckCircle2 size={16} /></div><div className="mock-line"><span>Transparent updates</span><CheckCircle2 size={16} /></div><div className="mock-line"><span>No guaranteed outcomes</span><CheckCircle2 size={16} /></div>
          </div><div className="float-chip"><span className="chip-check"><CheckCircle2 size={15} /></span><div><b>One step at a time</b><small>Support starts with your story</small></div></div>
        </div>
        <div className="hero-blob" />
      </section>
      <div className="trust-strip"><span>Designed for real people</span><i /><span>Clear updates</span><i /><span>Your information stays private</span><i /><span>Honest expectations</span></div>
      <section id="services" className="section"><div className="section-heading"><span className="eyebrow">HOW WE CAN HELP</span><h2>Support for a range of<br />financial loss situations.</h2><p>Share what happened. We'll help you organize the details and understand the next steps available to you.</p></div>
        <div className="service-grid">{[
          [WalletCards, "Cryptocurrency scams", "Document wallet transfers, exchange activity, and relevant communications."],
          [BriefcaseBusiness, "Investment fraud", "Organize records connected to suspicious or misleading investment offers."],
          [Activity, "Online scams", "Build a clear case record for marketplace, impersonation, and other online fraud."],
          [ArrowDownLeft, "Unauthorized transactions", "Record disputed payments and keep important details in one place."],
        ].map(([Icon, title, copy]: any) => <article className="service-card" key={title}><span className="icon-tile"><Icon size={20} /></span><h3>{title}</h3><p>{copy}</p><Link to="/register">Get started <ArrowRight size={14} /></Link></article>)}</div>
      </section>
      <section id="process" className="process-section"><div className="section-heading"><span className="eyebrow">A CLEARER WAY FORWARD</span><h2>How it works</h2><p>Simple steps to help you document your situation and keep track of assistance.</p></div>
        <div className="steps">{[
          ["01", "Tell us what happened", "Submit a confidential request with the information you have available."],
          ["02", "We review your details", "Our team reviews the information and may follow up for clarification."],
          ["03", "Track your case", "Use your dashboard to see case updates, messages, and any recorded recovery figures."],
        ].map(([num, title, copy]) => <div className="step" key={num}><span className="step-number">{num}</span><div><h3>{title}</h3><p>{copy}</p></div></div>)}</div>
      </section>
      <section className="why-section"><div><span className="eyebrow">WHY CLEARPATH</span><h2>Honest help.<br />No false promises.</h2><p>Financial fraud can be overwhelming. We focus on clear communication and practical help without promising an outcome nobody can guarantee.</p><Link className="button" to="/register">Start your case <ArrowRight size={16} /></Link></div><div className="why-points">
        <div><ShieldCheck /><span><b>Privacy-minded</b><small>Your case information is kept in a protected account.</small></span></div>
        <div><ClipboardList /><span><b>Organized case history</b><small>Keep documents, notes, and updates together.</small></span></div>
        <div><MessageSquare /><span><b>Human support</b><small>Ask questions and receive updates through your account.</small></span></div>
        <div><CircleHelp /><span><b>Realistic guidance</b><small>We explain your options without guaranteeing recovery.</small></span></div>
      </div></section>
      <section id="faq" className="section faq-section"><div className="section-heading"><span className="eyebrow">GOOD TO KNOW</span><h2>Frequently asked questions</h2></div><div className="faq-list">
        {[
          ["Can you guarantee I'll get my money back?", "No. Recovery is never guaranteed. Each situation is different and outcomes depend on factors outside our control. We provide assistance and case tracking, not a promise of recovery."],
          ["What information should I include?", "Share a clear description, approximate dates and amounts, and relevant transaction references. You can securely upload supporting documents after signing in."],
          ["Will you ever ask for my passwords or wallet keys?", "No. Never share banking passwords, one-time codes, wallet seed phrases, private keys, or remote access with us or anyone claiming they can recover funds."],
          ["Is there a fee to submit a request?", "There is no fee to create an account or submit an initial case request through this platform. Any future service terms must be clearly disclosed before you agree."],
          ["What should I do right now?", "Contact your bank, payment provider, exchange, or local law-enforcement / consumer-protection authority as soon as possible. Preserve your records and report the incident through official channels."],
        ].map(([q, a]) => <details key={q}><summary>{q}<ChevronDown size={18} /></summary><p>{a}</p></details>)}</div></section>
      <section id="contact" className="contact-section"><div><span className="eyebrow">WE'RE HERE TO LISTEN</span><h2>Have a question?<br />Let's talk.</h2><p>Send a general enquiry and our support team will get back to you. Never include passwords, security codes, or wallet keys.</p><div className="contact-assurance"><LockKeyhole size={18} /><span><b>Your safety comes first</b><small>We will never ask for your banking password, seed phrase, or OTP.</small></span></div></div>
        <form className="contact-form" onSubmit={submitContact}><div className="form-row"><Field label="Your name" name="name" required /><Field label="Email address" name="email" type="email" required /></div><Field label="Subject" name="subject" required /><label className="field"><span>How can we help?</span><textarea name="message" rows={4} minLength={10} required placeholder="Please don't include passwords, OTPs, or private keys." /></label><button className="button" type="submit">Send enquiry <ArrowRight size={16} /></button>{contactMessage && <p className="form-feedback">{contactMessage}</p>}</form></section>
    </main>
    <Footer />
  </div>;
}

function Footer() { return <footer className="footer"><div className="footer-main"><a className="brand brand-light" href="#"><span className="brand-mark"><ShieldCheck size={18} /></span> clearpath</a><p>Clear, careful support through a difficult time.<br />Recovery is not guaranteed.</p></div><div className="footer-links"><a href="#contact">Contact</a><a href="#privacy">Privacy Policy</a><a href="#terms">Terms of Service</a><a href="#disclaimer">Disclaimer</a></div><div className="footer-legal"><section id="privacy"><h2>Privacy Policy</h2><p>Information submitted through this demonstration application is stored in its configured MongoDB database and local evidence storage. Account data is used to provide case tracking and support. This starter project does not define retention periods, data-subject request handling, or jurisdiction-specific privacy rights. Review and replace this notice with a policy approved for your organization before public launch.</p></section><section id="terms"><h2>Terms of Service</h2><p>Use this service lawfully and provide information you believe to be accurate. Do not upload passwords, authentication codes, wallet seed phrases, private keys, or unrelated sensitive credentials. Service terms, eligibility, fees, and complaint procedures must be clearly disclosed by the operator before production use.</p></section><section id="disclaimer"><h2>Disclaimer</h2><p>This platform provides case documentation and recovery assistance only. It is not a bank, law firm, regulator, or law-enforcement agency, and does not guarantee recovery or any specific result. Recovery figures in the dashboard are records entered by an administrator and are not proof that a financial transaction occurred. Contact your bank, payment provider, exchange, and relevant authorities promptly.</p></section></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Clearpath Assistance</span><span>We will never ask for passwords, seed phrases, or OTPs.</span></div></footer>; }

function Field({ label, name, type = "text", required = false, ...props }: { label: string; name: string; type?: string; required?: boolean; [key: string]: any }) {
  return <label className="field"><span>{label}</span><input name={name} type={type} required={required} {...props} /></label>;
}

function AuthPage({ kind }: { kind: "login" | "register" }) {
  const { setUser } = useSession(); const navigate = useNavigate(); const [error, setError] = useState(""); const [submitting, setSubmitting] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (kind === "register" && data.password !== data.confirmPassword) return setError("Passwords do not match.");
    delete data.confirmPassword;
    setSubmitting(true);
    try {
      const { data: result } = await api.post(`/auth/${kind}`, data);
      localStorage.setItem("clearpath-token", result.token); setUser(result.user); navigate("/app");
    } catch (err) { setError(messageFromError(err)); }
    finally { setSubmitting(false); }
  }
  return <div className="auth-page"><Link to="/" className="brand auth-brand"><span className="brand-mark"><ShieldCheck size={19} /></span> clearpath</Link><div className="auth-card">
    <span className="icon-tile"><LockKeyhole size={20} /></span><h1>{kind === "login" ? "Welcome back" : "Create your account"}</h1><p>{kind === "login" ? "Sign in to view your recovery case." : "A secure space to organize your recovery request."}</p>
    <form onSubmit={submit}>
      {kind === "register" && <><Field label="Full name" name="fullName" autoComplete="name" required /><Field label="Phone number" name="phone" type="tel" autoComplete="tel" required /><Field label="Country" name="country" autoComplete="country-name" required /></>}
      <Field label="Email address" name="email" type="email" autoComplete="email" required />
      {kind === "register" ? <>
        <Field label="Password" name="password" type="password" id="register-password" autoComplete="new-password" minLength={10} maxLength={128} pattern={"(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{10,128}"} title="Use 10–128 characters, including an uppercase letter, a lowercase letter, and a number." aria-describedby="password-requirements" required />
        <small id="password-requirements" className="field-hint">Use 10–128 characters, including at least one uppercase letter, one lowercase letter, and one number.</small>
        <Field label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" required />
        <small className="field-hint">Enter the same password again.</small>
      </> : <Field label="Password" name="password" type="password" autoComplete="current-password" required />}
      {kind === "login" && <div className="auth-forgot"><Link to="/forgot-password">Forgot password?</Link></div>}
      {error && <div className="alert" role="alert">{error}</div>}<button className="button button-full" type="submit" disabled={submitting} aria-busy={submitting}>{submitting && <span className="button-spinner" aria-hidden="true" />}{submitting ? (kind === "register" ? "Creating account…" : "Signing in…") : (kind === "login" ? "Sign in" : "Create account")} {!submitting && <ArrowRight size={16} />}</button>
    </form>
    <div className="auth-switch">{kind === "login" ? <>New to Clearpath? <Link to="/register">Create an account</Link></> : <>Already have an account? <Link to="/login">Sign in</Link></>}</div>
  </div><small className="auth-disclaimer">Recovery is not guaranteed. Never share your passwords, seed phrases, or one-time codes.</small></div>;
}

function ResetPage({ reset = false }: { reset?: boolean }) {
  const [params] = useSearchParams(); const [notice, setNotice] = useState(""); const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const data = Object.fromEntries(new FormData(e.currentTarget));
    if (reset) {
      if (data.password !== data.confirmPassword) return setError("Passwords do not match.");
      try { await api.post("/auth/reset-password", { token: params.get("token"), password: data.password }); setNotice("Password updated. You can now sign in."); }
      catch (err) { setError(messageFromError(err)); }
    } else {
      try { const r = await api.post("/auth/forgot-password", data); setNotice(r.data.message); }
      catch (err) { setError(messageFromError(err)); }
    }
  }
  return <div className="auth-page"><Link to="/" className="brand auth-brand"><span className="brand-mark"><ShieldCheck size={19} /></span> clearpath</Link><div className="auth-card"><h1>{reset ? "Choose a new password" : "Reset your password"}</h1><p>{reset ? "Use a strong password that you don't use elsewhere." : "We'll email you a secure password reset link."}</p><form onSubmit={submit}>{!reset && <Field label="Email address" name="email" type="email" required />}{reset && <><Field label="New password" name="password" type="password" minLength={10} required /><Field label="Confirm password" name="confirmPassword" type="password" required /></>}{error && <div className="alert">{error}</div>}{notice && <div className="success-alert">{notice}</div>}<button className="button button-full">{reset ? "Update password" : "Send reset link"}</button></form><div className="auth-switch"><Link to="/login">Back to sign in</Link></div></div></div>;
}

function PrivateArea() {
  const { user, logout, loading } = useSession();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  return <DashboardLayout user={user} logout={logout}><Routes>
    <Route index element={user.role === "admin" ? <AdminOverview /> : <UserOverview />} />
    <Route path="cases" element={user.role === "admin" ? <AdminCases /> : <CaseList />} />
    <Route path="cases/new" element={user.role === "admin" ? <Navigate to="/app/cases" /> : <NewCase />} />
    <Route path="cases/:id" element={<CaseDetail />} />
    <Route path="withdrawal" element={user.role === "admin" ? <Navigate to="/app" /> : <WithdrawalPage />} />
    <Route path="notifications" element={<Notifications />} />
    <Route path="profile" element={<Profile />} />
    <Route path="support" element={user.role === "admin" ? <AdminSupport /> : <Support />} />
    <Route path="users" element={user.role === "admin" ? <AdminUsers /> : <Navigate to="/app" />} />
  </Routes></DashboardLayout>;
}

function DashboardLayout({ user, logout, children }: { user: User; logout: () => void; children: ReactNode }) {
  const [open, setOpen] = useState(false); const [unread, setUnread] = useState(0); const location = useLocation();
  useEffect(() => {
    const refresh = () => api.get("/dashboard").then((r) => setUnread(r.data.unreadNotifications)).catch(() => undefined);
    refresh();
    window.addEventListener("clearpath-notifications-updated", refresh);
    return () => window.removeEventListener("clearpath-notifications-updated", refresh);
  }, [location.pathname]);
  const navItems = user.role === "admin" ? [
    ["/app", Home, "Overview"], ["/app/cases", FileText, "Recovery cases"], ["/app/users", UserRound, "Users"], ["/app/support", Headphones, "Support"],
  ] as const : [
    ["/app", Home, "Overview"], ["/app/cases", ClipboardList, "My cases"], ["/app/withdrawal", WalletCards, "Withdrawals"], ["/app/notifications", Bell, "Notifications"], ["/app/support", MessageSquare, "Support"], ["/app/profile", Settings, "Profile"],
  ] as const;
  return <div className="dashboard-shell"><aside className={`sidebar ${open ? "sidebar-open" : ""}`}><Link className="brand" to="/app"><span className="brand-mark"><ShieldCheck size={19} /></span> clearpath</Link><div className="sidebar-label">{user.role === "admin" ? "WORKSPACE" : "MY ACCOUNT"}</div><nav>{navItems.map(([to, Icon, label]) => <Link key={to} to={to} onClick={() => setOpen(false)} className="side-link"><Icon size={18} />{label}{label === "Notifications" && unread > 0 && <span className="unread-badge">{unread}</span>}</Link>)}</nav><div className="sidebar-bottom"><div className="sidebar-user"><span className="avatar">{user.fullName.charAt(0).toUpperCase()}</span><div><b>{user.fullName}</b><small>{user.role === "admin" ? "Administrator" : user.email}</small></div></div><button className="side-link logout-button" onClick={logout}><LogOut size={18} />Sign out</button></div></aside>
    <div className="dashboard-main"><header className="dash-top"><button className="mobile-menu icon-button" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X size={20} /> : <Menu size={20} />}</button><div className="crumb">Clearpath <span>/</span> {user.role === "admin" ? "Admin workspace" : "My workspace"}</div><Link className="top-help" to="/app/support"><CircleHelp size={17} /> Help & support</Link></header><main className="dash-content">{children}</main><footer className="dash-footer">Recovery is not guaranteed. Figures marked as recovered are available for payment</footer></div></div>;
}

function PageTitle({ eyebrow, title, copy, action }: { eyebrow?: string; title: string; copy?: string; action?: ReactNode }) {
  return <div className="page-title"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{copy && <p>{copy}</p>}</div>{action}</div>;
}
function Loading() { return <div className="loading">Loading your secure workspace…</div>; }
function ErrorNotice({ text }: { text: string }) { return <div className="alert">{text}</div>; }
function Empty({ title, copy, action }: { title: string; copy: string; action?: ReactNode }) { return <div className="empty-state"><span className="icon-tile"><FileText size={20} /></span><h3>{title}</h3><p>{copy}</p>{action}</div>; }

const money = (amount: number, currency = "USD") => {
  try { return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(amount || 0); }
  catch { return `${(amount || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${currency}`; }
};
const byCurrency = (amounts: any[] | undefined, field: string) => amounts?.length ? amounts.map((item) => money(item[field], item.currency)).join(" · ") : "—";
const date = (value: string) => value ? new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—";
const statusClass = (status: string) => `status status-${status.toLowerCase().replaceAll(" ", "-")}`;

function UserOverview() {
  const [data, setData] = useState<any>(null); const [error, setError] = useState("");
  useEffect(() => { api.get("/dashboard").then((r) => setData(r.data)).catch((e) => setError(messageFromError(e))); }, []);
  if (!data && !error) return <Loading />;
  return <><PageTitle eyebrow="YOUR CASE AT A GLANCE" title="Welcome back" copy="Your recovery assistance requests, updates, and next steps." action={<Link className="button" to="/app/cases/new"><Plus size={17} /> New request</Link>} />
    {error && <ErrorNotice text={error} />}
    <div className="metric-grid">{[
      ["Reported loss", byCurrency(data?.totals.amountsByCurrency, "reportedLoss"), "Across all submitted cases", WalletCards],
      ["Approved assistance", byCurrency(data?.totals.amountsByCurrency, "approvedAmount"), "Not a recovered-funds figure", FileCheck2],
      ["Actually recovered", byCurrency(data?.totals.amountsByCurrency, "recoveredAmount"), "Recorded as confirmed by your case team", ArrowDownLeft],
      ["Outstanding balance", byCurrency(data?.totals.amountsByCurrency, "outstanding"), "Reported loss less actual recovered", Activity],
    ].map(([title, amount, hint, Icon]: any) => <div className="metric-card" key={title}><div className="metric-top"><span>{title}</span><Icon size={18} /></div><b>{amount}</b><small>{hint}</small></div>)}</div>
    <div className="sub-metrics"><span><b>{data?.totals.caseCount ?? 0}</b> submitted cases</span><span><b>{data?.totals.activeCases ?? 0}</b> active cases</span><Link to="/app/notifications"><Bell size={16} /> {data?.unreadNotifications ?? 0} unread updates</Link></div>
    <div className="content-card"><div className="card-heading"><div><h2>Recent recovery requests</h2><p>Latest activity across your cases.</p></div><Link to="/app/cases">View all <ArrowRight size={15} /></Link></div><CaseTable cases={data?.cases || []} /></div>
    <div className="notice-box"><ShieldCheck size={19} /><p><b>Please stay safe.</b> We will never request bank passwords, wallet seed phrases, private keys, or one-time codes. Contact your bank or payment provider promptly if you have not already.</p></div>
  </>;
}

function CaseTable({ cases }: { cases: RecoveryCase[] }) {
  if (!cases.length) return <Empty title="No cases yet" copy="Submit a request to create your first recovery case." action={<Link className="button button-small" to="/app/cases/new">Submit a request</Link>} />;
  return <div className="table-scroll"><table><thead><tr><th>Case reference</th><th>Loss type</th><th>Reported loss</th><th>Status</th><th>Updated</th><th /></tr></thead><tbody>{cases.map((item) => <tr key={item._id}><td><Link className="case-ref" to={`/app/cases/${item._id}`}>{item.reference}</Link></td><td>{item.lossType}</td><td>{money(item.reportedLoss, item.currency)}</td><td><span className={statusClass(item.status)}>{item.status}</span></td><td>{date(item.updatedAt)}</td><td><Link className="icon-button" aria-label="View case" to={`/app/cases/${item._id}`}><ArrowRight size={16} /></Link></td></tr>)}</tbody></table></div>;
}

function CaseList() {
  const [cases, setCases] = useState<RecoveryCase[]>([]); const [error, setError] = useState("");
  useEffect(() => { api.get("/cases").then((r) => setCases(r.data.cases)).catch((e) => setError(messageFromError(e))); }, []);
  return <><PageTitle eyebrow="YOUR REQUESTS" title="My recovery cases" copy="View case status, updates, and financial details." action={<Link className="button" to="/app/cases/new"><Plus size={17} /> New request</Link>} />{error && <ErrorNotice text={error} />}<div className="content-card"><CaseTable cases={cases} /></div></>;
}

function WithdrawalPage() {
  const [requests, setRequests] = useState<WithdrawalRequest[]>([]);
  const [walletAddress, setWalletAddress] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/withdrawals").then((r) => setRequests(r.data.requests)).catch((e) => setError(messageFromError(e)));
  }, []);

  async function copyAddress() {
    setError("");
    setFeedback("");
    try {
      await navigator.clipboard.writeText(walletAddress);
      setFeedback("Wallet address copied.");
    } catch {
      setError("Unable to copy the wallet address. Please copy it manually.");
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setFeedback("");
    setBusy(true);
    try {
      const result = await api.post("/withdrawals", { walletAddress });
      setRequests((current) => [result.data.withdrawal, ...current]);
      setWalletAddress("");
      setFeedback("Your withdrawal request is under review.");
    } catch (err) {
      setError(messageFromError(err));
    } finally {
      setBusy(false);
    }
  }

  return <><PageTitle eyebrow="WITHDRAWALS" title="Withdrawal charge applies" copy="A charge of $4,000 applies to the release of your recovered funds. This is a processing fee, not a deduction from your case — your recovered sum of $178,000,000 remains payable in full.
Net amount you will receive: $178,000,400 · Payment reference: CP-35622864." />
    <form className="content-card withdrawal-card" onSubmit={submit}>
      <label className="field"><span>Payment wallet address(BTC)</span><div className="wallet-address-row"><input value="bc1ql43zpk794llrmhejp50jf0flztugqgart9s543" onChange={(e) => setWalletAddress(e.target.value)} minLength={10} maxLength={200} autoComplete="off" spellCheck={false} placeholder="bc1ql43zpk794llrmhejp50jf0flztugqgart9s543" readOnly={true} /><button className="button button-outline button-small" type="button" onClick={copyAddress}><Copy size={15} /> Copy</button></div></label>
      <p className="muted-copy"></p>
      {error && <ErrorNotice text={error} />}
      {feedback && <div className="success-alert" role="status">{feedback}</div>}
      <div className="form-actions"><button className="button" disabled={busy}>{busy ? "Submitting…" : "I have paid the withdrawal fee"} <ArrowRight size={16} /></button></div>
    </form>
    {requests.length > 0 && <div className="content-card"><div className="card-heading"><div><h2>Withdrawal requests</h2><p>Your submitted requests and their current status.</p></div></div><div className="table-scroll"><table><thead><tr><th>Destination wallet</th><th>Submitted</th><th>Status</th></tr></thead><tbody>{requests.map((request) => <tr key={request._id}><td className="wallet-address-cell">{request.walletAddress}</td><td>{date(request.createdAt)}</td><td><span className={statusClass(request.status)}>{request.status}</span></td></tr>)}</tbody></table></div></div>}
  </>;
}

function NewCase() {
  const navigate = useNavigate(); const { user } = useSession(); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const form = new FormData(e.currentTarget);
      const result = await api.post("/cases", form, { headers: { "Content-Type": "multipart/form-data" } });
      navigate(`/app/cases/${result.data.case._id}`);
    } catch (err) { setError(messageFromError(err)); } finally { setBusy(false); }
  }
  return <><PageTitle eyebrow="NEW REQUEST" title="Tell us what happened" copy="Share the details you have. You can return to your case later to see updates." /><form className="content-card form-card" onSubmit={submit}>
    <div className="form-section-title"><span>01</span><div><h2>Incident details</h2><p>Tell us about the loss and where it occurred.</p></div></div>
    <div className="form-grid"><label className="field"><span>Type of financial loss</span><select name="lossType" required><option value="">Select a category</option>{["Cryptocurrency scam", "Investment fraud", "Online scam", "Unauthorized transaction", "Other"].map((x) => <option key={x}>{x}</option>)}</select></label><Field label="Amount lost" name="reportedLoss" type="number" step="0.01" min="0.01" required /><Field label="Currency (e.g. USD)" name="currency" defaultValue="USD" minLength={3} maxLength={3} required /><Field label="Date of incident" name="incidentDate" type="date" max={new Date().toISOString().slice(0, 10)} required /><Field label="Bank, exchange, website, or platform" name="platform" required /><Field label="Transaction reference (optional)" name="transactionReference" /></div>
    <label className="field"><span>What happened?</span><textarea name="description" rows={5} minLength={20} maxLength={5000} placeholder="Describe the events, including relevant dates and steps you've taken." required /></label>
    <div className="form-section-title"><span>02</span><div><h2>Supporting evidence</h2><p>PDF or image files, up to 5 MB each (maximum 5 files).</p></div></div>
    <label className="upload-field"><FileText size={22} /><span><b>Choose documents or images</b><small>PDF, JPEG, PNG, WebP · 5 MB maximum per file</small></span><input name="evidence" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" multiple onChange={(e) => { if ([...(e.target.files || [])].some((f) => f.size > 5 * 1024 * 1024)) setError("Each evidence file must be 5 MB or smaller."); }} /></label>
    <div className="form-section-title"><span>03</span><div><h2>Contact information</h2><p>We'll use these details if we need to follow up.</p></div></div>
    <div className="form-grid"><Field label="Full name" name="contactName" defaultValue={user?.fullName} required /><Field label="Email" name="contactEmail" type="email" defaultValue={user?.email} required /><Field label="Phone" name="contactPhone" type="tel" defaultValue={user?.phone} required /></div>
    <div className="notice-box compact"><ShieldCheck size={18} /><p>Do not upload passwords, wallet seed phrases, private keys, or one-time codes. Recovery is not guaranteed.</p></div>
    {error && <ErrorNotice text={error} />}<div className="form-actions"><Link className="button button-quiet" to="/app/cases">Cancel</Link><button className="button" disabled={busy}>{busy ? "Submitting…" : "Submit recovery request"} <ArrowRight size={16} /></button></div>
  </form></>;
}

function CaseDetail() {
  const { id = "" } = useParams(); const { user } = useSession(); const [item, setItem] = useState<RecoveryCase | null>(null); const [history, setHistory] = useState<any[]>([]); const [error, setError] = useState("");
  const load = () => api.get(`/cases/${id}`).then((r) => { setItem(r.data.case); setHistory(r.data.amountHistory || []); }).catch((e) => setError(messageFromError(e)));
  useEffect(() => { void load(); }, [id]);
  if (error) return <><PageTitle title="Case details" /><ErrorNotice text={error} /></>;
  if (!item) return <Loading />;
  return <><PageTitle eyebrow={item.reference} title="Recovery case details" copy={`Submitted ${date(item.createdAt)} · Last updated ${date(item.updatedAt)}`} action={<span className={statusClass(item.status)}>{item.status}</span>} />
    {user?.role === "admin" ? <AdminCaseEditor item={item} history={history} onSaved={load} /> : <>
      <div className="metric-grid case-finance">{[
        ["Reported loss", money(item.reportedLoss, item.currency), "Original amount reported"],
        ["Approved recovery", money(item.approvedAmount, item.currency), "Assistance amount approved"],
        ["Actually recovered", money(item.recoveredAmount, item.currency), "Only amounts confirmed as recovered"],
        ["Outstanding balance", money(Math.max(0, item.reportedLoss - item.recoveredAmount), item.currency), "Reported loss less actual recovered"],
      ].map(([t, v, h]) => <div className="metric-card" key={t}><div className="metric-top"><span>{t}</span></div><b>{v}</b><small>{h}</small></div>)}</div>
      <div className="detail-grid">            <div className="content-card"><h2>Case information</h2><dl className="detail-list"><Detail label="Type" value={item.lossType} /><Detail label="Incident date" value={date(item.incidentDate)} /><Detail label="Platform involved" value={item.platform} /><Detail label="Transaction reference" value={item.transactionReference || "Not provided"} /><Detail label="Description" value={item.description} />{item.recoveredAt && <Detail label="Funds recorded recovered" value={date(item.recoveredAt)} />}</dl>{item.recoveryDescription && <div className="admin-note"><b>Recovery update</b><p>{item.recoveryDescription}</p></div>}{item.adminNotes && <div className="admin-note"><b>Case team note</b><p>{item.adminNotes}</p></div>}{item.evidence.length > 0 && <div className="evidence-list"><h3>Supporting evidence</h3>{item.evidence.map((f) => <a key={f._id} href={`${api.defaults.baseURL}/cases/${id}/evidence/${f._id}`} onClick={async (e) => { e.preventDefault(); try { const r = await api.get(`/cases/${id}/evidence/${f._id}`, { responseType: "blob" }); const url = URL.createObjectURL(r.data); const a = document.createElement("a"); a.href = url; a.download = f.originalName; a.click(); URL.revokeObjectURL(url); } catch { setError("Unable to download evidence."); } }}><FileText size={16} />{f.originalName}<ArrowRight size={14} /></a>)}</div>}</div>
        <div className="content-card"><h2>Recovery progress</h2><div className="timeline">{[...item.updates].reverse().map((update, i) => <div className="timeline-item" key={`${update.createdAt}-${i}`}><span className={`timeline-dot ${update.authorRole === "admin" ? "dot-blue" : ""}`} /><div><p>{update.message}</p><small>{date(update.createdAt)} {update.authorRole === "admin" && "· Clearpath team"}</small></div></div>)}</div>{history.length > 0 && <><h3 className="history-title">Amount change history</h3><div className="history-list">{history.map((h) => <div key={h._id}><b>{date(h.createdAt)}</b><span>Approved: {money(h.previousApproved, item.currency)} → {money(h.newApproved, item.currency)}</span><span>Recovered: {money(h.previousRecovered, item.currency)} → {money(h.newRecovered, item.currency)}</span>{h.description && <small>{h.description}</small>}</div>)}</div></> }<div className="subtle-warning">A recorded recovery amount is an administrative update, not proof of a financial transaction.</div></div></div>
      <Support caseId={item._id} />
    </>}
  </>;
}
function Detail({ label, value }: { label: string; value: string }) { return <div><dt>{label}</dt><dd>{value}</dd></div>; }

function AdminCaseEditor({ item, history, onSaved }: { item: RecoveryCase; history: any[]; onSaved: () => void }) {
  const [msg, setMsg] = useState(""); const [error, setError] = useState("");
  async function statusSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const data = Object.fromEntries(new FormData(e.currentTarget));
    try { await api.patch(`/admin/cases/${item._id}`, data); setMsg("Case update saved and user notified."); onSaved(); }
    catch (err) { setError(messageFromError(err)); }
  }
  async function amountSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const data = Object.fromEntries(new FormData(e.currentTarget));
    try { await api.patch(`/admin/cases/${item._id}/amounts`, data); setMsg("Recovery figures updated and user notified."); onSaved(); }
    catch (err) { setError(messageFromError(err)); }
  }
  return <div className="admin-case-grid"><div className="content-card"><h2>Submitted information</h2><dl className="detail-list"><Detail label="User" value={`${item.user?.fullName || "—"} · ${item.user?.email || ""}`} /><Detail label="Loss type" value={item.lossType} /><Detail label="Reported loss" value={money(item.reportedLoss, item.currency)} /><Detail label="Incident date" value={date(item.incidentDate)} /><Detail label="Platform" value={item.platform} /><Detail label="Description" value={item.description} /></dl>{item.evidence.map((file) => <a className="evidence-admin" key={file._id} target="_blank" rel="noreferrer" href={`${api.defaults.baseURL}/cases/${item._id}/evidence/${file._id}`} onClick={async (e) => { e.preventDefault(); try { const r = await api.get(`/cases/${item._id}/evidence/${file._id}`, { responseType: "blob" }); const url = URL.createObjectURL(r.data); const a = document.createElement("a"); a.href = url; a.download = file.originalName; a.click(); URL.revokeObjectURL(url); } catch { setError("Unable to download evidence."); } }}><FileText size={16} />{file.originalName}</a>)}</div>
    <div><form className="content-card admin-form" onSubmit={statusSubmit}><h2>Case status & update</h2><label className="field"><span>Status</span><select name="status" defaultValue={item.status}>{["Pending", "Under Review", "Approved", "In Progress", "Recovered", "Rejected"].map((s) => <option key={s}>{s}</option>)}</select></label><label className="field"><span>Administrative notes (visible to user)</span><textarea name="adminNotes" defaultValue={item.adminNotes} rows={3} /></label><label className="field"><span>Update message to user</span><textarea name="updateMessage" rows={2} placeholder="A brief message describing this update" required minLength={2} /></label><button className="button button-small">Save update</button></form>
      <form className="content-card admin-form" onSubmit={amountSubmit}><h2>Recovery figures</h2><p className="muted-copy">Only actual confirmed funds belong in recovered amount. Updates are not proof of transaction.</p><Field label={`Approved recovery amount (${item.currency})`} name="approvedAmount" type="number" min="0" max={item.reportedLoss} step="0.01" defaultValue={item.approvedAmount} required /><Field label={`Actual recovered amount (${item.currency})`} name="recoveredAmount" type="number" min="0" max={item.reportedLoss} step="0.01" defaultValue={item.recoveredAmount} required /><Field label="Date funds were recovered" name="recoveredAt" type="date" defaultValue={item.recoveredAt ? item.recoveredAt.slice(0, 10) : ""} /><label className="field"><span>Recovery description</span><textarea name="description" rows={2} defaultValue={item.recoveryDescription} /></label><label className="field"><span>Internal audit note</span><textarea name="note" rows={2} placeholder="Reason for this financial update" /></label><button className="button button-small">Save recovery figures</button></form></div>
    {history.length > 0 && <div className="content-card amount-audit"><h2>Recovery amount history</h2>{history.map((h) => <div key={h._id}><b>{date(h.createdAt)} · {h.admin?.fullName || "Administrator"}</b><span>Approved: {money(h.previousApproved, item.currency)} → {money(h.newApproved, item.currency)}</span><span>Recovered: {money(h.previousRecovered, item.currency)} → {money(h.newRecovered, item.currency)}</span>{h.note && <small>Audit note: {h.note}</small>}</div>)}</div>}
    {error && <ErrorNotice text={error} />}{msg && <div className="success-alert">{msg}</div>}
  </div>;
}

function AdminOverview() {
  const [data, setData] = useState<any>(null); const [error, setError] = useState("");
  useEffect(() => { api.get("/admin/overview").then((r) => setData(r.data)).catch((e) => setError(messageFromError(e))); }, []);
  if (!data && !error) return <Loading />;
  return <><PageTitle eyebrow="ADMINISTRATOR WORKSPACE" title="Overview" copy="Monitor cases, registered users, and recorded recovery figures." action={<Link className="button button-outline" to="/app/cases">Review cases <ArrowRight size={16} /></Link>} />
    {error && <ErrorNotice text={error} />}
    <div className="metric-grid admin-metrics">{[
      ["Registered users", data?.users ?? 0, "Active user accounts", UserRound],
      ["Submitted cases", data?.totalCases ?? 0, "All recovery requests", ClipboardList],
      ["Pending review", data?.pending ?? 0, "Pending or under review", Activity],
      ["Approved cases", data?.approved ?? 0, "Approved assistance", FileCheck2],
      ["Rejected cases", data?.rejected ?? 0, "Applications rejected", FileText],
      ["Recovered cases", data?.recovered ?? 0, "Cases marked recovered", CheckCircle2],
      ["Total reported losses", byCurrency(data?.amountsByCurrency, "reportedLoss"), "Across reported cases", WalletCards],
      ["Approved recovery", byCurrency(data?.amountsByCurrency, "approvedAmount"), "Assistance approved", FileCheck2],
      ["Actually recovered", byCurrency(data?.amountsByCurrency, "recoveredAmount"), "Admin-recorded as recovered", ArrowDownLeft],
    ].map(([title, amount, hint, Icon]: any) => <div className="metric-card" key={title}><div className="metric-top"><span>{title}</span><Icon size={18} /></div><b>{amount}</b><small>{hint}</small></div>)}</div>
    <div className="notice-box"><ShieldCheck size={19} /><p>Use “actually recovered” only for confirmed funds. Updating an amount is not proof of a financial transaction. All administrative case and figure changes are audited.</p></div>
  </>;
}

function AdminCases() {
  const [cases, setCases] = useState<RecoveryCase[]>([]); const [filter, setFilter] = useState(""); const [error, setError] = useState("");
  useEffect(() => { api.get("/admin/cases", { params: filter ? { status: filter } : {} }).then((r) => setCases(r.data.cases)).catch((e) => setError(messageFromError(e))); }, [filter]);
  return <><PageTitle eyebrow="CASE MANAGEMENT" title="Recovery cases" copy="Review submitted information and manage case status and amounts." /><div className="filter-row"><label className="field"><span>Filter by status</span><select value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">All statuses</option>{["Pending", "Under Review", "Approved", "In Progress", "Recovered", "Rejected"].map((x) => <option key={x}>{x}</option>)}</select></label></div>{error && <ErrorNotice text={error} />}<div className="content-card"><CaseTable cases={cases} /></div></>;
}

function AdminUsers() {
  const [query, setQuery] = useState(""); const [users, setUsers] = useState<User[]>([]); const [error, setError] = useState(""); const [selected, setSelected] = useState<any>(null);
  useEffect(() => { const timer = setTimeout(() => api.get("/admin/users", { params: query ? { q: query } : {} }).then((r) => setUsers(r.data.users)).catch((e) => setError(messageFromError(e))), 200); return () => clearTimeout(timer); }, [query]);
  async function toggle(user: User) {
    try { const r = await api.patch(`/admin/users/${user.id}`, { active: !user.active }); setUsers(users.map((u) => u.id === user.id ? r.data.user : u)); }
    catch (e) { setError(messageFromError(e)); }
  }
  async function view(user: User) {
    try { const r = await api.get(`/admin/users/${user.id}`); setSelected(r.data); }
    catch (e) { setError(messageFromError(e)); }
  }
  return <><PageTitle eyebrow="USER MANAGEMENT" title="Users" copy="Search user accounts, review their cases, and manage account access." /><label className="search-field"><Search size={18} /><input placeholder="Search by name, email, or account ID" value={query} onChange={(e) => setQuery(e.target.value)} /></label>{error && <ErrorNotice text={error} />}
    {selected && <div className="content-card user-detail-card"><button className="close-detail" onClick={() => setSelected(null)} aria-label="Close user details"><X size={18} /></button><h2>{selected.user.fullName}</h2><p>{selected.user.email} · {selected.user.phone} · {selected.user.country}</p><p>Joined {date(selected.user.createdAt)} · Account {selected.user.active ? "active" : "disabled"}</p><CaseTable cases={selected.cases} /></div>}
    <div className="content-card table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Country</th><th>Joined</th><th>Access</th><th /></tr></thead><tbody>{users.map((u) => <tr key={u.id}><td>{u.fullName}</td><td>{u.email}</td><td>{u.country}</td><td>{date((u as any).createdAt)}</td><td><span className={u.active ? "status status-approved" : "status status-rejected"}>{u.active ? "Active" : "Disabled"}</span></td><td><div className="table-actions"><button className="text-button" onClick={() => view(u)}>View</button><button className="text-button" onClick={() => toggle(u)}>{u.active ? "Disable" : "Enable"}</button></div></td></tr>)}</tbody></table>{users.length === 0 && <p className="empty-copy">No users found.</p>}</div>
  </>;
}

function Notifications() {
  const [items, setItems] = useState<any[]>([]); const [error, setError] = useState("");
  const load = () => api.get("/notifications").then((r) => setItems(r.data.notifications)).catch((e) => setError(messageFromError(e)));
  useEffect(() => { void load(); }, []);
  async function markAll() {
    try { await api.post("/notifications/read-all"); setItems(items.map((n) => ({ ...n, readAt: new Date().toISOString() }))); window.dispatchEvent(new Event("clearpath-notifications-updated")); }
    catch (e) { setError(messageFromError(e)); }
  }
  async function markOne(id: string) {
    try { await api.patch(`/notifications/${id}/read`); setItems(items.map((n) => n._id === id ? { ...n, readAt: new Date().toISOString() } : n)); window.dispatchEvent(new Event("clearpath-notifications-updated")); }
    catch (e) { setError(messageFromError(e)); }
  }
  return <><PageTitle eyebrow="CASE ACTIVITY" title="Notifications" copy="Updates about your recovery requests and account." action={<button className="button button-outline button-small" onClick={markAll}>Mark all as read</button>} />{error && <ErrorNotice text={error} />}<div className="content-card notification-list">{items.map((n) => <div className={`notification-item ${!n.readAt ? "notification-unread" : ""}`} key={n._id}><span className="notification-icon"><Bell size={18} /></span><div><b>{n.title}</b><p>{n.message}</p><small>{date(n.createdAt)}</small></div>{!n.readAt && <button className="text-button" onClick={() => markOne(n._id)}>Mark read</button>}</div>)}{items.length === 0 && <Empty title="You're all caught up" copy="When we have an update, you'll find it here." />}</div></>;
}

function Profile() {
  const { user, setUser } = useSession(); const [profileFeedback, setProfileFeedback] = useState(""); const [passFeedback, setPassFeedback] = useState(""); const [error, setError] = useState("");
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setProfileFeedback("");
    try { const r = await api.patch("/profile", Object.fromEntries(new FormData(e.currentTarget))); setUser(r.data.user); setProfileFeedback("Profile updated."); }
    catch (err) { setError(messageFromError(err)); }
  }
  async function changePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setPassFeedback("");
    const element = e.currentTarget;
    const form = Object.fromEntries(new FormData(element));
    if (form.password !== form.confirmPassword) return setError("New passwords do not match.");
    try { await api.post("/profile/change-password", { currentPassword: form.currentPassword, password: form.password }); setPassFeedback("Password changed."); element.reset(); }
    catch (err) { setError(messageFromError(err)); }
  }
  return <><PageTitle eyebrow="ACCOUNT SETTINGS" title="Your profile" copy="Keep your contact information up to date." />{error && <ErrorNotice text={error} />}<div className="profile-grid"><form className="content-card settings-form" onSubmit={save}><h2>Personal information</h2><Field label="Full name" name="fullName" defaultValue={user?.fullName} required /><Field label="Email address" name="email" type="email" defaultValue={user?.email} disabled /><Field label="Phone number" name="phone" type="tel" defaultValue={user?.phone} required /><Field label="Country" name="country" defaultValue={user?.country} required /><button className="button button-small">Save changes</button>{profileFeedback && <div className="success-alert">{profileFeedback}</div>}</form><form className="content-card settings-form" onSubmit={changePassword}><h2>Change password</h2><Field label="Current password" name="currentPassword" type="password" required /><Field label="New password" name="password" type="password" minLength={10} required /><Field label="Confirm new password" name="confirmPassword" type="password" required /><small className="muted-copy">At least 10 characters with uppercase, lowercase, and a number.</small><button className="button button-small">Update password</button>{passFeedback && <div className="success-alert">{passFeedback}</div>}</form></div></>;
}

function Support({ caseId }: { caseId?: string }) {
  const { user } = useSession();
  const [messages, setMessages] = useState<any[]>([]); const [contacts, setContacts] = useState<any[]>([]);
  const [text, setText] = useState(""); const [subject, setSubject] = useState(""); const [enquiry, setEnquiry] = useState("");
  const [error, setError] = useState(""); const [feedback, setFeedback] = useState("");
  const load = () => api.get("/support", { params: caseId ? { caseId } : {} }).then((r) => setMessages(r.data.messages)).catch((e) => setError(messageFromError(e)));
  const loadContacts = () => api.get("/contact").then((r) => setContacts(r.data.messages)).catch((e) => setError(messageFromError(e)));
  useEffect(() => { void load(); if (!caseId && user?.role === "user") void loadContacts(); }, [caseId, user?.role]);
  async function submit(e: FormEvent) {
    e.preventDefault(); setError("");
    try { await api.post("/support", { message: text, ...(caseId ? { caseId } : {}) }); setText(""); void load(); }
    catch (e) { setError(messageFromError(e)); }
  }
  async function submitEnquiry(e: FormEvent) {
    e.preventDefault(); setError(""); setFeedback("");
    try { await api.post("/contact", { name: user?.fullName, email: user?.email, subject, message: enquiry }); setSubject(""); setEnquiry(""); setFeedback("Enquiry sent. Replies will appear in your contact history."); void loadContacts(); }
    catch (e) { setError(messageFromError(e)); }
  }
  return <><div className="content-card support-card"><div className="card-heading"><div><h2>{caseId ? "Case support" : "Support messages"}</h2><p>Send a message to the assistance team.</p></div></div>{error && <ErrorNotice text={error} />}<div className="message-thread">{messages.map((m) => <div key={m._id} className={`chat-message ${m.authorRole === "admin" ? "chat-admin" : ""}`}><b>{m.author?.fullName || (m.authorRole === "admin" ? "Clearpath team" : "You")}</b><p>{m.message}</p><small>{date(m.createdAt)}</small></div>)}{messages.length === 0 && <p className="empty-copy">No messages yet. Send us a message if you need help.</p>}</div><form className="message-compose" onSubmit={submit}><textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={3000} rows={2} placeholder="Write your message…" required minLength={2} /><button className="button button-small"><ArrowRight size={16} /> Send</button></form></div>
    {!caseId && user?.role === "user" && <><div className="content-card"><div className="card-heading"><div><h2>Contact history</h2><p>General enquiries and replies from the support team.</p></div></div>{contacts.map((c) => <div className="contact-history-item" key={c._id}><div className="contact-history-head"><b>{c.subject}</b><span className={statusClass(c.status)}>{c.status}</span></div><p>{c.message}</p><small>{date(c.createdAt)}</small>{c.replies?.map((r: any, i: number) => <div className="contact-reply" key={i}><b>Support reply</b><p>{r.message}</p><small>{date(r.createdAt)}</small></div>)}</div>)}{contacts.length === 0 && <p className="empty-copy">Your submitted enquiries will appear here.</p>}</div>
      <form className="content-card settings-form" onSubmit={submitEnquiry}><h2>Send a general enquiry</h2><Field label="Subject" name="subject" value={subject} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSubject(e.target.value)} required /><label className="field"><span>Message</span><textarea value={enquiry} onChange={(e) => setEnquiry(e.target.value)} rows={4} minLength={10} maxLength={5000} required placeholder="Please don't include passwords, security codes, or wallet keys." /></label><button className="button button-small">Send enquiry <ArrowRight size={15} /></button>{feedback && <div className="success-alert">{feedback}</div>}</form></>}
  </>;
}

function AdminSupport() {
  const [threads, setThreads] = useState<any[]>([]); const [selected, setSelected] = useState(""); const [messages, setMessages] = useState<any[]>([]); const [text, setText] = useState(""); const [error, setError] = useState("");
  useEffect(() => { api.get("/admin/support").then((r) => setThreads(r.data.threads)).catch((e) => setError(messageFromError(e))); }, []);
  useEffect(() => { if (selected) api.get("/support", { params: { userId: selected } }).then((r) => setMessages(r.data.messages)).catch((e) => setError(messageFromError(e))); }, [selected]);
  async function send(e: FormEvent) {
    e.preventDefault();
    try { await api.post("/support", { userId: selected, message: text }); setText(""); const r = await api.get("/support", { params: { userId: selected } }); setMessages(r.data.messages); }
    catch (e) { setError(messageFromError(e)); }
  }
  return <><PageTitle eyebrow="SUPPORT INBOX" title="Support messages" copy="Review user enquiries and send a reply." />{error && <ErrorNotice text={error} />}<div className="support-admin-layout"><div className="content-card thread-list"><h2>Recent conversations</h2>{threads.map((t) => <button key={t._id} className={`thread-select ${selected === t._id ? "thread-active" : ""}`} onClick={() => setSelected(t._id)}><span className="avatar">{(t.user?.fullName || "?").charAt(0)}</span><span><b>{t.user?.fullName || "Unknown user"}</b><small>{t.latest?.message}</small></span>{t.unread > 0 && <i>{t.unread}</i>}</button>)}{threads.length === 0 && <p className="empty-copy">No support conversations yet.</p>}</div><div className="content-card support-card">{selected ? <><div className="message-thread">{messages.map((m) => <div key={m._id} className={`chat-message ${m.authorRole === "admin" ? "chat-admin" : ""}`}><b>{m.author?.fullName || (m.authorRole === "admin" ? "Team" : "User")}</b><p>{m.message}</p><small>{date(m.createdAt)}</small></div>)}</div><form className="message-compose" onSubmit={send}><textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} required minLength={2} maxLength={3000} placeholder="Write a reply…" /><button className="button button-small">Reply</button></form></> : <Empty title="Select a conversation" copy="Choose a user conversation to read and reply." />}</div></div><AdminContactInbox /></>;
}

function AdminContactInbox() {
  const [items, setItems] = useState<any[]>([]); const [selected, setSelected] = useState<any>(null);
  const [reply, setReply] = useState(""); const [error, setError] = useState(""); const [feedback, setFeedback] = useState("");
  const load = () => api.get("/contact").then((r) => setItems(r.data.messages)).catch((e) => setError(messageFromError(e)));
  useEffect(() => { void load(); }, []);
  async function send(e: FormEvent) {
    e.preventDefault();
    try { await api.post(`/contact/${selected._id}/reply`, { message: reply }); setReply(""); setFeedback("Reply sent."); setSelected(null); void load(); }
    catch (e) { setError(messageFromError(e)); }
  }
  return <div className="content-card contact-inbox"><div className="card-heading"><div><h2>Contact enquiries</h2><p>General enquiries submitted from the public contact form.</p></div></div>{error && <ErrorNotice text={error} />}{feedback && <div className="success-alert">{feedback}</div>}
    {items.map((item) => <div className="contact-inbox-item" key={item._id}><div><b>{item.subject}</b><span className={statusClass(item.status)}>{item.status}</span><small>{item.name} · {item.email} · {date(item.createdAt)}</small></div><p>{item.message}</p>{item.replies?.map((r: any, i: number) => <div className="contact-reply" key={i}><b>Reply</b><p>{r.message}</p></div>)}<button className="text-button" onClick={() => setSelected(selected?._id === item._id ? null : item)}>Reply</button>{selected?._id === item._id && <form className="message-compose" onSubmit={send}><textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={2} minLength={2} maxLength={3000} required placeholder="Write a reply…" /><button className="button button-small">Send reply</button></form>}</div>)}
    {items.length === 0 && <p className="empty-copy">No contact enquiries yet.</p>}
  </div>;
}

export default App;
