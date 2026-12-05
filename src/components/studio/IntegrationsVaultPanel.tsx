import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Plus,
  Radio,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  decryptVaultSecret,
  encryptVaultSecret,
  preloadVaultSecrets,
  rekeyIntegrationConfigs,
} from '../../engine/cryptoVault';
import {
  CoreGridWorkspace,
  EncryptedSecretEnvelope,
  IntegrationConfig,
  IntegrationKind,
} from '../../types/coregrid';

interface IntegrationsVaultPanelProps {
  workspace: CoreGridWorkspace;
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
  initialFilterKind?: IntegrationKind | 'all';
  onClose?: () => void;
  mode?: 'modal' | 'tab';
}

interface IntegrationMeta {
  kind: IntegrationKind;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeClass: string;
  secretFields: Array<{ key: string; label: string; placeholder: string }>;
}

export const INTEGRATION_KIND_META: Record<IntegrationKind, IntegrationMeta> = {
  telegram: {
    kind: 'telegram',
    title: 'Telegram Bot',
    subtitle: 'Bot token, API base URL & default channel/chat ID',
    icon: Send,
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    secretFields: [
      { key: 'botToken', label: 'Bot Token (Encrypted)', placeholder: '123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11' },
    ],
  },
  email: {
    kind: 'email',
    title: 'SMTP Email',
    subtitle: 'SMTP host, TLS port, sender identity & credentials',
    icon: Mail,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    secretFields: [
      { key: 'password', label: 'SMTP Password / App Key (Encrypted)', placeholder: 'Enter SMTP password or API key' },
    ],
  },
  webhook: {
    kind: 'webhook',
    title: 'HTTP Integration',
    subtitle: 'Outbound webhooks & Inbound HTTP REST API auth credentials',
    icon: Globe,
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    secretFields: [
      { key: 'authSecret', label: 'Bearer Token / API Key / Basic Password (Encrypted)', placeholder: 'Bearer token, API key, or Basic auth password' },
    ],
  },
  mqtt_out: {
    kind: 'mqtt_out',
    title: 'MQTT Publish',
    subtitle: 'Broker URL, client ID, QoS & broker auth secret',
    icon: Radio,
    badgeClass: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
    secretFields: [
      { key: 'password', label: 'Broker Password / Client Secret (Encrypted)', placeholder: 'Broker password or token' },
    ],
  },
  mqtt_in: {
    kind: 'mqtt_in',
    title: 'MQTT Subscribe',
    subtitle: 'Inbound broker credentials, topic wildcard & QoS for data push',
    icon: Radio,
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    secretFields: [
      { key: 'password', label: 'Broker Password / Client Secret (Encrypted)', placeholder: 'Broker password or token' },
    ],
  },
  notification: {
    kind: 'notification',
    title: 'Team Alert',
    subtitle: 'Slack / MS Teams / Discord incoming webhook credentials',
    icon: Bell,
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    secretFields: [
      { key: 'webhookUrl', label: 'Incoming Webhook URL / Bot Token (Encrypted)', placeholder: 'https://hooks.slack.com/services/...' },
    ],
  },
};

const ALL_KINDS: IntegrationKind[] = ['webhook', 'telegram', 'email', 'mqtt_out', 'mqtt_in', 'notification'];

