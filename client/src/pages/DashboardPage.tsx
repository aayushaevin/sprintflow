import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Building2,
  FolderKanban,
  Layers,
  LogOut,
  Plus,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { KanbanBoard } from '../components/KanbanBoard';
import { useAuth } from '../context/AuthContext';
import { api, getErrorMessage } from '../lib/api';
import type { Organization, OrgMember, OrgRole, Project } from '../types';

type ActiveView = 'board' | 'members';

export function DashboardPage() {
  const { user, logout } = useAuth();

  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [activeOrgId, setActiveOrgId] = useState<string>('');
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [view, setView] = useState<ActiveView>('board');

  const [loadingOrgs, setLoadingOrgs] = useState(true);
  const [error, setError] = useState('');

  // Quick-create form states
  const [showNewOrg, setShowNewOrg] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');

  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectKey, setNewProjectKey] = useState('');

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<OrgRole>('MEMBER');

  const activeOrg = orgs.find((o) => o.id === activeOrgId) ?? null;
  const activeProject = projects.find((p) => p._id === activeProjectId) ?? null;
  const canManage = activeOrg?.role === 'ADMIN' || activeOrg?.role === 'MANAGER';
  const isAdmin = activeOrg?.role === 'ADMIN';

  // Load user workspaces on mount
  useEffect(() => {
    api
      .get<{ organizations: Organization[] }>('/orgs')
      .then((res) => {
        setOrgs(res.data.organizations);
        if (res.data.organizations.length > 0) {
          setActiveOrgId(res.data.organizations[0].id);
        }
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load workspaces')))
      .finally(() => setLoadingOrgs(false));
  }, []);

  // Load projects & members whenever active workspace changes
  useEffect(() => {
    if (!activeOrgId) {
      setProjects([]);
      setMembers([]);
      setActiveProjectId('');
      return;
    }

    setError('');
    Promise.all([
      api.get<{ projects: Project[] }>(`/orgs/${activeOrgId}/projects`),
      api.get<{ members: OrgMember[] }>(`/orgs/${activeOrgId}/members`),
    ])
      .then(([projRes, memRes]) => {
        setProjects(projRes.data.projects);
        setMembers(memRes.data.members);
        setActiveProjectId(projRes.data.projects[0]?._id ?? '');
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load workspace data')));
  }, [activeOrgId]);

  async function handleCreateOrg(e: FormEvent) {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    setError('');
    try {
      const res = await api.post<{ organization: Organization }>('/orgs', {
        name: newOrgName.trim(),
      });
      setOrgs((prev) => [...prev, res.data.organization]);
      setActiveOrgId(res.data.organization.id);
      setNewOrgName('');
      setShowNewOrg(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create workspace'));
    }
  }

  async function handleCreateProject(e: FormEvent) {
    e.preventDefault();
    if (!activeOrgId || !newProjectName.trim() || !newProjectKey.trim()) return;
    setError('');
    try {
      const res = await api.post<{ project: Project }>(`/orgs/${activeOrgId}/projects`, {
        name: newProjectName.trim(),
        key: newProjectKey.trim().toUpperCase(),
      });
      setProjects((prev) => [res.data.project, ...prev]);
      setActiveProjectId(res.data.project._id);
      setView('board');
      setNewProjectName('');
      setNewProjectKey('');
      setShowNewProject(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create project'));
    }
  }

  async function handleInviteMember(e: FormEvent) {
    e.preventDefault();
    if (!activeOrgId || !inviteEmail.trim()) return;
    setError('');
    try {
      const res = await api.post<{ member: OrgMember }>(`/orgs/${activeOrgId}/members`, {
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      setMembers((prev) => [...prev, res.data.member]);
      setInviteEmail('');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not add member'));
    }
  }

  async function handleRoleChange(targetUserId: string, role: OrgRole) {
    if (!activeOrgId) return;
    setError('');
    try {
      await api.patch(`/orgs/${activeOrgId}/members/${targetUserId}`, { role });
      setMembers((prev) =>
        prev.map((m) => (m.userId === targetUserId ? { ...m, role } : m))
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update role'));
    }
  }

  async function handleRemoveMember(targetUserId: string) {
    if (!activeOrgId) return;
    setError('');
    try {
      await api.delete(`/orgs/${activeOrgId}/members/${targetUserId}`);
      setMembers((prev) => prev.filter((m) => m.userId !== targetUserId));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not remove member'));
    }
  }

  if (loadingOrgs) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center text-sm">
        Loading workspace...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-zinc-800/80 bg-zinc-900/50 flex flex-col">
        {/* Brand */}
        <div className="h-14 px-4 border-b border-zinc-800/80 flex items-center gap-2.5">
          <div className="h-7 w-7 rounded-lg bg-indigo-600 flex items-center justify-center">
            <Layers className="h-4 w-4 text-white" />
          </div>
          <span className="font-semibold tracking-tight text-sm">SprintFlow</span>
        </div>

        {/* Workspace Switcher */}
        <div className="p-3 border-b border-zinc-800/80">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
              Workspace
            </span>
            <button
              onClick={() => setShowNewOrg((v) => !v)}
              className="text-zinc-400 hover:text-zinc-100 p-0.5 rounded cursor-pointer"
              title="New workspace"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {orgs.length > 0 ? (
            <select
              value={activeOrgId}
              onChange={(e) => setActiveOrgId(e.target.value)}
              className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-2 text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
            >
              {orgs.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name} ({org.role})
                </option>
              ))}
            </select>
          ) : (
            <p className="text-xs text-zinc-500">No workspace yet</p>
          )}

          {showNewOrg && (
            <form onSubmit={handleCreateOrg} className="mt-2 space-y-2">
              <input
                type="text"
                required
                placeholder="Workspace name"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                className="w-full rounded-md bg-zinc-950 border border-zinc-700 px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="w-full rounded-md bg-indigo-600 hover:bg-indigo-500 py-1.5 text-xs font-medium cursor-pointer"
              >
                Create Workspace
              </button>
            </form>
          )}
        </div>

        {/* Projects List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5 px-1">
              <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                Projects
              </span>
              {canManage && (
                <button
                  onClick={() => setShowNewProject((v) => !v)}
                  className="text-zinc-400 hover:text-zinc-100 p-0.5 rounded cursor-pointer"
                  title="New project"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {showNewProject && (
              <form
                onSubmit={handleCreateProject}
                className="mb-3 p-2.5 rounded-lg bg-zinc-950 border border-zinc-800 space-y-2"
              >
                <input
                  type="text"
                  required
                  placeholder="Project name"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1.5 text-xs focus:outline-none focus:border-indigo-500"
                />
                <input
                  type="text"
                  required
                  maxLength={8}
                  placeholder="Key (e.g. WEB)"
                  value={newProjectKey}
                  onChange={(e) => setNewProjectKey(e.target.value.toUpperCase())}
                  className="w-full rounded bg-zinc-900 border border-zinc-700 px-2 py-1.5 text-xs uppercase focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="w-full rounded bg-indigo-600 hover:bg-indigo-500 py-1.5 text-xs font-medium cursor-pointer"
                >
                  Create Project
                </button>
              </form>
            )}

            <div className="space-y-1">
              {projects.map((project) => {
                const selected = view === 'board' && project._id === activeProjectId;
                return (
                  <button
                    key={project._id}
                    onClick={() => {
                      setActiveProjectId(project._id);
                      setView('board');
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm transition cursor-pointer ${
                      selected
                        ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                        : 'text-zinc-300 hover:bg-zinc-800/70'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <FolderKanban className="h-4 w-4 shrink-0" />
                      <span className="truncate">{project.name}</span>
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">
                      {project.key}
                    </span>
                  </button>
                );
              })}

              {activeOrg && projects.length === 0 && (
                <p className="text-xs text-zinc-500 px-2 py-1">No projects in this workspace.</p>
              )}
            </div>
          </div>

          {/* Workspace Nav */}
          {activeOrg && (
            <div>
              <span className="block px-1 mb-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                Organization
              </span>
              <button
                onClick={() => setView('members')}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm transition cursor-pointer ${
                  view === 'members'
                    ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                    : 'text-zinc-300 hover:bg-zinc-800/70'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Team Members
                </span>
                <span className="text-xs text-zinc-400">{members.length}</span>
              </button>
            </div>
          )}
        </div>

        {/* User Footer */}
        <div className="p-3 border-t border-zinc-800/80 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-zinc-400 truncate">{user?.email}</p>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-zinc-800 transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-14 px-6 border-b border-zinc-800/80 flex items-center justify-between bg-zinc-900/30">
          <div className="flex items-center gap-2 text-sm">
            <Building2 className="h-4 w-4 text-zinc-400" />
            <span className="text-zinc-400">{activeOrg?.name ?? 'No Workspace'}</span>
            {view === 'board' && activeProject && (
              <>
                <span className="text-zinc-600">/</span>
                <span className="font-medium text-zinc-100">{activeProject.name}</span>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                  {activeProject.key}
                </span>
              </>
            )}
            {view === 'members' && (
              <>
                <span className="text-zinc-600">/</span>
                <span className="font-medium text-zinc-100">Team Members</span>
              </>
            )}
          </div>

          {activeOrg && (
            <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300">
              <Shield className="h-3.5 w-3.5 text-indigo-400" />
              Role: {activeOrg.role}
            </span>
          )}
        </header>

        {error && (
          <div className="mx-6 mt-4 rounded-lg bg-red-500/10 border border-red-500/30 px-4 py-2.5 text-sm text-red-300">
            {error}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 p-6 overflow-y-auto">
          {!activeOrg ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto">
              <Building2 className="h-10 w-10 text-zinc-600 mb-3" />
              <h2 className="text-lg font-medium mb-1">Create your first workspace</h2>
              <p className="text-sm text-zinc-400 mb-4">
                Workspaces isolate projects, issues, and team permissions for each organization.
              </p>
              <button
                onClick={() => setShowNewOrg(true)}
                className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-medium cursor-pointer"
              >
                New Workspace
              </button>
            </div>
          ) : view === 'members' ? (
            <div className="max-w-3xl space-y-6">
              <div>
                <h1 className="text-xl font-semibold">Team Members</h1>
                <p className="text-sm text-zinc-400">
                  Manage workspace access and Role-Based Access Control (RBAC).
                </p>
              </div>

              {canManage && (
                <form
                  onSubmit={handleInviteMember}
                  className="p-4 rounded-xl bg-zinc-900/70 border border-zinc-800 flex flex-wrap gap-3 items-end"
                >
                  <div className="flex-1 min-w-52">
                    <label className="block text-xs text-zinc-400 mb-1">
                      Add registered user by email
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="teammate@sprintflow.dev"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Role</label>
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as OrgRole)}
                      className="rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                    >
                      <option value="MEMBER">Member</option>
                      <option value="MANAGER">Manager</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-medium cursor-pointer"
                  >
                    <UserPlus className="h-4 w-4" />
                    Add Member
                  </button>
                </form>
              )}

              <div className="rounded-xl border border-zinc-800 overflow-hidden bg-zinc-900/40">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-900 border-b border-zinc-800 text-xs uppercase text-zinc-400">
                    <tr>
                      <th className="px-4 py-3">Member</th>
                      <th className="px-4 py-3">Role</th>
                      {isAdmin && <th className="px-4 py-3 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/80">
                    {members.map((member) => (
                      <tr key={member.userId}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-zinc-100">{member.name}</p>
                          <p className="text-xs text-zinc-400">{member.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          {isAdmin && member.userId !== user?.id ? (
                            <select
                              value={member.role}
                              onChange={(e) =>
                                handleRoleChange(member.userId, e.target.value as OrgRole)
                              }
                              className="rounded bg-zinc-950 border border-zinc-700 px-2 py-1 text-xs"
                            >
                              <option value="MEMBER">MEMBER</option>
                              <option value="MANAGER">MANAGER</option>
                              <option value="ADMIN">ADMIN</option>
                            </select>
                          ) : (
                            <span className="text-xs font-mono px-2 py-1 rounded bg-zinc-800 text-zinc-300">
                              {member.role}
                            </span>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="px-4 py-3 text-right">
                            {member.userId !== user?.id && (
                              <button
                                onClick={() => handleRemoveMember(member.userId)}
                                className="p-1.5 rounded text-zinc-400 hover:text-red-400 hover:bg-zinc-800 cursor-pointer"
                                title="Remove member"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : !activeProject ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto">
              <FolderKanban className="h-10 w-10 text-zinc-600 mb-3" />
              <h2 className="text-lg font-medium mb-1">No project selected</h2>
              <p className="text-sm text-zinc-400">
                Create a project in the sidebar to start tracking sprint issues.
              </p>
            </div>
          ) : (
            <KanbanBoard
              orgId={activeOrg.id}
              projectId={activeProject._id}
              members={members}
              canDelete={canManage}
            />
          )}
        </div>
      </main>
    </div>
  );
}