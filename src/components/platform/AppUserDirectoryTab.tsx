import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  FolderTree,
  Globe,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import {
  getDescendantGroupIds,
  getGroupPath,
  getGroupPathLabel,
} from '../../engine/coreEngine';
import {
  GlobalEmployeeProfile,
  GlobalOrgDirectory,
  OrgGroup,
  OrgGroupLevel,
  OrgPosition,
  PlatformUser,
} from '../../types/coregrid';

interface AppUserDirectoryTabProps {
  directory: GlobalOrgDirectory;
  platformUsers: PlatformUser[];
  onUpdateDirectory: (
    updater: GlobalOrgDirectory | ((prev: GlobalOrgDirectory) => GlobalOrgDirectory)
  ) => void;
}

type DirectorySubTab = 'groups' | 'positions' | 'employee';

const GROUP_LEVELS: Array<{ value: OrgGroupLevel; label: string }> = [
  { value: 'entity', label: 'Entity / PT' },
  { value: 'division', label: 'Division' },
  { value: 'department', label: 'Department' },
  { value: 'team', label: 'Team' },
  { value: 'unit', label: 'Unit' },
];

export const AppUserDirectoryTab: React.FC<AppUserDirectoryTabProps> = ({
  directory,
  platformUsers,
  onUpdateDirectory,
}) => {
  const orgGroups = directory.orgGroups ?? [];
  const positions = directory.positions ?? [];
  const employees = directory.employees ?? [];

  const appUsers = useMemo(
    () => platformUsers.filter((u) => u.platformRole === 'APP_USERS'),
    [platformUsers]
  );

  const employeeRows = useMemo(() => {
    return appUsers.map((user) => {
      const existing = employees.find(
        (e) =>
          e.userId === user.id ||
          (Boolean(e.email) && e.email.toLowerCase() === user.email.toLowerCase())
      );
      const profile: GlobalEmployeeProfile = existing
        ? {
            ...existing,
            userId: user.id,
            employeeName: user.name,
            email: user.email,
          }
        : {
            userId: user.id,
            employeeName: user.name,
            email: user.email,
            groupId: '',
            positionId: '',
          };
      return {
        user,
        assigned: Boolean(existing && (existing.groupId || existing.positionId)),
        profile,
      };
    });
  }, [appUsers, employees]);

  const [subTab, setSubTab] = useState<DirectorySubTab>('groups');
  const [search, setSearch] = useState('');

  // New Org Group form
  const [newGroupCode, setNewGroupCode] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupLevel, setNewGroupLevel] = useState<OrgGroupLevel>('department');
  const [newGroupParentId, setNewGroupParentId] = useState<string>('');
  const [newGroupDesc, setNewGroupDesc] = useState('');

  // New Position form
  const [newPosCode, setNewPosCode] = useState('');
  const [newPosTitle, setNewPosTitle] = useState('');
  const [newPosRank, setNewPosRank] = useState(50);
  const [newPosGroupId, setNewPosGroupId] = useState('');

  const sortedOrgGroups = useMemo(() => {
    const depthMap = new Map<string, number>();
    const pathLabelMap = new Map<string, string>();
    const holder = { orgGroups };
    orgGroups.forEach((g) => {
      depthMap.set(g.id, Math.max(0, getGroupPath(holder, g.id).length - 1));
      pathLabelMap.set(g.id, getGroupPathLabel(holder, g.id));
    });
    return {
      list: [...orgGroups].sort((a, b) =>
        (pathLabelMap.get(a.id) ?? a.name).localeCompare(pathLabelMap.get(b.id) ?? b.name)
      ),
      depthMap,
      pathLabelMap,
    };
  }, [orgGroups]);

  const filteredOrgGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sortedOrgGroups.list;
    return sortedOrgGroups.list.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.code.toLowerCase().includes(q) ||
        g.level.toLowerCase().includes(q) ||
        (sortedOrgGroups.pathLabelMap.get(g.id) ?? '').toLowerCase().includes(q)
    );
  }, [sortedOrgGroups, search]);

  const filteredPositions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...positions].sort((a, b) => b.levelRank - a.levelRank);
    if (!q) return sorted;
    return sorted.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q)
    );
  }, [positions, search]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employeeRows;
    return employeeRows.filter(({ user, profile }) => {
      const grpLabel = profile.groupId
        ? sortedOrgGroups.pathLabelMap.get(profile.groupId) ?? ''
        : '';
      const posTitle = profile.positionId
        ? positions.find((p) => p.id === profile.positionId)?.title ?? ''
        : '';
      return (
        user.name.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q) ||
        grpLabel.toLowerCase().includes(q) ||
        posTitle.toLowerCase().includes(q)
      );
    });
  }, [employeeRows, search, sortedOrgGroups.pathLabelMap, positions]);

  const handleAddOrgGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newGroupName.trim();
    if (!name) return;
    const code =
      newGroupCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_') ||
      name.slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const group: OrgGroup = {
      id: `grp_${Date.now()}_${Math.floor(Math.random() * 100)}`,
      code,
      name,
      level: newGroupLevel,
      parentGroupId: newGroupParentId || null,
      description: newGroupDesc.trim() || undefined,
    };
    onUpdateDirectory((prev) => ({
      ...prev,
      orgGroups: [...prev.orgGroups, group],
    }));
    setNewGroupCode('');
    setNewGroupName('');
    setNewGroupDesc('');
  };

  const handleUpdateOrgGroup = (groupId: string, patch: Partial<OrgGroup>) => {
    if (patch.parentGroupId) {
      const descendants = new Set(getDescendantGroupIds({ orgGroups }, groupId));
      if (descendants.has(patch.parentGroupId)) {
        return; // Prevent cycle
      }
    }
    onUpdateDirectory((prev) => ({
      ...prev,
      orgGroups: prev.orgGroups.map((g) => (g.id === groupId ? { ...g, ...patch } : g)),
    }));
  };

  const handleDeleteOrgGroup = (groupId: string) => {
    onUpdateDirectory((prev) => {
      const deleted = prev.orgGroups.find((g) => g.id === groupId);
      const parentFallback = deleted?.parentGroupId ?? null;
      return {
        ...prev,
        orgGroups: prev.orgGroups
          .filter((g) => g.id !== groupId)
          .map((g) =>
            g.parentGroupId === groupId ? { ...g, parentGroupId: parentFallback } : g
          ),
        positions: prev.positions.map((p) =>
          p.groupId === groupId ? { ...p, groupId: parentFallback ?? undefined } : p
        ),
        employees: prev.employees.map((emp) => ({
          ...emp,
          groupId: emp.groupId === groupId ? parentFallback ?? '' : emp.groupId,
          extraGroupIds: (emp.extraGroupIds ?? []).filter((id) => id !== groupId),
        })),
      };
    });
  };

  const handleAddPosition = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newPosTitle.trim();
    if (!title) return;
    const code =
      newPosCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_') ||
      title.slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const pos: OrgPosition = {
      id: `pos_${Date.now()}_${Math.floor(Math.random() * 100)}`,
      code,
      title,
      levelRank: Math.min(100, Math.max(1, Number(newPosRank) || 50)),
      groupId: newPosGroupId || undefined,
    };
    onUpdateDirectory((prev) => ({
      ...prev,
      positions: [...prev.positions, pos],
    }));
    setNewPosCode('');
    setNewPosTitle('');
  };

  const handleUpdatePosition = (posId: string, patch: Partial<OrgPosition>) => {
    onUpdateDirectory((prev) => ({
      ...prev,
      positions: prev.positions.map((p) => (p.id === posId ? { ...p, ...patch } : p)),
    }));
  };

  const handleDeletePosition = (posId: string) => {
    onUpdateDirectory((prev) => ({
      ...prev,
      positions: prev.positions.filter((p) => p.id !== posId),
      employees: prev.employees.map((emp) =>
        emp.positionId === posId ? { ...emp, positionId: '' } : emp
      ),
    }));
  };

  const handleUpsertEmployee = (
    user: PlatformUser,
    patch: Partial<Pick<GlobalEmployeeProfile, 'groupId' | 'positionId'>>
  ) => {
    onUpdateDirectory((prev) => {
      const current = prev.employees.find(
        (e) =>
          e.userId === user.id ||
          (Boolean(e.email) && e.email.toLowerCase() === user.email.toLowerCase())
      );
      const nextProfile: GlobalEmployeeProfile = {
        userId: user.id,
        employeeName: user.name,
        email: user.email,
        groupId: patch.groupId ?? current?.groupId ?? '',
        positionId: patch.positionId ?? current?.positionId ?? '',
        extraGroupIds: current?.extraGroupIds,
      };
      const filtered = prev.employees.filter(
        (e) =>
          e.userId !== user.id &&
          !(Boolean(e.email) && e.email.toLowerCase() === user.email.toLowerCase())
      );
      return {
        ...prev,
        employees: [...filtered, nextProfile],
      };
    });
  };

  const handleClearEmployeeAssignment = (user: PlatformUser) => {
    onUpdateDirectory((prev) => ({
      ...prev,
      employees: prev.employees.filter(
        (e) =>
          e.userId !== user.id &&
          !(Boolean(e.email) && e.email.toLowerCase() === user.email.toLowerCase())
      ),
    }));
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Global Directory Context Header */}
        <div className="bg-white border border-slate-200 rounded-lg px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
              <FolderTree className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                App User Directory — Org Groups, Positions &amp; Employee
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Global organization master data across all workspaces. Define cascading Org Groups,
                Positions, and each App User&apos;s organizational placement without binding to any
                workspace role.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md shrink-0">
            <Globe className="w-3.5 h-3.5" />
            Global Master Data · All Workspaces
          </span>
        </div>

        {/* Main Directory Card */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {/* Inner Sub-Tab Bar */}
          <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              {(
                [
                  {
                    id: 'groups',
                    label: `Org Groups (${orgGroups.length})`,
                    icon: Building2,
                  },
                  {
                    id: 'positions',
                    label: `Positions (${positions.length})`,
                    icon: Briefcase,
                  },
                  {
                    id: 'employee',
                    label: `Employee (${appUsers.length})`,
                    icon: Users,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = subTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setSubTab(tab.id);
                      setSearch('');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  subTab === 'groups'
                    ? 'Filter org groups...'
                    : subTab === 'positions'
                    ? 'Filter positions...'
                    : 'Filter employees...'
                }
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* SUB-TAB 1: Org Groups (Global) */}
          {subTab === 'groups' && (
            <div>
              <div className="px-5 py-3 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900">
                  Cascading Organization Groups (Entity › Division › Department › Team › Unit)
                </h3>
                <p className="text-xs text-slate-500">
                  Shared across every workspace so ACL role mappings, row predicates, and approval gates reference one consistent company org chart.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4">Hierarchy Path</th>
                      <th className="py-2.5 px-3">Code</th>
                      <th className="py-2.5 px-3">Group Name</th>
                      <th className="py-2.5 px-3">Level</th>
                      <th className="py-2.5 px-3">Parent Group</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredOrgGroups.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          No org groups found. Add an Entity, Division, or Department below.
                        </td>
                      </tr>
                    ) : (
                      filteredOrgGroups.map((g) => {
                        const depth = sortedOrgGroups.depthMap.get(g.id) ?? 0;
                        const descendants = new Set(getDescendantGroupIds({ orgGroups }, g.id));
                        return (
                          <tr key={g.id} className="hover:bg-slate-50/60">
                            <td className="py-2.5 px-4">
                              <div
                                className="font-medium text-slate-800 flex items-center gap-1.5"
                                style={{ paddingLeft: `${depth * 14}px` }}
                              >
                                {depth > 0 && <span className="text-slate-400 font-mono">└─</span>}
                                <span>{g.name}</span>
                              </div>
                              <div className="text-[11px] font-mono text-slate-400 truncate max-w-[300px]">
                                {sortedOrgGroups.pathLabelMap.get(g.id)}
                              </div>
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="text"
                                value={g.code}
                                onChange={(e) =>
                                  handleUpdateOrgGroup(g.id, {
                                    code: e.target.value.toUpperCase(),
                                  })
                                }
                                className="w-24 px-2 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="text"
                                value={g.name}
                                onChange={(e) =>
                                  handleUpdateOrgGroup(g.id, { name: e.target.value })
                                }
                                className="w-44 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <select
                                value={g.level}
                                onChange={(e) =>
                                  handleUpdateOrgGroup(g.id, {
                                    level: e.target.value as OrgGroupLevel,
                                  })
                                }
                                className="px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                              >
                                {GROUP_LEVELS.map((lv) => (
                                  <option key={lv.value} value={lv.value}>
                                    {lv.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-2.5 px-3">
                              <select
                                value={g.parentGroupId ?? ''}
                                onChange={(e) =>
                                  handleUpdateOrgGroup(g.id, {
                                    parentGroupId: e.target.value || null,
                                  })
                                }
                                className="w-52 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                              >
                                <option value="">(Root Entity)</option>
                                {sortedOrgGroups.list
                                  .filter((cand) => !descendants.has(cand.id))
                                  .map((cand) => (
                                    <option key={cand.id} value={cand.id}>
                                      {sortedOrgGroups.pathLabelMap.get(cand.id)}
                                    </option>
                                  ))}
                              </select>
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteOrgGroup(g.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                                title="Delete group"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <form
                onSubmit={handleAddOrgGroup}
                className="p-4 border-t border-slate-200 bg-slate-50/60 flex flex-wrap items-end gap-2.5"
              >
                <div className="w-28">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Code</label>
                  <input
                    type="text"
                    value={newGroupCode}
                    onChange={(e) => setNewGroupCode(e.target.value)}
                    placeholder="OPS_SUB"
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="w-48">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Group Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="e.g. Logistics Squad"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="w-36">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Level</label>
                  <select
                    value={newGroupLevel}
                    onChange={(e) => setNewGroupLevel(e.target.value as OrgGroupLevel)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    {GROUP_LEVELS.map((lv) => (
                      <option key={lv.value} value={lv.value}>
                        {lv.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-56">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Parent Group
                  </label>
                  <select
                    value={newGroupParentId}
                    onChange={(e) => setNewGroupParentId(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="">(Root / Top Entity)</option>
                    {sortedOrgGroups.list.map((g) => (
                      <option key={g.id} value={g.id}>
                        {sortedOrgGroups.pathLabelMap.get(g.id)} ({g.level})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 min-w-[160px]">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={newGroupDesc}
                    onChange={(e) => setNewGroupDesc(e.target.value)}
                    placeholder="Optional notes..."
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Group
                </button>
              </form>
            </div>
          )}

          {/* SUB-TAB 2: Positions (Global) */}
          {subTab === 'positions' && (
            <div>
              <div className="px-5 py-3 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900">
                  Global Positions Registry ({positions.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Define company-wide structural job titles (e.g. VP Engineering, Finance Controller, Procurement Lead) and rank. Map Positions to workspace roles inside each workspace&apos;s ACL › Members tab.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4">Code</th>
                      <th className="py-2.5 px-3">Position Title</th>
                      <th className="py-2.5 px-3">Level Rank</th>
                      <th className="py-2.5 px-3">Home Org Group</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredPositions.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400">
                          No positions defined yet. Add a Position below.
                        </td>
                      </tr>
                    ) : (
                      filteredPositions.map((pos) => (
                        <tr key={pos.id} className="hover:bg-slate-50/60">
                          <td className="py-2.5 px-4">
                            <input
                              type="text"
                              value={pos.code}
                              onChange={(e) =>
                                handleUpdatePosition(pos.id, {
                                  code: e.target.value.toUpperCase(),
                                })
                              }
                              className="w-28 px-2 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="text"
                              value={pos.title}
                              onChange={(e) =>
                                handleUpdatePosition(pos.id, { title: e.target.value })
                              }
                              className="w-60 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={pos.levelRank}
                              onChange={(e) =>
                                handleUpdatePosition(pos.id, {
                                  levelRank: Number(e.target.value) || 50,
                                })
                              }
                              className="w-20 px-2 py-1 text-xs font-mono tabular-nums border border-slate-200 rounded bg-white"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <select
                              value={pos.groupId ?? ''}
                              onChange={(e) =>
                                handleUpdatePosition(pos.id, {
                                  groupId: e.target.value || undefined,
                                })
                              }
                              className="w-60 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                            >
                              <option value="">Global / Unbound</option>
                              {sortedOrgGroups.list.map((g) => (
                                <option key={g.id} value={g.id}>
                                  {sortedOrgGroups.pathLabelMap.get(g.id)}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeletePosition(pos.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <form
                onSubmit={handleAddPosition}
                className="p-4 border-t border-slate-200 bg-slate-50/60 flex flex-wrap items-end gap-2.5"
              >
                <div className="w-32">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Code</label>
                  <input
                    type="text"
                    value={newPosCode}
                    onChange={(e) => setNewPosCode(e.target.value)}
                    placeholder="DIR_OPS"
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="w-56">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Position Title
                  </label>
                  <input
                    type="text"
                    required
                    value={newPosTitle}
                    onChange={(e) => setNewPosTitle(e.target.value)}
                    placeholder="e.g. Ops Supervisor"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="w-24">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Level Rank
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={newPosRank}
                    onChange={(e) => setNewPosRank(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="w-56">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Home Org Group
                  </label>
                  <select
                    value={newPosGroupId}
                    onChange={(e) => setNewPosGroupId(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="">Global / Any</option>
                    {sortedOrgGroups.list.map((g) => (
                      <option key={g.id} value={g.id}>
                        {sortedOrgGroups.pathLabelMap.get(g.id)}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-amber-600 rounded-md hover:bg-amber-700 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Position
                </button>
              </form>
            </div>
          )}

          {/* SUB-TAB 3: Employee (Global App User -> Org Group & Position Master Data) */}
          {subTab === 'employee' && (
            <div>
              <div className="px-5 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Employee Directory — App Users ({appUsers.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Master data sourced from registered <strong className="text-slate-700">App Users</strong>. Assign each employee&apos;s global Primary Org Group and Position. Per-workspace App Role mapping is configured in each workspace&apos;s <strong className="text-slate-700">ACL › Members</strong> tab.
                  </p>
                </div>
                <span className="text-[11px] font-mono text-slate-500 bg-slate-100 border border-slate-200 rounded px-2.5 py-1">
                  Global · No Workspace Role Binding
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4">Employee (App User)</th>
                      <th className="py-2.5 px-3">Email</th>
                      <th className="py-2.5 px-3">Primary Org Group</th>
                      <th className="py-2.5 px-3">Position</th>
                      <th className="py-2.5 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredEmployees.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400">
                          {appUsers.length === 0
                            ? 'No users with platform role "App Users" registered yet. Register or assign App Users in the Users tab.'
                            : `No employees match "${search}".`}
                        </td>
                      </tr>
                    ) : (
                      filteredEmployees.map(({ user, assigned, profile }) => (
                        <tr key={user.id} className="hover:bg-slate-50/60">
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-slate-900">{user.name}</span>
                              <span className="text-[10px] font-mono text-slate-400">
                                #{user.registrationOrder ?? '—'}
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-500">
                            {user.email}
                          </td>
                          <td className="py-2.5 px-3">
                            <select
                              value={profile.groupId}
                              onChange={(e) =>
                                handleUpsertEmployee(user, { groupId: e.target.value })
                              }
                              className="w-64 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                            >
                              <option value="">Unassigned</option>
                              {sortedOrgGroups.list.map((g) => (
                                <option key={g.id} value={g.id}>
                                  {sortedOrgGroups.pathLabelMap.get(g.id)}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-3">
                            <select
                              value={profile.positionId}
                              onChange={(e) =>
                                handleUpsertEmployee(user, { positionId: e.target.value })
                              }
                              className="w-56 px-2 py-1 text-xs border border-slate-200 rounded bg-white"
                            >
                              <option value="">Unassigned</option>
                              {positions.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.title} (L{p.levelRank})
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            {assigned ? (
                              <button
                                type="button"
                                onClick={() => handleClearEmployeeAssignment(user)}
                                title="Clear global org group & position"
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-slate-500 hover:text-rose-600 border border-slate-200 rounded bg-white hover:border-rose-200"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Clear
                              </button>
                            ) : (
                              <span className="text-[11px] font-mono text-slate-400">
                                Unassigned
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/70 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
                <span>
                  User accounts are managed in the <strong className="text-slate-700">Users</strong> tab. Workspace-level role assignments (by User, Position, or Org Group) are configured inside <strong className="text-slate-700">Platform Studio › ACL › Members</strong>.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
