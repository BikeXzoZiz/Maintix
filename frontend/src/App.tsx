import { FormEvent, useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  Gauge,
  LogOut,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Users
} from "lucide-react";
import { api, ApiError, getAuth, setAuth } from "./api/client";
import type { AuthPayload, Project, Role, Ticket, User } from "./types/domain";

type Route =
  | "dashboard"
  | "tickets"
  | "new-ticket"
  | "ticket-detail"
  | "users"
  | "roles"
  | "requester-policies"
  | "sla"
  | "calendar";

const statusLabels: Record<string, string> = {
  new: "New",
  acknowledged: "Acknowledged",
  assigned: "Assigned",
  in_progress: "In Progress",
  waiting: "Waiting",
  completed: "Completed",
  closed: "Closed",
  cancelled: "Cancelled"
};

export function App() {
  const [auth, setAuthState] = useState<AuthPayload | null>(() => getAuth());
  const [route, setRoute] = useState<Route>("dashboard");
  const [projectId, setProjectId] = useState(() => getAuth()?.projects?.[0]?.id ?? "");
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  function commitAuth(next: AuthPayload | null) {
    setAuth(next);
    setAuthState(next);
    setProjectId(next?.projects?.[0]?.id ?? "");
  }

  if (!auth) return <LoginScreen onLogin={commitAuth} />;

  const currentProject = auth.projects.find((project) => project.id === projectId) ?? auth.projects[0];
  const permissions = new Set(auth.permissions);
  const canCreate = permissions.has("*") || permissions.has("ticket.create");

  function openTicket(id: string) {
    setSelectedTicketId(id);
    setRoute("ticket-detail");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">Maintix</div>
        <NavButton icon={<Gauge />} label="Dashboard" active={route === "dashboard"} onClick={() => setRoute("dashboard")} />
        <NavButton icon={<ClipboardList />} label="Tickets" active={route === "tickets"} onClick={() => setRoute("tickets")} />
        <div className="nav-group">Settings</div>
        <NavButton icon={<Users />} label="Users" active={route === "users"} onClick={() => setRoute("users")} />
        <NavButton icon={<ShieldCheck />} label="Roles" active={route === "roles"} onClick={() => setRoute("roles")} />
        <NavButton
          icon={<SlidersHorizontal />}
          label="Requester Policy"
          active={route === "requester-policies"}
          onClick={() => setRoute("requester-policies")}
        />
        <NavButton icon={<BarChart3 />} label="SLA" active={route === "sla"} onClick={() => setRoute("sla")} />
        <NavButton icon={<CalendarDays />} label="Calendar" active={route === "calendar"} onClick={() => setRoute("calendar")} />
      </aside>
      <main className="workspace">
        <header className="topbar">
          <select value={currentProject?.id ?? ""} onChange={(event) => setProjectId(event.target.value)}>
            {auth.projects.map((project) => (
              <option value={project.id} key={project.id}>
                {project.code} - {project.name}
              </option>
            ))}
          </select>
          <div className="topbar-actions">
            {canCreate && (
              <button className="primary" onClick={() => setRoute("new-ticket")}>
                <Plus size={16} /> Create Ticket
              </button>
            )}
            <span className="user-pill">{auth.user.fullName}</span>
            <button
              className="icon-button"
              title="Logout"
              onClick={async () => {
                await api.logout(auth.refreshToken).catch(() => undefined);
                commitAuth(null);
              }}
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>
        {route === "dashboard" && <Dashboard project={currentProject} openTicket={openTicket} />}
        {route === "tickets" && <Tickets project={currentProject} canCreate={canCreate} openTicket={openTicket} />}
        {route === "new-ticket" && <CreateTicket project={currentProject} onCreated={openTicket} />}
        {route === "ticket-detail" && selectedTicketId && <TicketDetail id={selectedTicketId} project={currentProject} />}
        {route === "users" && <UsersPage project={currentProject} />}
        {route === "roles" && <RolesPage />}
        {route === "requester-policies" && <RequesterPolicyPage project={currentProject} />}
        {route === "sla" && <SlaPage project={currentProject} />}
        {route === "calendar" && <CalendarPage project={currentProject} />}
      </main>
    </div>
  );
}

