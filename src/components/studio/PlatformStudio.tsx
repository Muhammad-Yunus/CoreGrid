import React, { useState } from 'react';
import { Database, GitBranch, Scale, Shield } from 'lucide-react';
import { CoreGridWorkspace, RoleId } from '../../types/coregrid';
import { AclGitOpsTab } from './AclGitOpsTab';
import { DataModelerTab } from './DataModelerTab';
import { FlowEngineTab } from './FlowEngineTab';
import { RuleEngineTab } from './RuleEngineTab';

export type StudioTab = 'data_modeler' | 'rule_engine' | 'flow_engine' | 'acl_gitops';

interface PlatformStudioProps {
  workspace: CoreGridWorkspace;
  role: RoleId;
  activeTab: StudioTab;
  onChangeTab: (tab: StudioTab) => void;
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
}

const TABS: Array<{ id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'data_modeler', label: 'Data Modeler', icon: Database },
  { id: 'rule_engine', label: 'Rule Engine', icon: Scale },
  { id: 'flow_engine', label: 'Flow Engine', icon: GitBranch },
  { id: 'acl_gitops', label: 'ACL & GitOps YAML', icon: Shield },
];

export const PlatformStudio: React.FC<PlatformStudioProps> = ({
  workspace,
  role,
  activeTab,
  onChangeTab,
  onUpdateWorkspace,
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
        {activeTab === 'acl_gitops' && (
          <AclGitOpsTab
            workspace={workspace}
            onUpdateWorkspace={onUpdateWorkspace}
          />
        )}
      </div>
    </div>
  );
};