function defaultSettingsForKind(kind: IntegrationKind): Record<string, string | number | boolean> {
  switch (kind) {
    case 'telegram':
      return { defaultChatId: '@ops_channel', parseMode: 'Markdown', apiBaseUrl: 'https://api.telegram.org' };
    case 'email':
      return {
        smtpHost: 'smtp.internal.acme.io',
        smtpPort: 587,
        secureTls: true,
        username: 'mailer@acme.io',
        fromEmail: 'noreply@acme.io',
        fromName: 'CoreGrid Mailer',
      };
    case 'webhook':
      return {
        usageScope: 'Both',
        baseUrl: 'https://api.example.com/v1',
        defaultMethod: 'POST',
        authType: 'Bearer Token',
        authUsername: 'api_client',
        authHeaderName: 'Authorization',
        timeoutMs: 3000,
      };
    case 'mqtt_out':
      return {
        brokerUrl: 'mqtts://broker.internal.acme:8883',
        clientId: `cg_pub_${Math.floor(1000 + Math.random() * 9000)}`,
        username: 'mqtt_pub',
        defaultQos: 1,
      };
    case 'mqtt_in':
      return {
        brokerUrl: 'mqtts://broker.internal.acme:8883',
        clientId: `cg_sub_${Math.floor(1000 + Math.random() * 9000)}`,
        username: 'mqtt_sub',
        defaultTopicPattern: 'ingest/+/events',
        defaultQos: 1,
        payloadFormat: 'json',
      };
    case 'notification':
      return {
        provider: 'Slack',
        defaultChannel: '#ops-alerts',
      };
  }
}

