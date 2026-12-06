import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  FolderTree,
  Globe,
  SlidersHorizontal,
  UserCog,
  Users,
} from 'lucide-react';
import {
  GlobalOrgDirectory,
  IntegrationConfig,
  PlatformRoleId,
  PlatformUser,
} from '../../types/coregrid';
import { IntegrationsVaultPanel } from '../studio/IntegrationsVaultPanel';
import { PlatformTab } from '../studio/PlatformTab';
import { AppUserDirectoryTab } from './AppUserDirectoryTab';

export type CentralConfigSubMenu = 'configuration' | 'users' | 'app_user_directory';

interface CentralizePlatformConfigPageProps {
  globalConfigs: IntegrationConfig[];
  onUpdateGlobalConfigs: (next: IntegrationConfig[]) => void;
  globalOrgDirectory: GlobalOrgDirectory;
  onUpdateGlobalOrgDirectory: (
    updater: GlobalOrgDirectory | ((prev: GlobalOrgDirectory) => GlobalOrgDirectory)
  ) => void;
  platformUsers: PlatformUser[];
  activePlatformUser: PlatformUser | null;
  isPlatformAdmin: boolean;
  onRegisterPlatformUser: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; user?: PlatformUser }>;
  onAssignPlatformRole: (
    targetUserId: string,
    nextRole: PlatformRoleId
  ) => Promise<{ ok: boolean; error?: string }>;
  onRemovePlatformUser: (
    targetUserId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onBack: () => void;
  initialSubMenu?: CentralConfigSubMenu;
}

export const CentralizePlatformConfigPage: React.FC<CentralizePlatformConfigPageProps> = ({
  globalConfigs,
  onUpdateGlobalConfigs,
  globalOrgDirectory,
  onUpdateGlobalOrgDirectory,
  platformUsers,
  activePlatformUser,
  isPlatformAdmin,
  onRegisterPlatformUser,
  onAssignPlatformRole,
  onRemovePlatformUser,
  onBack,
  initialSubMenu = 'configuration',
}) => {
  const [activeSubMenu, setActiveSubMenu] = useState<CentralConfigSubMenu>(initialSubMenu);

  useEffect(() => {
    setActiveSubMenu(initialSubMenu);
  }, [initialSubMenu]);

  const appUsersCount = platformUsers.filter((u) => u.platformRole === 'APP_USERS').length;

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-slate-50">
      {/* Dedicated Global Platform Page Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Workspace</span>
          </button>

          <div className="h-5 w-px bg-slate-200 hidden sm:block" />

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <UserCog className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm font-bold text-slate-900 truncate">
                  Centralize Platform Configuration
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200 rounded">
                  <Globe className="w-3 h-3" />
                  Global · Cross-Workspace
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate">
                Pengaturan global platform (Integration Vault, User Governance &amp; App User Directory).
              </p>
            </div>
          </div>
        </div>

        {/* Sub-Menus: Configuration, Users & App User Directory */}
        <div className="flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveSubMenu('configuration')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeSubMenu === 'configuration'
                ? 'bg-white text-blue-700 shadow-xs border border-blue-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Configuration</span>
            <span className="font-mono text-[10px] text-slate-400">
              ({globalConfigs.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubMenu('users')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeSubMenu === 'users'
                ? 'bg-white text-blue-700 shadow-xs border border-blue-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Users</span>
            <span className="font-mono text-[10px] text-slate-400">
              ({platformUsers.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubMenu('app_user_directory')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeSubMenu === 'app_user_directory'
                ? 'bg-white text-blue-700 shadow-xs border border-blue-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FolderTree className="w-3.5 h-3.5" />
            <span>App User Directory</span>
            <span className="font-mono text-[10px] text-slate-400">
              ({appUsersCount})
            </span>
          </button>
        </div>
      </div>

      {/* Sub-Menu Content */}
      <div className="flex flex-1 min-h-0">
        {activeSubMenu === 'configuration' && (
          <IntegrationsVaultPanel
            configs={globalConfigs}
            onUpdateConfigs={onUpdateGlobalConfigs}
            mode="tab"
          />
        )}
        {activeSubMenu === 'users' && (
          <PlatformTab
            platformUsers={platformUsers}
            activePlatformUser={activePlatformUser}
            isPlatformAdmin={isPlatformAdmin}
            onRegisterPlatformUser={onRegisterPlatformUser}
            onAssignPlatformRole={onAssignPlatformRole}
            onRemovePlatformUser={onRemovePlatformUser}
          />
        )}
        {activeSubMenu === 'app_user_directory' && (
          <AppUserDirectoryTab
            directory={globalOrgDirectory}
            platformUsers={platformUsers}
            onUpdateDirectory={onUpdateGlobalOrgDirectory}
          />
        )}
      </div>
    </div>
  );
};
