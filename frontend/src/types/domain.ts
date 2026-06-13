export type Project = { id: string; code: string; name: string; isActive?: boolean };
export type Role = { id: string; key: string; name: string; permissions?: { permission: Permission }[] };
export type Permission = { id: string; key: string; module: string; action: string };
export type User = {
  id: string;
  fullName: string;
  email?: string;
  username?: string;
  phone?: string;
  isActive: boolean;
  roles?: Role[];
  projects?: Project[];
};
export type Ticket = {
  id: string;
  ticketNo: string;
  project: Project;
  locationText: string;
  requesterName: string;
  requesterPhone?: string;
  category: string;
  priority: string;
  status: string;
  slaStatus: string;
  slaDueAt?: string;
  assignedTo?: User | null;
  description?: string;
  createdAt: string;
  updatedAt: string;
  attachments?: Attachment[];
  latestTimeline?: TimelineItem[];
};
export type Attachment = {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  attachmentType: string;
  uploadedAt: string;
};
export type TimelineItem = { id: string; type: string; body: string; actor?: string; createdAt: string };
export type AuthPayload = {
  accessToken: string;
  refreshToken: string;
  user: User;
  projects: Project[];
  permissions: string[];
};
export type Page<T> = { data: T[]; meta: { page: number; limit: number; total: number; totalPages: number } };