function LoginScreen({ onLogin }: { onLogin: (payload: AuthPayload) => void }) {
  const [emailOrUsername, setEmail] = useState("superadmin");
  const [password, setPassword] = useState("ChangeMe123!");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      onLogin(await api.login(emailOrUsername, password));
    } catch (error) {
      setError(error instanceof ApiError ? error.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <h1>Maintix</h1>
        <p>ระบบบริหารงานซ่อมบำรุง</p>
        <label>Email / Username</label>
        <input value={emailOrUsername} onChange={(event) => setEmail(event.target.value)} />
        <label>Password</label>
        <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        {error && <div className="error">{error}</div>}
        <button className="primary full" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>
    </div>
  );
}

function Dashboard({ project, openTicket }: { project?: Project; openTicket: (id: string) => void }) {
  const [summary, setSummary] = useState<Record<string, number> | null>(null);
  const [myWork, setMyWork] = useState<Ticket[]>([]);
  const [activity, setActivity] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!project) return;
    Promise.all([api.dashboardSummary(project.id), api.tickets(`?projectId=${project.id}&limit=5`), api.recentActivity(project.id)])
      .then(([summary, tickets, activity]) => {
        setSummary(summary);
        setMyWork(tickets.data);
        setActivity(activity);
      })
      .catch((error) => setError(error.message));
  }, [project?.id]);

  return (
    <Page title="Dashboard" subtitle="งานที่ต้องจัดการวันนี้">
      {error && <Notice kind="error">{error}</Notice>}
      <div className="kpi-grid">
        {[
          ["New", summary?.newTickets ?? 0],
          ["In Progress", summary?.inProgressTickets ?? 0],
          ["Due Soon", summary?.dueSoonTickets ?? 0],
          ["Breached", summary?.breachedTickets ?? 0],
          ["Unassigned", summary?.unassignedTickets ?? 0],
          ["My Open", summary?.myOpenTickets ?? 0]
        ].map(([label, value]) => (
          <button className="kpi" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </button>
        ))}
      </div>
      <div className="two-col">
        <section>
          <h2>Open Tickets</h2>
          <TicketList tickets={myWork} openTicket={openTicket} />
        </section>
        <section>
          <h2>Recent Activity</h2>
          <div className="activity-list">
            {activity.length === 0 && <Empty message="No recent activity" />}
            {activity.map((item) => (
              <div className="activity" key={item.id}>
                <strong>{item.action}</strong>
                <span>{item.actor?.fullName ?? "System"} · {formatDate(item.createdAt)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </Page>
  );
}

function Tickets({ project, canCreate, openTicket }: { project?: Project; canCreate: boolean; openTicket: (id: string) => void }) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!project) return;
    setLoading(true);
    const params = new URLSearchParams({ projectId: project.id, limit: "20" });
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    api
      .tickets(`?${params}`)
      .then((page) => setTickets(page.data))
      .finally(() => setLoading(false));
  }, [project?.id, search, status]);

  return (
    <Page title="Tickets" subtitle="ค้นหา กรอง และติดตามใบแจ้งซ่อม">
      <div className="toolbar">
        <input placeholder="Search ticket no, location, description" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All status</option>
          {Object.entries(statusLabels).map(([value, label]) => (
            <option value={value} key={value}>
              {label}
            </option>
          ))}
        </select>
        {!canCreate && <span className="muted">Requester policy may hide create action for your role.</span>}
      </div>
      {loading ? <Empty message="Loading tickets..." /> : <TicketList tickets={tickets} openTicket={openTicket} />}
    </Page>
  );
}

