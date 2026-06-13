import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const password = "ChangeMe123!";

const permissionKeys = [
  "auth.login",
  "dashboard.view",
  "project.view",
  "user.view",
  "user.create",
  "user.update",
  "user.deactivate",
  "user.reset_password",
  "role.view",
  "role.manage",
  "ticket.create",
  "ticket.view_all",
  "ticket.view_assigned",
  "ticket.view_own",
  "ticket.update",
  "ticket.assign",
  "ticket.update_status",
  "ticket.close",
  "ticket.cancel",
  "ticket.comment",
  "ticket.attachment.upload",
  "ticket.attachment.download",
  "ticket.attachment.delete",
  "ticket.requester_policy.manage",
  "sla.view",
  "sla.manage",
  "calendar.view",
  "calendar.manage",
  "audit.view"
];

const rolePermissions: Record<string, string[]> = {
  super_admin: ["*"],
  project_admin: permissionKeys,
  manager: [
    "dashboard.view",
    "project.view",
    "user.view",
    "role.view",
    "ticket.view_all",
    "ticket.update",
    "ticket.assign",
    "ticket.update_status",
    "ticket.close",
    "ticket.cancel",
    "ticket.comment",
    "ticket.attachment.upload",
    "ticket.attachment.download",
    "sla.view",
    "sla.manage",
    "calendar.view",
    "calendar.manage",
    "audit.view"
  ],
  supervisor: [
    "dashboard.view",
    "project.view",
    "ticket.view_all",
    "ticket.assign",
    "ticket.update_status",
    "ticket.close",
    "ticket.cancel",
    "ticket.comment",
    "ticket.attachment.upload",
    "ticket.attachment.download"
  ],
  technician: [
    "dashboard.view",
    "project.view",
    "ticket.view_assigned",
    "ticket.update_status",
    "ticket.comment",
    "ticket.attachment.upload",
    "ticket.attachment.download"
  ],
  juristic: [
    "dashboard.view",
    "project.view",
    "ticket.create",
    "ticket.view_all",
    "ticket.update",
    "ticket.comment",
    "ticket.attachment.upload",
    "ticket.attachment.download"
  ],
  building_admin: [
    "dashboard.view",
    "project.view",
    "ticket.create",
    "ticket.view_all",
    "ticket.update",
    "ticket.comment",
    "ticket.attachment.upload",
    "ticket.attachment.download"
  ],
  employee: ["dashboard.view", "project.view", "ticket.create", "ticket.view_own", "ticket.comment", "ticket.attachment.upload", "ticket.attachment.download"]
};

const roles = [
  ["super_admin", "Super Admin"],
  ["project_admin", "Project Admin"],
  ["manager", "Manager"],
  ["supervisor", "Supervisor"],
  ["technician", "Technician"],
  ["juristic", "Juristic"],
  ["building_admin", "Building Admin"],
  ["employee", "Employee"],
  ["resident", "Resident"],
  ["tenant", "Tenant"],
  ["security", "Security"],
  ["vendor", "Vendor"]
];

