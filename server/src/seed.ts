import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db';
import { ActivityLog } from './models/ActivityLog';
import { Issue } from './models/Issue';
import { Membership } from './models/Membership';
import { Organization } from './models/Organization';
import { Project } from './models/Project';
import { User } from './models/User';

async function seed() {
  await connectDB();

  console.log('Clearing existing data...');
  await Promise.all([
    ActivityLog.deleteMany({}),
    Issue.deleteMany({}),
    Project.deleteMany({}),
    Membership.deleteMany({}),
    Organization.deleteMany({}),
    User.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('password123', 12);

  // 1. Create Demo Users
  const [aayush, priya, rohan] = await User.create([
    { name: 'Aayush Sharma', email: 'aayush@sprintflow.dev', passwordHash },
    { name: 'Priya Verma', email: 'priya@sprintflow.dev', passwordHash },
    { name: 'Rohan Mehta', email: 'rohan@sprintflow.dev', passwordHash },
  ]);

  // 2. Create Two Workspaces (Multi-Tenancy + Different RBAC Roles)
  const [acmeOrg, novaOrg] = await Organization.create([
    { name: 'Acme Engineering', slug: 'acme-engineering', ownerId: aayush._id },
    { name: 'Nova Labs', slug: 'nova-labs', ownerId: priya._id },
  ]);

  await Membership.create([
    // Acme Engineering: Aayush = ADMIN, Priya = MANAGER, Rohan = MEMBER
    { userId: aayush._id, organizationId: acmeOrg._id, role: 'ADMIN' },
    { userId: priya._id, organizationId: acmeOrg._id, role: 'MANAGER' },
    { userId: rohan._id, organizationId: acmeOrg._id, role: 'MEMBER' },
    // Nova Labs: Priya = ADMIN, Aayush = MEMBER (great to demo RBAC restrictions!)
    { userId: priya._id, organizationId: novaOrg._id, role: 'ADMIN' },
    { userId: aayush._id, organizationId: novaOrg._id, role: 'MEMBER' },
  ]);

  // 3. Create Projects
  const [engProject, mobProject, uiProject] = await Project.create([
    {
      organizationId: acmeOrg._id,
      name: 'Core Platform',
      key: 'ENG',
      description: 'Backend APIs, authentication, and multi-tenant web workspace',
      issueCounter: 6,
      createdBy: aayush._id,
    },
    {
      organizationId: acmeOrg._id,
      name: 'Mobile Client',
      key: 'MOB',
      description: 'iOS & Android companion sprint tasks',
      issueCounter: 2,
      createdBy: priya._id,
    },
    {
      organizationId: novaOrg._id,
      name: 'Design System',
      key: 'UI',
      description: 'Shared component library and accessibility tokens',
      issueCounter: 2,
      createdBy: priya._id,
    },
  ]);

  // 4. Create Realistic Issues across Columns
  const engIssues = await Issue.create([
    {
      organizationId: acmeOrg._id,
      projectId: engProject._id,
      issueKey: 'ENG-1',
      title: 'Implement HttpOnly refresh token rotation',
      description:
        'Issue short-lived 15m JWT access tokens in memory and rotate 7d refresh cookies on /api/auth/refresh.',
      status: 'DONE',
      priority: 'URGENT',
      order: 0,
      assigneeId: aayush._id,
      reporterId: priya._id,
      comments: [
        {
          authorId: priya._id,
          body: 'Verified silent Axios retry on 401 responses—no duplicate refresh race conditions.',
        },
      ],
    },
    {
      organizationId: acmeOrg._id,
      projectId: engProject._id,
      issueKey: 'ENG-2',
      title: 'Enforce organizationId tenant isolation on issue queries',
      description:
        'Ensure every project and issue route validates membership via requireOrgRole before hitting MongoDB.',
      status: 'DONE',
      priority: 'HIGH',
      order: 1,
      assigneeId: aayush._id,
      reporterId: aayush._id,
      comments: [],
    },
    {
      organizationId: acmeOrg._id,
      projectId: engProject._id,
      issueKey: 'ENG-3',
      title: 'Build optimistic drag-and-drop Kanban reordering',
      description:
        'Update local column state immediately on drop and roll back cleanly if PATCH /move fails.',
      status: 'IN_REVIEW',
      priority: 'HIGH',
      order: 0,
      assigneeId: rohan._id,
      reporterId: aayush._id,
      comments: [
        {
          authorId: rohan._id,
          body: 'PR is up with @dnd-kit DragOverlay and bulkWrite order re-indexing.',
        },
      ],
    },
    {
      organizationId: acmeOrg._id,
      projectId: engProject._id,
      issueKey: 'ENG-4',
      title: 'Add compound MongoDB indexes for board filtering',
      description:
        'Index (projectId, status, order) and (organizationId, issueKey) to keep board loads under 50ms.',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      order: 0,
      assigneeId: priya._id,
      reporterId: aayush._id,
      comments: [],
    },
    {
      organizationId: acmeOrg._id,
      projectId: engProject._id,
      issueKey: 'ENG-5',
      title: 'Add CSV export for sprint velocity reports',
      description:
        'Allow ADMIN and MANAGER roles to export completed issues per sprint.',
      status: 'BACKLOG',
      priority: 'LOW',
      order: 0,
      assigneeId: null,
      reporterId: priya._id,
      comments: [],
    },
    {
      organizationId: acmeOrg._id,
      projectId: engProject._id,
      issueKey: 'ENG-6',
      title: 'Set up webhook notifications for URGENT tickets',
      description:
        'Trigger Slack/Discord webhook alerts whenever an URGENT issue is created or reassigned.',
      status: 'BACKLOG',
      priority: 'HIGH',
      order: 1,
      assigneeId: rohan._id,
      reporterId: aayush._id,
      comments: [],
    },
  ]);

  await Issue.create([
    {
      organizationId: acmeOrg._id,
      projectId: mobProject._id,
      issueKey: 'MOB-1',
      title: 'Offline queue for comment drafts',
      description: 'Persist unsent comments locally and sync when connectivity returns.',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      order: 0,
      assigneeId: rohan._id,
      reporterId: priya._id,
    },
    {
      organizationId: acmeOrg._id,
      projectId: mobProject._id,
      issueKey: 'MOB-2',
      title: 'Push notifications on @mentions',
      description: 'Integrate Firebase Cloud Messaging for assignee and mention alerts.',
      status: 'BACKLOG',
      priority: 'LOW',
      order: 0,
      assigneeId: null,
      reporterId: priya._id,
    },
    {
      organizationId: novaOrg._id,
      projectId: uiProject._id,
      issueKey: 'UI-1',
      title: 'Audit WCAG AA contrast ratios on dark surfaces',
      description: 'Verify text and badge contrast across zinc-900 and zinc-950 panels.',
      status: 'IN_REVIEW',
      priority: 'HIGH',
      order: 0,
      assigneeId: aayush._id,
      reporterId: priya._id,
    },
    {
      organizationId: novaOrg._id,
      projectId: uiProject._id,
      issueKey: 'UI-2',
      title: 'Document keyboard shortcuts for Kanban navigation',
      description: 'Add focus rings and keyboard drag support for accessibility.',
      status: 'BACKLOG',
      priority: 'MEDIUM',
      order: 0,
      assigneeId: priya._id,
      reporterId: priya._id,
    },
  ]);

  // 5. Seed Audit Trail Entries for ENG Issues
  await ActivityLog.create([
    {
      organizationId: acmeOrg._id,
      projectId: engProject._id,
      issueId: engIssues[0]._id,
      actorId: priya._id,
      action: 'ISSUE_CREATED',
      metadata: { issueKey: 'ENG-1', title: engIssues[0].title, status: 'BACKLOG' },
    },
    {
      organizationId: acmeOrg._id,
      projectId: engProject._id,
      issueId: engIssues[0]._id,
      actorId: aayush._id,
      action: 'STATUS_CHANGED',
      metadata: { from: 'IN_REVIEW', to: 'DONE' },
    },
    {
      organizationId: acmeOrg._id,
      projectId: engProject._id,
      issueId: engIssues[2]._id,
      actorId: aayush._id,
      action: 'ISSUE_CREATED',
      metadata: { issueKey: 'ENG-3', title: engIssues[2].title, status: 'BACKLOG' },
    },
    {
      organizationId: acmeOrg._id,
      projectId: engProject._id,
      issueId: engIssues[2]._id,
      actorId: rohan._id,
      action: 'STATUS_CHANGED',
      metadata: { from: 'IN_PROGRESS', to: 'IN_REVIEW' },
    },
  ]);

  console.log('Demo seed completed!');
  console.log('Admin Demo Login: aayush@sprintflow.dev / password123');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});