function CreateTicket({ project, onCreated }: { project?: Project; onCreated: (id: string) => void }) {
  const [form, setForm] = useState({
    requesterName: "",
    requesterPhone: "",
    buildingText: "",
    floor: "",
    unitText: "",
    areaText: "",
    category: "plumbing",
    priority: "medium",
    description: ""
  });
  const [error, setError] = useState("");
  const set = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!project) return;
    setError("");
    try {
      const ticket = await api.createTicket({ projectId: project.id, ...form });
      onCreated(ticket.id);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Create failed");
    }
  }

  return (
    <Page title="Create Ticket" subtitle="สร้างใบแจ้งซ่อมใหม่">
      <form className="form-grid" onSubmit={submit}>
        <Field label="Requester" value={form.requesterName} onChange={(value) => set("requesterName", value)} required />
        <Field label="Phone" value={form.requesterPhone} onChange={(value) => set("requesterPhone", value)} />
        <Field label="Building" value={form.buildingText} onChange={(value) => set("buildingText", value)} />
        <Field label="Floor" value={form.floor} onChange={(value) => set("floor", value)} />
        <Field label="Unit" value={form.unitText} onChange={(value) => set("unitText", value)} />
        <Field label="Area" value={form.areaText} onChange={(value) => set("areaText", value)} />
        <label>
          Category
          <select value={form.category} onChange={(event) => set("category", event.target.value)}>
            <option value="plumbing">Plumbing</option>
            <option value="electrical">Electrical</option>
            <option value="hvac">HVAC</option>
            <option value="fa">Fire Alarm</option>
          </select>
        </label>
        <label>
          Priority
          <select value={form.priority} onChange={(event) => set("priority", event.target.value)}>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </label>
        <label className="span-2">
          Problem Description
          <textarea value={form.description} onChange={(event) => set("description", event.target.value)} required />
        </label>
        {error && <Notice kind="error">{error}</Notice>}
        <div className="span-2 actions">
          <button className="primary">Submit Ticket</button>
        </div>
      </form>
    </Page>
  );
}

function TicketDetail({ id, project }: { id: string; project?: Project }) {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [note, setNote] = useState("");
  const [assignee, setAssignee] = useState("");
  const [status, setStatus] = useState("in_progress");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");

  const reload = () => api.ticket(id).then(setTicket);
  useEffect(() => {
    reload();
    if (project) api.users(project.id).then((page) => setUsers(page.data));
  }, [id, project?.id]);

  async function assign() {
    await api.assignTicket(id, { assignedToId: assignee, note });
    setMessage("Assigned");
    reload();
  }

  async function updateStatus() {
    await api.updateStatus(id, { status, note });
    setMessage("Status updated");
    reload();
  }

  async function upload() {
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    form.set("attachmentType", file.type.startsWith("image/") ? "image" : file.type.startsWith("video/") ? "video" : "document");
    await api.uploadAttachment(id, form);
    setFile(null);
    setMessage("Attachment uploaded");
    reload();
  }

  if (!ticket) return <Page title="Ticket Detail"><Empty message="Loading ticket..." /></Page>;

  return (
    <Page title={ticket.ticketNo} subtitle={ticket.locationText}>
      {message && <Notice kind="success">{message}</Notice>}
      <div className="detail-grid">
        <section>
          <div className="badge-row">
            <Badge value={ticket.status} />
            <Badge value={ticket.priority} />
            <Badge value={ticket.slaStatus} />
          </div>
          <p>{ticket.description}</p>
          <dl>
            <dt>Requester</dt>
            <dd>{ticket.requesterName}</dd>
            <dt>Assignee</dt>
            <dd>{ticket.assignedTo?.fullName ?? "Unassigned"}</dd>
            <dt>SLA Due</dt>
            <dd>{ticket.slaDueAt ? formatDate(ticket.slaDueAt) : "-"}</dd>
          </dl>
        </section>
        <section>
          <h2>Actions</h2>
          <select value={assignee} onChange={(event) => setAssignee(event.target.value)}>
            <option value="">Select technician</option>
            {users
              .filter((user) => user.roles?.some((role) => role.key === "technician"))
              .map((user) => (
                <option value={user.id} key={user.id}>
                  {user.fullName}
                </option>
              ))}
          </select>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            {["acknowledged", "assigned", "in_progress", "waiting", "completed", "closed", "cancelled"].map((value) => (
              <option value={value} key={value}>
                {statusLabels[value] ?? value}
              </option>
            ))}
          </select>
          <textarea placeholder="Note" value={note} onChange={(event) => setNote(event.target.value)} />
          <div className="actions">
            <button onClick={assign} disabled={!assignee}>Assign</button>
            <button onClick={updateStatus}>Update Status</button>
          </div>
          <input type="file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          <button onClick={upload} disabled={!file}>Upload Attachment</button>
        </section>
      </div>
      <section>
        <h2>Attachments</h2>
        <div className="attachment-list">
          {ticket.attachments?.length === 0 && <Empty message="No attachments" />}
          {ticket.attachments?.map((attachment) => (
            <button
              className="attachment"
              key={attachment.id}
              onClick={async () => {
                const result = await api.downloadAttachment(attachment.id);
                const baseUrl = import.meta.env.VITE_API_BASE_URL?.replace("/api/v1", "") ?? "http://localhost:3000";
                const auth = getAuth();
                const response = await fetch(`${baseUrl}${result.url}`, {
                  headers: auth?.accessToken ? { Authorization: `Bearer ${auth.accessToken}` } : {}
                });
                const blob = await response.blob();
                const url = URL.createObjectURL(blob);
                window.open(url, "_blank");
              }}
            >
              {attachment.fileName}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2>Timeline</h2>
        {ticket.latestTimeline?.map((item) => (
          <div className="activity" key={item.id}>
            <strong>{item.body}</strong>
            <span>{item.actor} · {formatDate(item.createdAt)}</span>
          </div>
        ))}
      </section>
    </Page>
  );
}

function UsersPage({ project }: { project?: Project }) {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [form, setForm] = useState({ fullName: "", email: "", username: "", password: "ChangeMe123!", roleId: "" });
  const load = () => project && api.users(project.id).then((page) => setUsers(page.data));
  useEffect(() => {
    load();
    api.roles().then((roles) => {
      setRoles(roles);
      setForm((prev) => ({ ...prev, roleId: roles[0]?.id ?? "" }));
    });
  }, [project?.id]);
  return (
    <Page title="Users" subtitle="จัดการผู้ใช้และ project membership พื้นฐาน">
      <form
        className="inline-form"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!project) return;
          await api.createUser({ ...form, projectIds: [project.id], isActive: true });
          setForm({ fullName: "", email: "", username: "", password: "ChangeMe123!", roleId: roles[0]?.id ?? "" });
          load();
        }}
      >
        <input placeholder="Full name" value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} />
        <input placeholder="Email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
        <input placeholder="Username" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} />
        <select value={form.roleId} onChange={(event) => setForm({ ...form, roleId: event.target.value })}>
          {roles.map((role) => <option value={role.id} key={role.id}>{role.name}</option>)}
        </select>
        <button className="primary">Create</button>
      </form>
      <div className="table">
        {users.map((user) => (
          <div className="row" key={user.id}>
            <strong>{user.fullName}</strong>
            <span>{user.email ?? user.username}</span>
            <span>{user.roles?.map((role) => role.name).join(", ")}</span>
            <Badge value={user.isActive ? "active" : "inactive"} />
          </div>
        ))}
      </div>
    </Page>
  );
}

function RolesPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  useEffect(() => {
    api.roles().then(setRoles);
    api.permissions().then(setPermissions);
  }, []);
  return (
    <Page title="Roles" subtitle="Role และ permission catalog">
      <div className="two-col">
        <section>
          <h2>Roles</h2>
          {roles.map((role) => (
            <div className="list-item" key={role.id}>
              <strong>{role.name}</strong>
              <span>{role.key}</span>
            </div>
          ))}
        </section>
        <section>
          <h2>Permissions</h2>
          {permissions.map((permission) => (
            <div className="list-item compact" key={permission.id}>{permission.key}</div>
          ))}
        </section>
      </div>
    </Page>
  );
}

function RequesterPolicyPage({ project }: { project?: Project }) {
  const [policies, setPolicies] = useState<any[]>([]);
  useEffect(() => {
    if (project) api.requesterPolicies(project.id).then(setPolicies);
  }, [project?.id]);
  return (
    <Page title="Requester Policy" subtitle="กำหนด role ที่สร้าง ticket ได้ใน project นี้">
      {policies.map((policy) => (
        <label className="toggle-row" key={policy.id}>
          <span>{policy.roleKey}</span>
          <input
            type="checkbox"
            checked={policy.canCreateTicket}
            onChange={(event) => setPolicies((prev) => prev.map((item) => item.id === policy.id ? { ...item, canCreateTicket: event.target.checked } : item))}
          />
        </label>
      ))}
      <button className="primary" onClick={async () => project && setPolicies(await api.updateRequesterPolicies(project.id, policies))}>Save Policy</button>
    </Page>
  );
}

