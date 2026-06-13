import type { AuthPayload, Page, Project, Role, Ticket, User } from "../types/domain";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api/v1";

type RequestOptions = RequestInit & { auth?: boolean };

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly payload: unknown
  ) {
    super(message);
  }
}

export function getAuth(): AuthPayload | null {
  const raw = localStorage.getItem("maintix.auth");
  return raw ? (JSON.parse(raw) as AuthPayload) : null;
}

export function setAuth(auth: AuthPayload | null) {
  if (auth) localStorage.setItem("maintix.auth", JSON.stringify(auth));
  else localStorage.removeItem("maintix.auth");
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const auth = getAuth();
  if (!(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (auth?.accessToken && options.auth !== false) headers.set("Authorization", `Bearer ${auth.accessToken}`);
  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError((payload as any)?.error?.message ?? "Request failed", response.status, payload);
  }
  return (payload as any).data ?? payload;
}

export const api = {
  login: (emailOrUsername: string, password: string) =>
    request<AuthPayload>("/auth/login", { method: "POST", body: JSON.stringify({ emailOrUsername, password }), auth: false }),
  logout: (refreshToken?: string) => request("/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken }) }),
  me: () => request<{ user: User; projects: Project[]; permissions: string[] }>("/me"),
  projects: () => request<Project[]>("/projects"),
  dashboardSummary: (projectId?: string) => request<Record<string, number>>(`/dashboard/summary${projectId ? `?projectId=${projectId}` : ""}`),
  dashboardStatus: (projectId?: string) => request<{ status: string; count: number }[]>(`/dashboard/tickets-by-status${projectId ? `?projectId=${projectId}` : ""}`),
  recentActivity: (projectId?: string) => request<any[]>(`/dashboard/recent-activity${projectId ? `?projectId=${projectId}` : ""}`),
  tickets: (params = "") => request<Page<Ticket>>(`/tickets${params}`),
  ticket: (id: string) => request<Ticket>(`/tickets/${id}`),
  createTicket: (body: Record<string, unknown>) => request<Ticket>("/tickets", { method: "POST", body: JSON.stringify(body) }),
  assignTicket: (id: string, body: Record<string, unknown>) => request<Ticket>(`/tickets/${id}/assign`, { method: "POST", body: JSON.stringify(body) }),
  updateStatus: (id: string, body: Record<string, unknown>) => request<Ticket>(`/tickets/${id}/status`, { method: "POST", body: JSON.stringify(body) }),
  closeTicket: (id: string, resolutionNote: string) =>
    request<Ticket>(`/tickets/${id}/close`, { method: "POST", body: JSON.stringify({ resolutionNote }) }),
  addComment: (id: string, body: string) => request(`/tickets/${id}/comments`, { method: "POST", body: JSON.stringify({ body }) }),
  uploadAttachment: (id: string, form: FormData) => request(`/tickets/${id}/attachments`, { method: "POST", body: form }),
  downloadAttachment: (id: string) => request<{ url: string; expiresIn: number }>(`/attachments/${id}/download`),
  users: (projectId?: string) => request<Page<User>>(`/users${projectId ? `?projectId=${projectId}` : ""}`),
  createUser: (body: Record<string, unknown>) => request<User>("/users", { method: "POST", body: JSON.stringify(body) }),
  roles: () => request<Role[]>("/roles"),
  permissions: () => request<any[]>("/permissions"),
  requesterPolicies: (projectId: string) => request<any[]>(`/projects/${projectId}/requester-policies`),
  updateRequesterPolicies: (projectId: string, policies: any[]) =>
    request<any[]>(`/projects/${projectId}/requester-policies`, { method: "PUT", body: JSON.stringify({ policies }) }),
  slaPolicies: (projectId: string) => request<any[]>(`/projects/${projectId}/sla-policies`),
  upsertSlaPolicy: (projectId: string, body: Record<string, unknown>) =>
    request<any>(`/projects/${projectId}/sla-policies`, { method: "POST", body: JSON.stringify(body) }),
  calendar: (projectId: string) => request<any>(`/projects/${projectId}/calendar`),
  updateCalendar: (projectId: string, body: Record<string, unknown>) =>
    request<any>(`/projects/${projectId}/calendar`, { method: "PUT", body: JSON.stringify(body) })
};
