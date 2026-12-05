import React from 'react';
import { Database, GitBranch, History, Scale, Shield, SlidersHorizontal } from 'lucide-react';
import {
  CommitDiffItem,
  CoreGridWorkspace,
  RoleId,
  VersioningSettings,
  WorkspaceCommit,
} from '../../types/coregrid';
import { AclTab } from './AclTab';
import { DataModelerTab } from './DataModelerTab';
import { FlowEngineTab } from './FlowEngineTab';
import { IntegrationsVaultPanel } from './IntegrationsVaultPanel';
import { RuleEngineTab } from './RuleEngineTab';
import { VersioningTab } from './VersioningTab';

export type StudioTab =
  | 'data_modeler'
  | 'rule_engine'
  | 'flow_engine'
  | 'acl'
  | 'versioning'
  | 'configuration';

interface PlatformStudioProps {
  workspace: CoreGridWorkspace;
  role: RoleId;
  activeTab: StudioTab;
  onChangeTab: (tab: StudioTab) => void;
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
  commits: WorkspaceCommit[];
  headCommit: WorkspaceCommit | null;
  workingDiff: { changeCount: number; items: CommitDiffItem[] };
  suggestedCommitMessage: string;
  versionSettings: VersioningSettings;
  onUpdateVersionSettings: (next: VersioningSettings) => void;
  onCommit: (message?: string, type?: 'manual' | 'autocommit') => void;
  onRollback: (commitId: string) => boolean;
  onApplyImportedSchema: (next: CoreGridWorkspace, commitMsg?: string) => void;
}

const TABS: Array<{
  id: StudioTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'data_modeler', label: 'Data Modeler', icon: Database },
  { id: 'rule_engine', label: 'Rule Engine', icon: Scale },
  { id: 'flow_engine', label: 'Flow Engine', icon: GitBranch },
  { id: 'acl', label: 'ACL', icon: Shield },
  { id: 'versioning', label: 'Versioning', icon: History },
  { id: 'configuration', label: 'Configuration', icon: SlidersHorizontal },
];

export const PlatformStudio: React.FC<PlatformStudioProps> = ({
  workspace,
  role,
  activeTab,
  onChangeTab,
  onUpdateWorkspace,
  commits,
  headCommit,
  workingDiff,
  suggestedCommitMessage,
  versionSettings,
  onUpdateVersionSettings,
  onCommit,
  onRollback,
  onApplyImportedSchema,
}) => {
  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Studio Sub-Navigation Bar */}
      <div className="bg-white border-b border-slate-200 px-6 flex items-center gap-6 overflow-x-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`inline-flex items-center gap-2 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.id === 'versioning' && workingDiff.changeCount > 0 && (
                <span className="text-[11px] font-mono tabular-nums text-amber-700">
                  · {workingDiff.changeCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Studio Tab Content */}
      <div className="flex flex-1 min-h-0">
        {activeTab === 'data_modeler' && (
          <DataModelerTab
            workspace={workspace}
            role={role}
            onUpdateWorkspace={onUpdateWorkspace}
          />
        )}
        {activeTab === 'rule_engine' && (
          <RuleEngineTab
            workspace={workspace}
            role={role}
            onUpdateWorkspace={onUpdateWorkspace}
          />
        )}
        {activeTab === 'flow_engine' && (
          <FlowEngineTab
            workspace={workspace}
            role={role}
            onUpdateWorkspace={onUpdateWorkspace}
          />
        )}
        {activeTab === 'acl' && (
          <AclTab workspace={workspace} onUpdateWorkspace={onUpdateWorkspace} />
        )}
        {activeTab === 'versioning' && (
          <VersioningTab
            workspace={workspace}
            commits={commits}
            headCommit={headCommit}
            workingDiff={workingDiff}
            suggestedCommitMessage={suggestedCommitMessage}
            versionSettings={versionSettings}
            onUpdateSettings={onUpdateVersionSettings}
            onCommit={onCommit}
            onRollback={onRollback}
            onApplyImportedSchema={onApplyImportedSchema}
          />
        )}
        {activeTab === 'configuration' && (
          <IntegrationsVaultPanel
            workspace={workspace}
            onUpdateWorkspace={onUpdateWorkspace}
            mode="tab"
          />
        )}
      </div>
    </div>
  );
};