function SlaPage({ project }: { project?: Project }) {
  const [rows, setRows] = useState<any[]>([]);
  const [form, setForm] = useState({ category: "default", priority: "medium", responseMins: 1440, calendarMode: "business_hours", dueSoonMins: 60 });
  const load = () => project && api.slaPolicies(project.id).then(setRows);
  useEffect(() => {
    load();
  }, [project?.id]);
  return (
    <Page title="SLA" subtitle="ตั้ง SLA rule พื้นฐานตาม category และ priority">
      <form className="inline-form" onSubmit={async (event) => { event.preventDefault(); if (project) { await api.upsertSlaPolicy(project.id, form); load(); } }}>
        <input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
        <select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>
          <option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
        </select>
        <input type="number" value={form.responseMins} onChange={(event) => setForm({ ...form, responseMins: Number(event.target.value) })} />
        <select value={form.calendarMode} onChange={(event) => setForm({ ...form, calendarMode: event.target.value })}>
          <option value="business_hours">Business hours</option><option value="24_7">24/7</option>
        </select>
        <button className="primary">Save SLA</button>
      </form>
      <div className="table">{rows.map((row) => <div className="row" key={row.id}><strong>{row.category}</strong><span>{row.priority}</span><span>{row.responseMins} mins</span><span>{row.calendarMode}</span></div>)}</div>
    </Page>
  );
}

function CalendarPage({ project }: { project?: Project }) {
  const [calendar, setCalendar] = useState<any>(null);
  useEffect(() => { if (project) api.calendar(project.id).then(setCalendar); }, [project?.id]);
  if (!calendar) return <Page title="Work Calendar"><Empty message="Loading calendar..." /></Page>;
  return (
    <Page title="Work Calendar" subtitle="เวลาทำงานสำหรับ SLA business hours">
      <form className="form-grid" onSubmit={async (event) => { event.preventDefault(); if (project) setCalendar(await api.updateCalendar(project.id, calendar)); }}>
        <Field label="Timezone" value={calendar.timezone} onChange={(value) => setCalendar({ ...calendar, timezone: value })} />
        <Field label="Start Time" value={calendar.startTime} onChange={(value) => setCalendar({ ...calendar, startTime: value })} />
        <Field label="End Time" value={calendar.endTime} onChange={(value) => setCalendar({ ...calendar, endTime: value })} />
        <label>
          Calendar Mode
          <select value={calendar.calendarMode} onChange={(event) => setCalendar({ ...calendar, calendarMode: event.target.value })}>
            <option value="business_hours">Business hours</option><option value="24_7">24/7</option>
          </select>
        </label>
        <div className="span-2 actions"><button className="primary">Save Calendar</button></div>
      </form>
    </Page>
  );
}

function TicketList({ tickets, openTicket }: { tickets: Ticket[]; openTicket: (id: string) => void }) {
  if (tickets.length === 0) return <Empty message="No tickets found" />;
  return (
    <div className="ticket-list">
      {tickets.map((ticket) => (
        <button className="ticket-row" key={ticket.id} onClick={() => openTicket(ticket.id)}>
          <span><strong>{ticket.ticketNo}</strong><small>{ticket.locationText}</small></span>
          <Badge value={ticket.priority} />
          <Badge value={ticket.status} />
          <Badge value={ticket.slaStatus} />
          <span>{ticket.assignedTo?.fullName ?? "Unassigned"}</span>
        </button>
      ))}
    </div>
  );
}

function Page({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

function NavButton({ icon, label, active, onClick }: { icon: ReactNode; label: string; active: boolean; onClick: () => void }) {
  return <button className={`nav-button ${active ? "active" : ""}`} onClick={onClick}>{icon}<span>{label}</span></button>;
}

function Field({ label, value, onChange, required }: { label: string; value: string; onChange: (value: string) => void; required?: boolean }) {
  return <label>{label}<input value={value} onChange={(event) => onChange(event.target.value)} required={required} /></label>;
}

function Badge({ value }: { value: string }) {
  return <span className={`badge badge-${value}`}>{statusLabels[value] ?? value}</span>;
}

function Notice({ kind, children }: { kind: "error" | "success"; children: ReactNode }) {
  return <div className={`notice ${kind}`}>{children}</div>;
}

function Empty({ message }: { message: string }) {
  return <div className="empty">{message}</div>;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