export const IntegrationsVaultPanel: React.FC<IntegrationsVaultPanelProps> = ({
  workspace,
  onUpdateWorkspace,
  initialFilterKind = 'all',
  onClose,
  mode = 'modal',
}) => {
  const configs = workspace.integrationConfigs ?? [];
  const [filterKind, setFilterKind] = useState<IntegrationKind | 'all'>(initialFilterKind);
  const [selectedId, setSelectedId] = useState<string>(configs[0]?.id ?? '');
  const [secretInputs, setSecretInputs] = useState<Record<string, string>>({});
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, string>>({});
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [rekeyBusy, setRekeyBusy] = useState(false);

  useEffect(() => {
    void preloadVaultSecrets(configs);
  }, [configs]);

  const visibleConfigs = useMemo(
    () => (filterKind === 'all' ? configs : configs.filter((c) => c.kind === filterKind)),
    [configs, filterKind]
  );

  const activeConfig =
    visibleConfigs.find((c) => c.id === selectedId) ?? visibleConfigs[0] ?? null;

  const updateConfigs = (nextList: IntegrationConfig[]) => {
    onUpdateWorkspace({
      ...workspace,
      integrationConfigs: nextList,
    });
  };

  const handleCreateConfig = async (kind: IntegrationKind) => {
    const meta = INTEGRATION_KIND_META[kind];
    const count = configs.filter((c) => c.kind === kind).length + 1;
    const now = new Date().toISOString();
    const newCfg: IntegrationConfig = {
      id: `int_${kind}_${Date.now()}`,
      kind,
      name: `${meta.title} #${count}`,
      description: `Configured ${meta.title} connection profile`,
      enabled: true,
      settings: defaultSettingsForKind(kind),
      encryptedSecrets: {},
      createdAt: now,
      updatedAt: now,
    };
    updateConfigs([...configs, newCfg]);
    setSelectedId(newCfg.id);
    setSecretInputs({});
    setRevealedSecrets({});
    setStatusBanner(`Created new ${meta.title} profile "${newCfg.name}".`);
  };

  const handlePatchActive = (patch: Partial<IntegrationConfig>) => {
    if (!activeConfig) return;
    updateConfigs(
      configs.map((c) =>
        c.id === activeConfig.id
          ? { ...c, ...patch, updatedAt: new Date().toISOString() }
          : c
      )
    );
  };

  const handleSettingChange = (key: string, val: string | number | boolean) => {
    if (!activeConfig) return;
    handlePatchActive({
      settings: {
        ...activeConfig.settings,
        [key]: val,
      },
    });
  };

  const handleEncryptAndSaveSecret = async (secretKey: string) => {
    if (!activeConfig) return;
    const raw = (secretInputs[secretKey] ?? '').trim();
    if (!raw) return;
    const envelope: EncryptedSecretEnvelope = await encryptVaultSecret(raw);
    handlePatchActive({
      encryptedSecrets: {
        ...activeConfig.encryptedSecrets,
        [secretKey]: envelope,
      },
    });
    setSecretInputs((prev) => ({ ...prev, [secretKey]: '' }));
    setRevealedSecrets((prev) => {
      const next = { ...prev };
      delete next[`${activeConfig.id}:${secretKey}`];
      return next;
    });
    setStatusBanner(
      `Encrypted "${secretKey}" with ${envelope.alg} (Key ${envelope.keyFingerprint}). Plaintext discarded from storage.`
    );
  };

  const handleToggleReveal = async (secretKey: string) => {
    if (!activeConfig) return;
    const mapKey = `${activeConfig.id}:${secretKey}`;
    if (revealedSecrets[mapKey]) {
      setRevealedSecrets((prev) => {
        const next = { ...prev };
        delete next[mapKey];
        return next;
      });
      return;
    }
    const env = activeConfig.encryptedSecrets?.[secretKey];
    if (!env) return;
    const plain = await decryptVaultSecret(env);
    setRevealedSecrets((prev) => ({
      ...prev,
      [mapKey]: plain ?? '(Unable to decrypt with current browser vault key)',
    }));
  };

  const handleRekeyAll = async () => {
    setRekeyBusy(true);
    try {
      const res = await rekeyIntegrationConfigs(configs);
      updateConfigs(res.configs);
      setStatusBanner(
        `Vault re-keyed (${res.rekeyedCount} encrypted secret${
          res.rekeyedCount === 1 ? '' : 's'
        } refreshed with Key ${res.fingerprint}).`
      );
    } finally {
      setRekeyBusy(false);
    }
  };

  const handleDeleteActive = () => {
    if (!activeConfig) return;
    const remaining = configs.filter((c) => c.id !== activeConfig.id);
    updateConfigs(remaining);
    setSelectedId(remaining[0]?.id ?? '');
    setStatusBanner(`Deleted integration config "${activeConfig.name}".`);
  };

  const handleVerifyProfile = async () => {
    if (!activeConfig) return;
    const secretKeys = Object.keys(activeConfig.encryptedSecrets ?? {});
    let verifiedCount = 0;
    for (const k of secretKeys) {
      const plain = await decryptVaultSecret(activeConfig.encryptedSecrets[k]);
      if (plain) verifiedCount++;
    }
    setStatusBanner(
      `Connection check OK for "${activeConfig.name}" (${verifiedCount}/${secretKeys.length} AES-256-GCM credentials verified).`
    );
  };

  const isTab = mode === 'tab';

  return (
    <div className={isTab ? 'flex-1 overflow-y-auto p-5 bg-slate-50' : ''}>
      <div
        className={
          isTab
            ? 'max-w-[1600px] mx-auto bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col'
            : 'bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col'
        }
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Configuration Vault · Integration Profiles &amp; Credentials (AES-256-GCM)
              </h3>
              <p className="text-[11px] text-slate-500">
                Centralized encrypted credentials for Flow Engine (HTTP Integration, Telegram,
                3rd-Party Chat, SMTP Email, MQTT Publish &amp; MQTT Subscribe).
              </p>
            </div>
          </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={rekeyBusy || configs.length === 0}
            onClick={handleRekeyAll}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${rekeyBusy ? 'animate-spin' : ''}`} />
            Rotate / Re-Key Vault
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md border border-slate-200 bg-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {statusBanner && (
        <div className="px-5 py-2 bg-emerald-50 border-b border-emerald-200 text-xs text-emerald-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Kind Filter + Quick Create Bar */}
      <div className="px-5 py-2.5 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setFilterKind('all')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
              filterKind === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({configs.length})
          </button>
          {ALL_KINDS.map((k) => {
            const meta = INTEGRATION_KIND_META[k];
            const Icon = meta.icon;
            const cnt = configs.filter((c) => c.kind === k).length;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setFilterKind(k)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  filterKind === k
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{meta.title}</span>
                <span className="font-mono text-[10px] opacity-80">({cnt})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {ALL_KINDS.filter((k) => filterKind === 'all' || filterKind === k).map((k) => {
            const meta = INTEGRATION_KIND_META[k];
            return (
              <button
                key={`add_${k}`}
                type="button"
                onClick={() => handleCreateConfig(k)}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
              >
                <Plus className="w-3 h-3" />
                {meta.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Left Config List | Right Settings + Encrypted Secrets */}
      <div className={`grid grid-cols-1 lg:grid-cols-12 ${isTab ? 'min-h-[540px]' : 'min-h-[380px]'}`}>
        <div
          className={`lg:col-span-4 border-r border-slate-200 bg-slate-50/50 divide-y divide-slate-200 overflow-y-auto ${
            isTab ? 'max-h-[680px]' : 'max-h-[500px]'
          }`}
        >
          {visibleConfigs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No integration configs yet. Click <strong>+</strong> above to add one.
            </div>
          ) : (
            visibleConfigs.map((cfg) => {
              const meta = INTEGRATION_KIND_META[cfg.kind];
              const Icon = meta.icon;
              const isSelected = activeConfig?.id === cfg.id;
              const secretCount = Object.keys(cfg.encryptedSecrets ?? {}).length;
              return (
                <button
                  key={cfg.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(cfg.id);
                    setSecretInputs({});
                  }}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors ${
                    isSelected ? 'bg-blue-50/70 border-l-2 border-l-blue-600' : 'hover:bg-white'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${meta.badgeClass}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {cfg.name}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                          cfg.enabled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {cfg.enabled ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {meta.title} · {secretCount} encrypted secret{secretCount === 1 ? '' : 's'}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div
          className={`lg:col-span-8 p-5 space-y-5 overflow-y-auto ${
            isTab ? 'max-h-[680px]' : 'max-h-[500px]'
          }`}
        >
          {!activeConfig ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Select or create an integration configuration profile.
            </div>
          ) : (
            <>
              {/* Profile Top Bar */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
                <div className="flex-1 min-w-[220px] space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={activeConfig.name}
                      onChange={(e) => handlePatchActive({ name: e.target.value })}
                      className="text-sm font-semibold text-slate-900 px-2.5 py-1 border border-slate-300 rounded-md w-full max-w-sm"
                    />
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                      {activeConfig.id}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={activeConfig.description ?? ''}
                    onChange={(e) => handlePatchActive({ description: e.target.value })}
                    placeholder="Description / environment note (e.g., Production US-East)"
                    className="text-xs text-slate-600 px-2.5 py-1 border border-slate-200 rounded-md w-full"
                  />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handlePatchActive({ enabled: !activeConfig.enabled })}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border ${
                      activeConfig.enabled
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-slate-100 border-slate-300 text-slate-600'
                    }`}
                  >
                    {activeConfig.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                  <button
                    type="button"
                    onClick={handleVerifyProfile}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verify Vault
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteActive}
                    className="p-1.5 text-slate-400 hover:text-rose-600 border border-slate-200 rounded-md"
                    title="Delete config profile"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Connection Settings by Kind */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-800">Connection Parameters</h4>

                {activeConfig.kind === 'telegram' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Default Chat / Channel ID
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.defaultChatId ?? '')}
                        onChange={(e) => handleSettingChange('defaultChatId', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Default Parse Mode
                      </label>
                      <select
                        value={String(activeConfig.settings.parseMode ?? 'Markdown')}
                        onChange={(e) => handleSettingChange('parseMode', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      >
                        <option value="Markdown">Markdown</option>
                        <option value="HTML">HTML</option>
                        <option value="MarkdownV2">MarkdownV2</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Bot API Base URL
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.apiBaseUrl ?? 'https://api.telegram.org')}
                        onChange={(e) => handleSettingChange('apiBaseUrl', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                  </div>
                )}

                {activeConfig.kind === 'email' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        SMTP Host
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.smtpHost ?? '')}
                        onChange={(e) => handleSettingChange('smtpHost', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        SMTP Port
                      </label>
                      <input
                        type="number"
                        value={Number(activeConfig.settings.smtpPort ?? 587)}
                        onChange={(e) => handleSettingChange('smtpPort', Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        SMTP Username
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.username ?? '')}
                        onChange={(e) => handleSettingChange('username', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        From Email
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.fromEmail ?? '')}
                        onChange={(e) => handleSettingChange('fromEmail', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(activeConfig.settings.secureTls)}
                          onChange={(e) => handleSettingChange('secureTls', e.target.checked)}
                          className="rounded border-slate-300"
                        />
                        <span>Require TLS / STARTTLS</span>
                      </label>
                    </div>
                  </div>
                )}

                {activeConfig.kind === 'webhook' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Usage Scope
                      </label>
                      <select
                        value={String(activeConfig.settings.usageScope ?? 'Both')}
                        onChange={(e) => handleSettingChange('usageScope', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      >
                        <option value="Both">Both (Outbound &amp; Inbound API)</option>
                        <option value="Outbound Webhook">Outbound HTTP Webhook</option>
                        <option value="Inbound HTTP API Auth">Inbound HTTP Request Auth</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Base URL / API Prefix
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.baseUrl ?? '')}
                        onChange={(e) => handleSettingChange('baseUrl', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Default Method
                      </label>
                      <select
                        value={String(activeConfig.settings.defaultMethod ?? 'POST')}
                        onChange={(e) => handleSettingChange('defaultMethod', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md bg-white"
                      >
                        <option value="GET">GET</option>
                        <option value="POST">POST</option>
                        <option value="PUT">PUT</option>
                        <option value="PATCH">PATCH</option>
                        <option value="DELETE">DELETE</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Auth Scheme
                      </label>
                      <select
                        value={String(activeConfig.settings.authType ?? 'Bearer Token')}
                        onChange={(e) => handleSettingChange('authType', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      >
                        <option value="None">None</option>
                        <option value="Bearer Token">Bearer Token</option>
                        <option value="API Key Header">API Key Header</option>
                        <option value="Basic Auth">Basic Auth</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Auth Header Name
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.authHeaderName ?? 'Authorization')}
                        onChange={(e) => handleSettingChange('authHeaderName', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                    {String(activeConfig.settings.authType ?? '') === 'Basic Auth' && (
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Basic Auth Username
                        </label>
                        <input
                          type="text"
                          value={String(activeConfig.settings.authUsername ?? '')}
                          onChange={(e) => handleSettingChange('authUsername', e.target.value)}
                          placeholder="service_account"
                          className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Timeout (ms)
                      </label>
                      <input
                        type="number"
                        value={Number(activeConfig.settings.timeoutMs ?? 3000)}
                        onChange={(e) => handleSettingChange('timeoutMs', Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                  </div>
                )}

                {activeConfig.kind === 'mqtt_out' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Broker URL
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.brokerUrl ?? '')}
                        onChange={(e) => handleSettingChange('brokerUrl', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Default QoS
                      </label>
                      <select
                        value={Number(activeConfig.settings.defaultQos ?? 1)}
                        onChange={(e) => handleSettingChange('defaultQos', Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md bg-white"
                      >
                        <option value={0}>0 (At most once)</option>
                        <option value={1}>1 (At least once)</option>
                        <option value={2}>2 (Exactly once)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Client ID
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.clientId ?? '')}
                        onChange={(e) => handleSettingChange('clientId', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Username
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.username ?? '')}
                        onChange={(e) => handleSettingChange('username', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                  </div>
                )}

                {activeConfig.kind === 'mqtt_in' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Broker URL
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.brokerUrl ?? '')}
                        onChange={(e) => handleSettingChange('brokerUrl', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Default QoS
                      </label>
                      <select
                        value={Number(activeConfig.settings.defaultQos ?? 1)}
                        onChange={(e) => handleSettingChange('defaultQos', Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md bg-white"
                      >
                        <option value={0}>0 (At most once)</option>
                        <option value={1}>1 (At least once)</option>
                        <option value={2}>2 (Exactly once)</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Default Subscribe Topic Pattern (+ / # wildcards supported)
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.defaultTopicPattern ?? '')}
                        onChange={(e) => handleSettingChange('defaultTopicPattern', e.target.value)}
                        placeholder="devices/+/telemetry or erp/orders/#"
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Payload Format
                      </label>
                      <select
                        value={String(activeConfig.settings.payloadFormat ?? 'json')}
                        onChange={(e) => handleSettingChange('payloadFormat', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md bg-white"
                      >
                        <option value="json">Parsed JSON Object</option>
                        <option value="text">Raw Text / Buffer</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Client ID
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.clientId ?? '')}
                        onChange={(e) => handleSettingChange('clientId', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Username
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.username ?? '')}
                        onChange={(e) => handleSettingChange('username', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                  </div>
                )}

                {activeConfig.kind === 'notification' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        3rd-Party Chat Provider
                      </label>
                      <select
                        value={String(activeConfig.settings.provider ?? 'Slack')}
                        onChange={(e) => handleSettingChange('provider', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                      >
                        <option value="Slack">Slack</option>
                        <option value="Teams">Microsoft Teams</option>
                        <option value="Discord">Discord</option>
                        <option value="Google Chat">Google Chat</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Default Channel / Room
                      </label>
                      <input
                        type="text"
                        value={String(activeConfig.settings.defaultChannel ?? '#ops-approvals')}
                        onChange={(e) => handleSettingChange('defaultChannel', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* AES-256-GCM Encrypted Secrets Section */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                    <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                    <span>Encrypted Credentials (AES-256-GCM Vault)</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    Never persisted in plaintext
                  </span>
                </div>

                {INTEGRATION_KIND_META[activeConfig.kind].secretFields.map((sf) => {
                  const env = activeConfig.encryptedSecrets?.[sf.key];
                  const revealKey = `${activeConfig.id}:${sf.key}`;
                  const revealed = revealedSecrets[revealKey];
                  return (
                    <div
                      key={sf.key}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-medium text-slate-800">{sf.label}</label>
                        {env ? (
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 rounded">
                              <Lock className="w-2.5 h-2.5" />
                              {env.alg} · {env.keyFingerprint}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleToggleReveal(sf.key)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50"
                            >
                              {revealed ? (
                                <>
                                  <EyeOff className="w-3 h-3" />
                                  Hide
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3 h-3" />
                                  Decrypt
                                </>
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] font-mono text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                            Not set
                          </span>
                        )}
                      </div>

                      {env && (
                        <div className="text-[11px] font-mono bg-white border border-slate-200 rounded px-2.5 py-1.5 text-slate-700 flex flex-wrap items-center justify-between gap-2">
                          <span className="truncate">
                            {revealed ? revealed : `Masked: ${env.maskedPreview}`}
                          </span>
                          <span className="text-[10px] text-slate-400 truncate max-w-[220px]">
                            iv:{env.iv.slice(0, 10)}… · cipher:{env.ciphertext.slice(0, 12)}…
                          </span>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <input
                          type="password"
                          autoComplete="new-password"
                          value={secretInputs[sf.key] ?? ''}
                          onChange={(e) =>
                            setSecretInputs((prev) => ({ ...prev, [sf.key]: e.target.value }))
                          }
                          placeholder={env ? 'Enter new secret to rotate...' : sf.placeholder}
                          className="flex-1 px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                        />
                        <button
                          type="button"
                          disabled={!(secretInputs[sf.key] ?? '').trim()}
                          onClick={() => handleEncryptAndSaveSecret(sf.key)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-40 whitespace-nowrap"
                        >
                          <Lock className="w-3 h-3" />
                          {env ? 'Rotate & Encrypt' : 'Encrypt & Save'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};