async function main() {
  const permissions = new Map<string, string>();
  for (const key of permissionKeys) {
    const [module, ...rest] = key.split(".");
    const permission = await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key, module, action: rest.join(".") }
    });
    permissions.set(key, permission.id);
  }

  const roleIds = new Map<string, string>();
  for (const [key, name] of roles) {
    const role = await prisma.role.upsert({
      where: { key },
      update: { name, isSystem: true },
      create: { key, name, isSystem: true }
    });
    roleIds.set(key, role.id);
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    const keys = rolePermissions[key] ?? [];
    await prisma.rolePermission.createMany({
      data: (keys.includes("*") ? permissionKeys : keys).map((permissionKey) => ({
        roleId: role.id,
        permissionId: permissions.get(permissionKey)!
      })),
      skipDuplicates: true
    });
  }

  const prj001 = await prisma.project.upsert({
    where: { code: "PRJ001" },
    update: { name: "Maintix Tower", isActive: true },
    create: { code: "PRJ001", name: "Maintix Tower" }
  });
  const prj002 = await prisma.project.upsert({
    where: { code: "PRJ002" },
    update: { name: "Maintix Village", isActive: true },
    create: { code: "PRJ002", name: "Maintix Village" }
  });

  await seedUser("superadmin", "superadmin@maintix.local", "Super Admin", "super_admin", [prj001.id, prj002.id]);
  await seedUser("projectadmin1", "projectadmin1@maintix.local", "Project Admin 1", "project_admin", [prj001.id]);
  await seedUser("manager1", "manager1@maintix.local", "Manager 1", "manager", [prj001.id]);
  await seedUser("supervisor1", "supervisor1@maintix.local", "Supervisor 1", "supervisor", [prj001.id]);
  const plumbing = await seedUser("tech_plumbing1", "tech.plumbing1@maintix.local", "Tech Plumbing 1", "technician", [prj001.id]);
  await seedUser("tech_electric1", "tech.electric1@maintix.local", "Tech Electric 1", "technician", [prj001.id]);
  const juristic = await seedUser("juristic1", "juristic1@maintix.local", "Juristic 1", "juristic", [prj001.id]);
  await seedUser("employee1", "employee1@maintix.local", "Employee 1", "employee", [prj001.id]);
  await seedUser("projectadmin2", "projectadmin2@maintix.local", "Project Admin 2", "project_admin", [prj002.id]);

  await seedPolicies(prj001.id, { juristic: true, building_admin: true, employee: true, resident: false, tenant: false });
  await seedPolicies(prj002.id, { juristic: true, building_admin: true, employee: false, resident: false, tenant: false });
  await seedCalendar(prj001.id);
  await seedCalendar(prj002.id);
  await seedSla(prj001.id);
  await seedSla(prj002.id);

  const existing = await prisma.ticket.findFirst({ where: { ticketNo: "TICKET-PRJ001-2026-000001" } });
  if (!existing) {
    await prisma.ticket.create({
      data: {
        ticketNo: "TICKET-PRJ001-2026-000001",
        projectId: prj001.id,
        locationText: "Tower A / Floor 12 / Room 1201 / Kitchen",
        buildingText: "Tower A",
        floor: "12",
        unitText: "1201",
        areaText: "Kitchen",
        requesterName: "Niti Admin",
        requesterPhone: "0812345678",
        category: "plumbing",
        priority: "high",
        status: "assigned",
        description: "Water leak under sink",
        slaDueAt: new Date(Date.now() + 4 * 60 * 60 * 1000),
        createdById: juristic.id,
        assignedToId: plumbing.id,
        comments: { create: { authorId: juristic.id, body: "Initial UAT ticket" } }
      }
    });
  }

  console.log("Seed complete. Default password:", password);

  async function seedUser(username: string, email: string, fullName: string, roleKey: string, projectIds: string[]) {
    const user = await prisma.user.upsert({
      where: { username },
      update: { email, fullName, isActive: true },
      create: {
        username,
        email,
        fullName,
        passwordHash: await bcrypt.hash(password, 10),
        isActive: true
      }
    });
    await prisma.userProject.deleteMany({ where: { userId: user.id } });
    await prisma.userRole.deleteMany({ where: { userId: user.id } });
    await prisma.userProject.createMany({ data: projectIds.map((projectId) => ({ userId: user.id, projectId })), skipDuplicates: true });
    await prisma.userRole.createMany({
      data: projectIds.map((projectId) => ({ userId: user.id, roleId: roleIds.get(roleKey)!, projectId })),
      skipDuplicates: true
    });
    return user;
  }
}

async function seedPolicies(projectId: string, policies: Record<string, boolean>) {
  for (const [roleKey, canCreateTicket] of Object.entries(policies)) {
    await prisma.requesterPolicy.upsert({
      where: { projectId_roleKey: { projectId, roleKey } },
      update: { canCreateTicket },
      create: { projectId, roleKey, canCreateTicket }
    });
  }
}

async function seedCalendar(projectId: string) {
  await prisma.workCalendar.upsert({
    where: { projectId },
    update: {},
    create: {
      projectId,
      timezone: "Asia/Bangkok",
      workingDays: [1, 2, 3, 4, 5],
      startTime: "08:30",
      endTime: "17:30",
      calendarMode: "business_hours",
      holidays: [{ date: "2026-01-01", name: "New Year" }]
    }
  });
}

async function seedSla(projectId: string) {
  const rows = [
    ["default", "critical", 60, "24_7"],
    ["default", "high", 8 * 60, "business_hours"],
    ["default", "medium", 24 * 60, "business_hours"],
    ["default", "low", 72 * 60, "business_hours"],
    ["plumbing", "high", 4 * 60, "business_hours"],
    ["electrical", "critical", 60, "24_7"]
  ] as const;
  for (const [category, priority, responseMins, calendarMode] of rows) {
    await prisma.slaPolicy.upsert({
      where: { projectId_category_priority: { projectId, category, priority } },
      update: { responseMins, calendarMode },
      create: { projectId, category, priority, responseMins, calendarMode, dueSoonMins: 60 }
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => prisma.$disconnect());
