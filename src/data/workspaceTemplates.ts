import { AppRuntimeTheme, CoreGridWorkspace } from '../types/coregrid';
import { createBlankWorkspace, createProcurementWorkspace } from './seedWorkspaces';

export type WorkspaceTemplateId =
  | 'style_guide'
  | 'iot_fleet'
  | 'recruitment'
  | 'asset_opname'
  | 'clinic_care'
  | 'ecommerce_oms'
  | 'project_pmo'
  | 'hotel_ops'
  | 'edu_lms'
  | 'insurance_claims'
  | 'procurement'
  | 'blank';

export interface WorkspaceTemplateMeta {
  id: WorkspaceTemplateId;
  canonicalWorkspaceId: string;
  name: string;
  category: string;
  description: string;
  accentColor: string;
  collectionsSummary: string;
  pagesCount: number;
  collectionsCount: number;
  flowsCount: number;
}

const IOT_THEME: AppRuntimeTheme = {
  presetId: 'emerald_ops',
  name: 'Emerald Operations',
  primaryColor: '#0f766e',
  accentColor: '#2563eb',
  canvasBg: '#f3faf8',
  surfaceBg: '#ffffff',
  borderColor: '#ccfbf1',
  textColor: '#042f2e',
  mutedTextColor: '#475569',
  borderRadiusPx: 10,
  density: 'comfortable',
  fontFamily: 'inter',
  customCss: '',
};

const RECRUITMENT_THEME: AppRuntimeTheme = {
  presetId: 'precision_indigo',
  name: 'Precision Indigo',
  primaryColor: '#4f46e5',
  accentColor: '#0284c7',
  canvasBg: '#f5f7ff',
  surfaceBg: '#ffffff',
  borderColor: '#e0e7ff',
  textColor: '#1e1b4b',
  mutedTextColor: '#64748b',
  borderRadiusPx: 12,
  density: 'comfortable',
  fontFamily: 'inter',
  customCss: '',
};

const ASSET_OPNAME_THEME: AppRuntimeTheme = {
  presetId: 'corporate_slate',
  name: 'Asset Audit Blue',
  primaryColor: '#0284c7',
  accentColor: '#d97706',
  canvasBg: '#f8fafc',
  surfaceBg: '#ffffff',
  borderColor: '#e2e8f0',
  textColor: '#0f172a',
  mutedTextColor: '#64748b',
  borderRadiusPx: 10,
  density: 'comfortable',
  fontFamily: 'inter',
  customCss: '',
};

const CLINIC_CARE_THEME: AppRuntimeTheme = {
  presetId: 'emerald_ops',
  name: 'Clinical Sky & Mint',
  primaryColor: '#0891b2',
  accentColor: '#0f766e',
  canvasBg: '#f0fdfa',
  surfaceBg: '#ffffff',
  borderColor: '#ccfbf1',
  textColor: '#0f172a',
  mutedTextColor: '#475569',
  borderRadiusPx: 12,
  density: 'comfortable',
  fontFamily: 'inter',
  customCss: '',
};

const ECOMMERCE_OMS_THEME: AppRuntimeTheme = {
  presetId: 'warm_editorial',
  name: 'Commerce Amber & Coral',
  primaryColor: '#ea580c',
  accentColor: '#0f766e',
  canvasBg: '#fffaf5',
  surfaceBg: '#ffffff',
  borderColor: '#fed7aa',
  textColor: '#1c1917',
  mutedTextColor: '#78716c',
  borderRadiusPx: 10,
  density: 'comfortable',
  fontFamily: 'inter',
  customCss: '',
};

const PROJECT_PMO_THEME: AppRuntimeTheme = {
  presetId: 'precision_indigo',
  name: 'PMO Executive Violet',
  primaryColor: '#7c3aed',
  accentColor: '#2563eb',
  canvasBg: '#f8f7ff',
  surfaceBg: '#ffffff',
  borderColor: '#e9d5ff',
  textColor: '#1e1b4b',
  mutedTextColor: '#64748b',
  borderRadiusPx: 10,
  density: 'compact',
  fontFamily: 'inter',
  customCss: '',
};

const HOTEL_OPS_THEME: AppRuntimeTheme = {
  presetId: 'warm_editorial',
  name: 'Meridian Luxury Bronze',
  primaryColor: '#b45309',
  accentColor: '#0f766e',
  canvasBg: '#fdfbf7',
  surfaceBg: '#ffffff',
  borderColor: '#fde68a',
  textColor: '#1c1917',
  mutedTextColor: '#78716c',
  borderRadiusPx: 10,
  density: 'comfortable',
  fontFamily: 'serif',
  customCss: '',
};

const EDU_LMS_THEME: AppRuntimeTheme = {
  presetId: 'corporate_slate',
  name: 'Academic Cobalt & Gold',
  primaryColor: '#1d4ed8',
  accentColor: '#d97706',
  canvasBg: '#f8fafc',
  surfaceBg: '#ffffff',
  borderColor: '#dbeafe',
  textColor: '#0f172a',
  mutedTextColor: '#475569',
  borderRadiusPx: 10,
  density: 'comfortable',
  fontFamily: 'inter',
  customCss: '',
};

const INSURANCE_CLAIMS_THEME: AppRuntimeTheme = {
  presetId: 'corporate_slate',
  name: 'Underwriting Navy & Crimson',
  primaryColor: '#1e3a8a',
  accentColor: '#dc2626',
  canvasBg: '#f4f6fb',
  surfaceBg: '#ffffff',
  borderColor: '#cbd5e1',
  textColor: '#0f172a',
  mutedTextColor: '#475569',
  borderRadiusPx: 8,
  density: 'compact',
  fontFamily: 'inter',
  customCss: '',
};

const STYLE_GUIDE_THEME: AppRuntimeTheme = {
  presetId: 'corporate_slate',
  name: 'CoreGrid Design System',
  primaryColor: '#2563eb',
  accentColor: '#0f766e',
  canvasBg: '#f8fafc',
  surfaceBg: '#ffffff',
  borderColor: '#e2e8f0',
  textColor: '#0f172a',
  mutedTextColor: '#64748b',
  borderRadiusPx: 10,
  density: 'comfortable',
  fontFamily: 'inter',
  customCss: '',
};

// ======================== 1. IOT FLEET MANAGEMENT ========================

export function createIotFleetWorkspace(
  id = 'ws_iot_fleet_template',
  name = 'IoT Fleet Management (Template)'
): CoreGridWorkspace {
  return {
    id,
    name,
    description:
      'Real-time IoT gateway & vehicle telemetry monitor with MQTT ingest, battery/thermal alerts, and OTA firmware rollouts.',
    appTheme: IOT_THEME,
    collections: [
      {
        id: 'iot_devices',
        name: 'IoT Devices',
        displayField: 'device_code',
        description: 'Registered edge gateways, cold-chain sensors, and fleet GPS trackers.',
        fields: [
          { name: 'device_code', label: 'Device Code', type: 'string', required: true, unique: true },
          { name: 'device_name', label: 'Device Name', type: 'string', required: true },
          {
            name: 'fleet_zone',
            label: 'Fleet Zone',
            type: 'enum',
            required: true,
            options: ['Cold Chain Hub', 'Factory Floor', 'Solar Microgrid', 'Delivery Fleet'],
            defaultValue: 'Delivery Fleet',
          },
          {
            name: 'protocol',
            label: 'Protocol',
            type: 'enum',
            required: true,
            options: ['MQTTS', 'HTTP REST', 'LoRaWAN', 'Modbus TCP'],
            defaultValue: 'MQTTS',
          },
          { name: 'firmware_version', label: 'Firmware', type: 'string', required: true, defaultValue: 'v3.4.2' },
          { name: 'temperature_c', label: 'Temp (°C)', type: 'number', required: true, defaultValue: 28 },
          { name: 'battery_pct', label: 'Battery (%)', type: 'number', required: true, defaultValue: 92, min: 0, max: 100 },
          {
            name: 'status',
            label: 'Status',
            type: 'enum',
            required: true,
            options: ['Online', 'Warning', 'Offline', 'Maintenance'],
            defaultValue: 'Online',
          },
        ],
      },
      {
        id: 'telemetry_alerts',
        name: 'Telemetry Alerts',
        displayField: 'alert_code',
        description: 'Automated threshold breaches, heartbeat timeouts, and thermal anomalies.',
        fields: [
          { name: 'alert_code', label: 'Alert ID', type: 'string', required: true, unique: true },
          {
            name: 'device_id',
            label: 'Device',
            type: 'relation',
            required: true,
            relationCollectionId: 'iot_devices',
            relationDisplayField: 'device_code',
          },
          {
            name: 'severity',
            label: 'Severity',
            type: 'enum',
            required: true,
            options: ['Info', 'Warning', 'Critical'],
            defaultValue: 'Warning',
          },
          {
            name: 'metric_type',
            label: 'Metric',
            type: 'enum',
            required: true,
            options: ['Temperature', 'Battery', 'Heartbeat', 'Firmware'],
            defaultValue: 'Temperature',
          },
          { name: 'reading_value', label: 'Reading', type: 'string', required: true },
          {
            name: 'status',
            label: 'Status',
            type: 'enum',
            required: true,
            options: ['Open', 'Acknowledged', 'Resolved'],
            defaultValue: 'Open',
          },
          { name: 'assigned_team', label: 'Assigned Team', type: 'string', defaultValue: 'Field Engineering' },
        ],
      },
      {
        id: 'ota_deployments',
        name: 'OTA Deployments',
        displayField: 'release_tag',
        description: 'Staged over-the-air firmware updates across regional edge fleets.',
        fields: [
          { name: 'release_tag', label: 'Release Tag', type: 'string', required: true, unique: true },
          {
            name: 'target_zone',
            label: 'Target Zone',
            type: 'enum',
            required: true,
            options: ['All Zones', 'Cold Chain Hub', 'Factory Floor', 'Solar Microgrid', 'Delivery Fleet'],
            defaultValue: 'All Zones',
          },
          { name: 'device_count', label: 'Target Devices', type: 'number', required: true, defaultValue: 24, min: 1 },
          { name: 'rollout_pct', label: 'Rollout (%)', type: 'number', required: true, defaultValue: 0, min: 0, max: 100 },
          {
            name: 'status',
            label: 'Status',
            type: 'enum',
            required: true,
            options: ['Staged', 'Rolling Out', 'Completed', 'Rolled Back'],
            defaultValue: 'Staged',
          },
        ],
      },
    ],
    records: {
      iot_devices: [
        {
          id: 'dev_01',
          device_code: 'GW-JKT-01',
          device_name: 'Jakarta Cold Hub Gateway',
          fleet_zone: 'Cold Chain Hub',
          protocol: 'MQTTS',
          firmware_version: 'v3.4.2',
          temperature_c: -18,
          battery_pct: 96,
          status: 'Online',
        },
        {
          id: 'dev_02',
          device_code: 'TRK-BDG-12',
          device_name: 'Refrigerated Van Tracker #12',
          fleet_zone: 'Delivery Fleet',
          protocol: 'MQTTS',
          firmware_version: 'v3.4.2',
          temperature_c: 4,
          battery_pct: 84,
          status: 'Online',
        },
        {
          id: 'dev_03',
          device_code: 'PLC-SBY-04',
          device_name: 'Assembly Line 2 Edge PLC',
          fleet_zone: 'Factory Floor',
          protocol: 'Modbus TCP',
          firmware_version: 'v3.4.1',
          temperature_c: 79,
          battery_pct: 100,
          status: 'Warning',
        },
        {
          id: 'dev_04',
          device_code: 'SLR-MDN-07',
          device_name: 'Solar Roof Inverter Telemetry',
          fleet_zone: 'Solar Microgrid',
          protocol: 'LoRaWAN',
          firmware_version: 'v3.4.0',
          temperature_c: 39,
          battery_pct: 16,
          status: 'Warning',
        },
        {
          id: 'dev_05',
          device_code: 'GW-BTM-03',
          device_name: 'Batam Dock Gate Sensor',
          fleet_zone: 'Delivery Fleet',
          protocol: 'HTTP REST',
          firmware_version: 'v3.3.9',
          temperature_c: 31,
          battery_pct: 62,
          status: 'Maintenance',
        },
      ],
      telemetry_alerts: [
        {
          id: 'alt_01',
          alert_code: 'ALT-9041',
          device_id: 'dev_03',
          severity: 'Critical',
          metric_type: 'Temperature',
          reading_value: '79°C (Threshold > 75°C)',
          status: 'Open',
          assigned_team: 'Plant Reliability',
        },
        {
          id: 'alt_02',
          alert_code: 'ALT-9042',
          device_id: 'dev_04',
          severity: 'Warning',
          metric_type: 'Battery',
          reading_value: '16% SoC remaining',
          status: 'Acknowledged',
          assigned_team: 'Field Engineering',
        },
        {
          id: 'alt_03',
          alert_code: 'ALT-9038',
          device_id: 'dev_01',
          severity: 'Info',
          metric_type: 'Firmware',
          reading_value: 'OTA v3.4.2 verified',
          status: 'Resolved',
          assigned_team: 'IoT Platform Ops',
        },
      ],
      ota_deployments: [
        {
          id: 'ota_01',
          release_tag: 'fw-edge-v3.4.2',
          target_zone: 'Cold Chain Hub',
          device_count: 42,
          rollout_pct: 100,
          status: 'Completed',
        },
        {
          id: 'ota_02',
          release_tag: 'fw-edge-v3.5.0-rc1',
          target_zone: 'Delivery Fleet',
          device_count: 68,
          rollout_pct: 45,
          status: 'Rolling Out',
        },
      ],
    },
    pages: [
      {
        id: 'page_iot_overview',
        title: 'Fleet Overview',
        icon: 'LayoutDashboard',
        blocks: [
          {
            id: 'blk_iot_alert_banner',
            type: 'widget',
            widgetType: 'alert',
            title: 'Edge Excursion Alert',
            collectionId: '',
            span24: 24,
            props: {
              severity: 'warning',
              message: 'PLC-SBY-04 Thermal Excursion Detected (79°C) · Cooling Fan Failsafe Active',
              description: 'Telemetry threshold >= 75°C triggered automated incident ticket ALT-9041 and MQTT broker alert.',
              closable: true,
              showIcon: true,
            },
          },
          {
            id: 'blk_iot_kpi_online',
            type: 'kpi',
            title: 'Online Gateways',
            collectionId: 'iot_devices',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', filterField: 'status', filterValue: 'Online', format: 'number' },
          },
          {
            id: 'blk_iot_kpi_warn',
            type: 'kpi',
            title: 'Warning Nodes',
            collectionId: 'iot_devices',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', filterField: 'status', filterValue: 'Warning', format: 'number' },
          },
          {
            id: 'blk_iot_kpi_battery',
            type: 'kpi',
            title: 'Avg Fleet Battery (%)',
            collectionId: 'iot_devices',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'avg', field: 'battery_pct', format: 'number', unit: '%' },
          },
          {
            id: 'blk_iot_gauge_health',
            type: 'widget',
            widgetType: 'gauge',
            title: 'Telemetry Packet SLA',
            collectionId: '',
            span24: 6,
            colSpan: 1,
            props: {
              value: 96,
              min: 0,
              max: 100,
              unit: '%',
              label: 'MQTT Broker Delivery',
              warningThreshold: 75,
              goodThreshold: 90,
            },
          },
          {
            id: 'blk_iot_chart_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Fleet Battery & OTA Rollout Health',
            collectionId: '',
            span24: 14,
            colSpan: 3,
            props: {
              subtitle: 'Live battery telemetry aggregated by edge zone',
              extraLabel: 'MQTT TLS 1.3',
              bordered: true,
              hoverable: true,
            },
            children: [
              {
                id: 'blk_iot_chart_trend',
                type: 'widget',
                widgetType: 'chart',
                title: 'Fleet Battery by Zone',
                collectionId: 'iot_devices',
                span24: 24,
                props: {
                  chartType: 'bar',
                  groupField: 'fleet_zone',
                  valueField: 'battery_pct',
                  series: [
                    { label: 'Cold Chain', value: 96, color: '#0f766e' },
                    { label: 'Delivery Fleet', value: 73, color: '#2563eb' },
                    { label: 'Factory Floor', value: 100, color: '#0284c7' },
                    { label: 'Solar Grid', value: 16, color: '#d97706' },
                  ],
                },
              },
              {
                id: 'blk_iot_ota_prog',
                type: 'widget',
                widgetType: 'progress',
                title: 'OTA Rollout fw-edge-v3.5.0-rc1',
                collectionId: '',
                span24: 24,
                props: {
                  variant: 'line',
                  percent: 45,
                  status: 'active',
                  showInfo: true,
                  label: 'Delivery Fleet Firmware Canary (31 / 68 nodes)',
                },
              },
            ],
          },
          {
            id: 'blk_iot_stream_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Live Edge Event Stream',
            collectionId: '',
            span24: 10,
            colSpan: 1,
            props: {
              subtitle: 'Broker heartbeat & threshold alarms',
              extraLabel: 'Live Feed',
              bordered: true,
              hoverable: true,
            },
            children: [
              {
                id: 'blk_iot_broker_badge',
                type: 'widget',
                widgetType: 'badge',
                title: 'MQTT Broker Status',
                collectionId: '',
                span24: 24,
                props: {
                  label: 'Active Edge Incidents',
                  count: 3,
                  overflowCount: 99,
                  dot: false,
                  status: 'processing',
                  statusText: 'Broker Online · 18ms RTT',
                },
              },
              {
                id: 'blk_iot_timeline',
                type: 'widget',
                widgetType: 'timeline',
                title: 'Edge Telemetry Feed',
                collectionId: '',
                span24: 24,
                props: {
                  bindFlowLogs: false,
                  items: [
                    { time: '14:22', title: 'GW-JKT-01 Heartbeat OK', detail: 'MQTTS TLS 1.3 · -56 dBm', tone: 'emerald' },
                    { time: '14:15', title: 'PLC-SBY-04 Thermal Alert', detail: '79°C exceeded 75°C threshold', tone: 'rose' },
                    { time: '13:50', title: 'SLR-MDN-07 Low Battery', detail: 'LoRaWAN node at 16% SoC', tone: 'amber' },
                  ],
                },
              },
            ],
          },
          {
            id: 'blk_iot_kanban',
            type: 'kanban',
            title: 'Telemetry Incident Pipeline',
            collectionId: 'telemetry_alerts',
            span24: 24,
            colSpan: 4,
            kanbanGroupField: 'status',
            visibleFields: ['alert_code', 'device_id', 'severity', 'metric_type', 'reading_value'],
          },
        ],
      },
      {
        id: 'page_iot_devices',
        title: 'Devices & Gateways',
        icon: 'Box',
        blocks: [
          {
            id: 'blk_iot_dev_table',
            type: 'table',
            title: 'Registered IoT Fleet Devices',
            collectionId: 'iot_devices',
            span24: 18,
            colSpan: 3,
            visibleFields: [
              'device_code',
              'device_name',
              'fleet_zone',
              'protocol',
              'firmware_version',
              'temperature_c',
              'battery_pct',
              'status',
            ],
            showCreateButton: true,
          },
          {
            id: 'blk_iot_qr',
            type: 'widget',
            widgetType: 'qrcode',
            title: 'Field Pairing QR',
            collectionId: '',
            span24: 6,
            colSpan: 1,
            props: {
              value: 'mqtts://broker.coregrid.io:8883/fleet/provision',
              size: 132,
              fgColor: '#0f172a',
              status: 'active',
              caption: 'Scan to register new edge node',
            },
          },
          {
            id: 'blk_iot_dev_form',
            type: 'form',
            title: 'Provision New Edge Device',
            collectionId: 'iot_devices',
            span24: 24,
            colSpan: 4,
            visibleFields: [
              'device_code',
              'device_name',
              'fleet_zone',
              'protocol',
              'firmware_version',
              'temperature_c',
              'battery_pct',
            ],
          },
        ],
      },
      {
        id: 'page_iot_ota',
        title: 'Alerts & OTA Rollouts',
        icon: 'FileText',
        blocks: [
          {
            id: 'blk_iot_alerts_table',
            type: 'table',
            title: 'Telemetry Alerts Log',
            collectionId: 'telemetry_alerts',
            span24: 24,
            colSpan: 4,
            visibleFields: ['alert_code', 'device_id', 'severity', 'metric_type', 'reading_value', 'status', 'assigned_team'],
            showCreateButton: true,
          },
          {
            id: 'blk_iot_ota_table',
            type: 'table',
            title: 'OTA Firmware Deployments',
            collectionId: 'ota_deployments',
            span24: 14,
            colSpan: 2,
            visibleFields: ['release_tag', 'target_zone', 'device_count', 'rollout_pct', 'status'],
            showCreateButton: true,
          },
          {
            id: 'blk_iot_ota_form',
            type: 'form',
            title: 'Schedule OTA Release',
            collectionId: 'ota_deployments',
            span24: 10,
            colSpan: 2,
            visibleFields: ['release_tag', 'target_zone', 'device_count', 'rollout_pct', 'status'],
          },
        ],
      },
    ],
    decisionTables: [
      {
        id: 'dt_iot_health',
        name: 'IoT_Device_Health_Matrix',
        collectionId: 'iot_devices',
        hookEvent: 'beforeSave',
        hitPolicy: 'first_match',
        description: 'Evaluates sensor temperature and battery thresholds to auto-flag Warning status.',
        aggregates: [],
        rules: [
          {
            id: 'r_iot_thermal',
            name: 'High Thermal Excursion (> 75°C)',
            enabled: true,
            conditions: [
              { id: 'c_th1', field: 'temperature_c', operator: '>', compareToType: 'static', value: '75' },
            ],
            outputs: [{ field: 'status', value: 'Warning' }],
            actions: [
              { id: 'a_th1', type: 'set_field', field: 'status', value: 'Warning' },
              { id: 'a_th2', type: 'trigger_flow', flowId: 'flow_iot_alert' },
            ],
          },
          {
            id: 'r_iot_battery',
            name: 'Critical Low Battery (< 20%)',
            enabled: true,
            conditions: [
              { id: 'c_bat1', field: 'battery_pct', operator: '<', compareToType: 'static', value: '20' },
            ],
            outputs: [{ field: 'status', value: 'Warning' }],
            actions: [
              { id: 'a_bat1', type: 'set_field', field: 'status', value: 'Warning' },
              { id: 'a_bat2', type: 'trigger_flow', flowId: 'flow_iot_alert' },
            ],
          },
        ],
      },
    ],
    flows: [
      {
        id: 'flow_iot_alert',
        name: 'IoT_Heartbeat_Alert_Pipeline',
        collectionId: 'iot_devices',
        triggerEvent: 'onUpdate',
        enabled: true,
        nodes: [
          {
            id: 'iot_n1',
            stepNumber: 1,
            type: 'trigger',
            label: '1. Trigger: Device Telemetry Update',
            position: { x: 60, y: 120 },
            config: { collectionId: 'iot_devices', event: 'onUpdate' },
          },
          {
            id: 'iot_n2',
            stepNumber: 2,
            type: 'rule_eval',
            label: '2. Rule Eval: IoT_Device_Health_Matrix',
            position: { x: 340, y: 120 },
            config: { decisionTableId: 'dt_iot_health' },
          },
          {
            id: 'iot_n3',
            stepNumber: 3,
            type: 'condition',
            label: '3. Condition: Warning Status?',
            position: { x: 620, y: 120 },
            config: {
              mode: 'expression',
              expression: "msg.payload.status == 'Warning'",
              field: 'status',
              operator: '==',
              value: 'Warning',
            },
          },
          {
            id: 'iot_n4',
            stepNumber: 4,
            type: 'audit_log',
            label: '4. Log Incident Alert',
            position: { x: 920, y: 120 },
            config: {
              targetCollectionId: 'telemetry_alerts',
              eventName: 'IOT_THRESHOLD_BREACH',
              summaryTemplate: 'Device {{msg.payload.device_code}} triggered telemetry warning.',
            },
          },
        ],
        edges: [
          { id: 'iot_e1', source: 'iot_n1', target: 'iot_n2' },
          { id: 'iot_e2', source: 'iot_n2', target: 'iot_n3' },
          { id: 'iot_e3', source: 'iot_n3', target: 'iot_n4', branchLabel: 'True' },
        ],
      },
    ],
    executionLogs: [],
    roles: [
      { id: 'Admin', name: 'Admin', description: 'IoT fleet architect & system admin', rank: 100, isSystem: true },
      { id: 'Fleet Manager', name: 'Fleet Manager', description: 'Manages devices, OTA rollouts & alerts', rank: 80 },
      { id: 'Manager', name: 'Manager', description: 'Site supervisor & alert resolver', rank: 70 },
      { id: 'Staff', name: 'Staff', description: 'Field technician read & update status', rank: 30 },
    ],
    orgGroups: [],
    positions: [],
    orgMembers: [],
    roleMappings: [],
    aclPolicies: [],
    integrationConfigs: [],
    acl: {
      Admin: {
        iot_devices: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        telemetry_alerts: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        ota_deployments: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      'Fleet Manager': {
        iot_devices: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        telemetry_alerts: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        ota_deployments: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Manager: {
        iot_devices: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        telemetry_alerts: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        ota_deployments: { canCreate: false, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['release_tag', 'target_zone'] },
      },
      Staff: {
        iot_devices: { canCreate: false, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['device_code', 'protocol'] },
        telemetry_alerts: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['alert_code'] },
        ota_deployments: { canCreate: false, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['release_tag', 'target_zone', 'status'] },
      },
    },
  };
}

// ======================== 2. RECRUITMENT MANAGEMENT ========================

export function createRecruitmentWorkspace(
  id = 'ws_recruitment_template',
  name = 'Recruitment Management (Template)'
): CoreGridWorkspace {
  return {
    id,
    name,
    description:
      'End-to-end applicant tracking system with job requisitions, Kanban candidate pipeline, auto-screening rules, and interview scheduling.',
    appTheme: RECRUITMENT_THEME,
    collections: [
      {
        id: 'job_requisitions',
        name: 'Job Requisitions',
        displayField: 'role_title',
        description: 'Open departmental hiring requests with headcount and compensation budget.',
        fields: [
          { name: 'req_code', label: 'Req Code', type: 'string', required: true, unique: true },
          { name: 'role_title', label: 'Role Title', type: 'string', required: true },
          {
            name: 'department',
            label: 'Department',
            type: 'enum',
            required: true,
            options: ['Engineering', 'Operations', 'Finance', 'Product', 'People & HR'],
            defaultValue: 'Engineering',
          },
          {
            name: 'employment_type',
            label: 'Type',
            type: 'enum',
            required: true,
            options: ['Full-time', 'Contract', 'Internship'],
            defaultValue: 'Full-time',
          },
          { name: 'headcount', label: 'Headcount', type: 'number', required: true, defaultValue: 1, min: 1 },
          { name: 'budget_usd', label: 'Budget (USD)', type: 'number', required: true, defaultValue: 45000, min: 0 },
          {
            name: 'priority',
            label: 'Priority',
            type: 'enum',
            required: true,
            options: ['Standard', 'Urgent', 'Critical'],
            defaultValue: 'Standard',
          },
          {
            name: 'status',
            label: 'Status',
            type: 'enum',
            required: true,
            options: ['Open', 'Interviewing', 'Offer Stage', 'Closed'],
            defaultValue: 'Open',
          },
        ],
      },
      {
        id: 'candidates',
        name: 'Candidates',
        displayField: 'full_name',
        description: 'Active applicants tracked from application through technical rounds and final offer.',
        fields: [
          { name: 'candidate_code', label: 'Candidate ID', type: 'string', required: true, unique: true },
          { name: 'full_name', label: 'Full Name', type: 'string', required: true },
          { name: 'email', label: 'Email', type: 'email', required: true },
          {
            name: 'requisition_id',
            label: 'Job Requisition',
            type: 'relation',
            required: true,
            relationCollectionId: 'job_requisitions',
            relationDisplayField: 'role_title',
          },
          { name: 'experience_years', label: 'Experience (Yrs)', type: 'number', required: true, defaultValue: 4, min: 0 },
          { name: 'fit_score', label: 'Fit Score', type: 'number', required: true, defaultValue: 78, min: 0, max: 100 },
          {
            name: 'stage',
            label: 'Pipeline Stage',
            type: 'enum',
            required: true,
            options: ['Applied', 'Screening', 'Technical Interview', 'Final Offer', 'Hired', 'Rejected'],
            defaultValue: 'Applied',
          },
        ],
      },
      {
        id: 'interviews',
        name: 'Interview Schedule',
        displayField: 'session_code',
        description: 'Structured interview panels and hiring recommendations.',
        fields: [
          { name: 'session_code', label: 'Session ID', type: 'string', required: true, unique: true },
          {
            name: 'candidate_id',
            label: 'Candidate',
            type: 'relation',
            required: true,
            relationCollectionId: 'candidates',
            relationDisplayField: 'full_name',
          },
          { name: 'interviewer', label: 'Interviewer', type: 'string', required: true },
          {
            name: 'round',
            label: 'Round',
            type: 'enum',
            required: true,
            options: ['HR Screen', 'Technical Panel', 'Hiring Manager', 'Executive'],
            defaultValue: 'Technical Panel',
          },
          { name: 'scheduled_at', label: 'Scheduled At', type: 'datetime', required: true, defaultValue: '{{now}}' },
          {
            name: 'recommendation',
            label: 'Recommendation',
            type: 'enum',
            required: true,
            options: ['Pending', 'Strong Hire', 'Hire', 'Hold', 'No Hire'],
            defaultValue: 'Pending',
          },
        ],
      },
    ],
    records: {
      job_requisitions: [
        {
          id: 'req_01',
          req_code: 'REQ-2026-01',
          role_title: 'Senior Platform Engineer',
          department: 'Engineering',
          employment_type: 'Full-time',
          headcount: 2,
          budget_usd: 72000,
          priority: 'Critical',
          status: 'Interviewing',
        },
        {
          id: 'req_02',
          req_code: 'REQ-2026-02',
          role_title: 'Procurement Operations Analyst',
          department: 'Operations',
          employment_type: 'Full-time',
          headcount: 1,
          budget_usd: 42000,
          priority: 'Urgent',
          status: 'Offer Stage',
        },
        {
          id: 'req_03',
          req_code: 'REQ-2026-03',
          role_title: 'IoT Field Deployment Lead',
          department: 'Engineering',
          employment_type: 'Contract',
          headcount: 1,
          budget_usd: 54000,
          priority: 'Standard',
          status: 'Open',
        },
      ],
      candidates: [
        {
          id: 'cand_01',
          candidate_code: 'CND-101',
          full_name: 'Nadia Kusuma',
          email: 'nadia.kusuma@mail.io',
          requisition_id: 'req_01',
          experience_years: 7,
          fit_score: 92,
          stage: 'Final Offer',
        },
        {
          id: 'cand_02',
          candidate_code: 'CND-102',
          full_name: 'Rizky Pratama',
          email: 'rizky.p@mail.io',
          requisition_id: 'req_01',
          experience_years: 5,
          fit_score: 84,
          stage: 'Technical Interview',
        },
        {
          id: 'cand_03',
          candidate_code: 'CND-103',
          full_name: 'Clara Wijaya',
          email: 'clara.w@mail.io',
          requisition_id: 'req_02',
          experience_years: 4,
          fit_score: 88,
          stage: 'Hired',
        },
        {
          id: 'cand_04',
          candidate_code: 'CND-104',
          full_name: 'Dimas Saputra',
          email: 'dimas.s@mail.io',
          requisition_id: 'req_03',
          experience_years: 3,
          fit_score: 76,
          stage: 'Screening',
        },
        {
          id: 'cand_05',
          candidate_code: 'CND-105',
          full_name: 'Hana Lestari',
          email: 'hana.l@mail.io',
          requisition_id: 'req_02',
          experience_years: 2,
          fit_score: 64,
          stage: 'Applied',
        },
      ],
      interviews: [
        {
          id: 'intv_01',
          session_code: 'INT-501',
          candidate_id: 'cand_01',
          interviewer: 'Elena Vance',
          round: 'Hiring Manager',
          scheduled_at: '2026-12-08T10:00:00Z',
          recommendation: 'Strong Hire',
        },
        {
          id: 'intv_02',
          session_code: 'INT-502',
          candidate_id: 'cand_02',
          interviewer: 'Marcus Chen',
          round: 'Technical Panel',
          scheduled_at: '2026-12-09T14:00:00Z',
          recommendation: 'Pending',
        },
      ],
    },
    pages: [
      {
        id: 'page_rec_overview',
        title: 'Hiring Overview',
        icon: 'LayoutDashboard',
        blocks: [
          {
            id: 'blk_rec_kpi_reqs',
            type: 'kpi',
            title: 'Active Requisitions',
            collectionId: 'job_requisitions',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', format: 'number' },
          },
          {
            id: 'blk_rec_kpi_cands',
            type: 'kpi',
            title: 'Total Candidates',
            collectionId: 'candidates',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', format: 'number' },
          },
          {
            id: 'blk_rec_kpi_hired',
            type: 'kpi',
            title: 'Hired Candidates',
            collectionId: 'candidates',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', filterField: 'stage', filterValue: 'Hired', format: 'number' },
          },
          {
            id: 'blk_rec_kpi_score',
            type: 'kpi',
            title: 'Avg Fit Score',
            collectionId: 'candidates',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'avg', field: 'fit_score', format: 'number', unit: '/100' },
          },
          {
            id: 'blk_rec_analytics_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Pipeline Conversion & Stage Quality',
            collectionId: '',
            span24: 14,
            colSpan: 3,
            props: {
              subtitle: 'Average technical fit score across recruitment funnel stages',
              extraLabel: 'Q4 Talent Funnel',
              bordered: true,
              hoverable: true,
            },
            children: [
              {
                id: 'blk_rec_dept_seg',
                type: 'widget',
                widgetType: 'segmented',
                title: 'Department Focus',
                collectionId: '',
                span24: 24,
                props: {
                  options: ['All Roles', 'Engineering', 'Product Design', 'Operations'],
                  defaultValue: 'All Roles',
                  block: true,
                },
              },
              {
                id: 'blk_rec_chart',
                type: 'widget',
                widgetType: 'chart',
                title: 'Candidates by Stage (Avg Fit Score)',
                collectionId: 'candidates',
                span24: 24,
                props: {
                  chartType: 'bar',
                  groupField: 'stage',
                  valueField: 'fit_score',
                  series: [
                    { label: 'Applied', value: 64, color: '#64748b' },
                    { label: 'Screening', value: 76, color: '#0284c7' },
                    { label: 'Tech Interview', value: 84, color: '#4f46e5' },
                    { label: 'Final Offer', value: 92, color: '#0f766e' },
                  ],
                },
              },
            ],
          },
          {
            id: 'blk_rec_schedule_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Headcount Goal & Interview Schedule',
            collectionId: '',
            span24: 10,
            colSpan: 1,
            props: {
              subtitle: 'Panel interviewers & upcoming candidate loops',
              extraLabel: '3 Interviews',
              bordered: true,
              hoverable: true,
            },
            children: [
              {
                id: 'blk_rec_goal_prog',
                type: 'widget',
                widgetType: 'progress',
                title: 'Q4 Headcount Fulfillment',
                collectionId: '',
                span24: 24,
                props: {
                  variant: 'line',
                  percent: 67,
                  status: 'active',
                  showInfo: true,
                  label: '4 of 6 budgeted roles filled',
                },
              },
              {
                id: 'blk_rec_panel_avatars',
                type: 'widget',
                widgetType: 'avatar',
                title: 'Interview Panelists',
                collectionId: '',
                span24: 24,
                props: {
                  mode: 'group',
                  name: 'Elena Vance',
                  role: 'VP Engineering',
                  shape: 'circle',
                  size: 'md',
                  status: 'online',
                  groupMembers: ['Elena Vance', 'Marcus Chen', 'Priya Nair', 'David Park'],
                },
              },
              {
                id: 'blk_rec_timeline',
                type: 'widget',
                widgetType: 'timeline',
                title: 'Upcoming Interviews',
                collectionId: '',
                span24: 24,
                props: {
                  bindFlowLogs: false,
                  items: [
                    { time: '10:00', title: 'Nadia Kusuma · Final Offer', detail: 'Hiring Manager: Elena Vance (Strong Hire)', tone: 'emerald' },
                    { time: '14:00', title: 'Rizky Pratama · Tech Panel', detail: 'System Design with Marcus Chen', tone: 'indigo' },
                    { time: '16:30', title: 'Dimas Saputra · HR Screen', detail: 'Initial culture & logistics alignment', tone: 'blue' },
                  ],
                },
              },
            ],
          },
          {
            id: 'blk_rec_kanban',
            type: 'kanban',
            title: 'Candidate Hiring Pipeline',
            collectionId: 'candidates',
            span24: 24,
            colSpan: 4,
            kanbanGroupField: 'stage',
            visibleFields: ['candidate_code', 'full_name', 'requisition_id', 'experience_years', 'fit_score'],
          },
        ],
      },
      {
        id: 'page_rec_candidates',
        title: 'Candidates',
        icon: 'FileText',
        blocks: [
          {
            id: 'blk_rec_cand_table',
            type: 'table',
            title: 'Candidate Directory & Scores',
            collectionId: 'candidates',
            span24: 24,
            colSpan: 4,
            visibleFields: ['candidate_code', 'full_name', 'email', 'requisition_id', 'experience_years', 'fit_score', 'stage'],
            showCreateButton: true,
          },
          {
            id: 'blk_rec_cand_form',
            type: 'form',
            title: 'Register New Candidate',
            collectionId: 'candidates',
            span24: 24,
            colSpan: 4,
            visibleFields: ['candidate_code', 'full_name', 'email', 'requisition_id', 'experience_years', 'fit_score'],
          },
        ],
      },
      {
        id: 'page_rec_requisitions',
        title: 'Requisitions & Interviews',
        icon: 'Building2',
        blocks: [
          {
            id: 'blk_rec_req_table',
            type: 'table',
            title: 'Open Job Requisitions',
            collectionId: 'job_requisitions',
            span24: 24,
            colSpan: 4,
            visibleFields: ['req_code', 'role_title', 'department', 'employment_type', 'headcount', 'budget_usd', 'priority', 'status'],
            showCreateButton: true,
          },
          {
            id: 'blk_rec_intv_table',
            type: 'table',
            title: 'Interview Panels',
            collectionId: 'interviews',
            span24: 14,
            colSpan: 2,
            visibleFields: ['session_code', 'candidate_id', 'interviewer', 'round', 'scheduled_at', 'recommendation'],
            showCreateButton: true,
          },
          {
            id: 'blk_rec_intv_form',
            type: 'form',
            title: 'Schedule Interview',
            collectionId: 'interviews',
            span24: 10,
            colSpan: 2,
            visibleFields: ['session_code', 'candidate_id', 'interviewer', 'round', 'scheduled_at'],
          },
        ],
      },
    ],
    decisionTables: [
      {
        id: 'dt_candidate_screening',
        name: 'Candidate_Screening_Matrix',
        collectionId: 'candidates',
        hookEvent: 'beforeSave',
        hitPolicy: 'first_match',
        description: 'Automatically advances high-fit candidates from Applied into Screening stage.',
        aggregates: [],
        rules: [
          {
            id: 'r_cand_fasttrack',
            name: 'High Fit Score Fast-Track (>= 80)',
            enabled: true,
            conditions: [
              { id: 'c_cf1', field: 'fit_score', operator: '>=', compareToType: 'static', value: '80' },
              { id: 'c_cf2', field: 'stage', operator: '==', compareToType: 'static', value: 'Applied' },
            ],
            outputs: [{ field: 'stage', value: 'Screening' }],
            actions: [{ id: 'a_cf1', type: 'set_field', field: 'stage', value: 'Screening' }],
          },
        ],
      },
    ],
    flows: [
      {
        id: 'flow_candidate_offer',
        name: 'Candidate_Offer_Pipeline',
        collectionId: 'candidates',
        triggerEvent: 'onUpdate',
        enabled: true,
        nodes: [
          {
            id: 'rec_n1',
            stepNumber: 1,
            type: 'trigger',
            label: '1. Trigger: Candidate Stage Update',
            position: { x: 60, y: 120 },
            config: { collectionId: 'candidates', event: 'onUpdate' },
          },
          {
            id: 'rec_n2',
            stepNumber: 2,
            type: 'condition',
            label: '2. Condition: Final Offer Stage?',
            position: { x: 360, y: 120 },
            config: {
              mode: 'expression',
              expression: "msg.payload.stage == 'Final Offer'",
              field: 'stage',
              operator: '==',
              value: 'Final Offer',
            },
          },
          {
            id: 'rec_n3',
            stepNumber: 3,
            type: 'audit_log',
            label: '3. Record Offer Approval Event',
            position: { x: 680, y: 120 },
            config: {
              targetCollectionId: 'interviews',
              eventName: 'OFFER_STAGE_REACHED',
              summaryTemplate: 'Candidate {{msg.payload.full_name}} entered Final Offer review.',
            },
          },
        ],
        edges: [
          { id: 'rec_e1', source: 'rec_n1', target: 'rec_n2' },
          { id: 'rec_e2', source: 'rec_n2', target: 'rec_n3', branchLabel: 'True' },
        ],
      },
    ],
    executionLogs: [],
    roles: [
      { id: 'Admin', name: 'Admin', description: 'Talent platform administrator', rank: 100, isSystem: true },
      { id: 'HR Lead', name: 'HR Lead', description: 'Full recruitment & offer governance', rank: 85 },
      { id: 'Manager', name: 'Manager', description: 'Hiring manager with requisition & interview access', rank: 70 },
      { id: 'Staff', name: 'Staff', description: 'Interviewer access to candidate & schedule views', rank: 30 },
    ],
    orgGroups: [],
    positions: [],
    orgMembers: [],
    roleMappings: [],
    aclPolicies: [],
    integrationConfigs: [],
    acl: {
      Admin: {
        job_requisitions: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        candidates: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        interviews: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      'HR Lead': {
        job_requisitions: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        candidates: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        interviews: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Manager: {
        job_requisitions: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['budget_usd'] },
        candidates: { canCreate: false, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['candidate_code'] },
        interviews: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Staff: {
        job_requisitions: { canCreate: false, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: ['budget_usd'], readOnlyFields: ['req_code', 'role_title', 'status'] },
        candidates: { canCreate: false, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: ['email'], readOnlyFields: ['candidate_code', 'stage'] },
        interviews: { canCreate: false, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['session_code'] },
      },
    },
  };
}

// ======================== 3. ASSET OPNAME ========================

export function createAssetOpnameWorkspace(
  id = 'ws_asset_opname_template',
  name = 'Asset Opname (Template)'
): CoreGridWorkspace {
  return {
    id,
    name,
    description:
      'Physical fixed-asset inventory & opname audit tracker with QR tag verification, site audit batches, and discrepancy escalation.',
    appTheme: ASSET_OPNAME_THEME,
    collections: [
      {
        id: 'fixed_assets',
        name: 'Fixed Assets',
        displayField: 'asset_tag',
        description: 'Company-wide fixed asset ledger with location, custodian, condition, and audit status.',
        fields: [
          { name: 'asset_tag', label: 'Asset Tag', type: 'string', required: true, unique: true },
          { name: 'asset_name', label: 'Asset Name', type: 'string', required: true },
          {
            name: 'category',
            label: 'Category',
            type: 'enum',
            required: true,
            options: ['IT Hardware', 'Industrial Machinery', 'Office Furniture', 'Fleet Vehicle', 'Lab Instrument'],
            defaultValue: 'IT Hardware',
          },
          {
            name: 'location',
            label: 'Site Location',
            type: 'enum',
            required: true,
            options: ['HQ Jakarta', 'Plant Surabaya', 'Warehouse Bandung', 'Regional Medan'],
            defaultValue: 'HQ Jakarta',
          },
          { name: 'custodian', label: 'Custodian', type: 'string', required: true, defaultValue: 'IT Asset Ops' },
          { name: 'book_value', label: 'Book Value (USD)', type: 'number', required: true, defaultValue: 1500, min: 0 },
          {
            name: 'condition',
            label: 'Physical Condition',
            type: 'enum',
            required: true,
            options: ['Good', 'Needs Service', 'Damaged', 'Missing'],
            defaultValue: 'Good',
          },
          {
            name: 'opname_status',
            label: 'Opname Status',
            type: 'enum',
            required: true,
            options: ['Pending Audit', 'Verified', 'Discrepancy', 'Written Off'],
            defaultValue: 'Pending Audit',
          },
        ],
      },
      {
        id: 'opname_sessions',
        name: 'Opname Sessions',
        displayField: 'batch_code',
        description: 'Scheduled stock-opname physical count campaigns per site.',
        fields: [
          { name: 'batch_code', label: 'Batch Code', type: 'string', required: true, unique: true },
          {
            name: 'site_location',
            label: 'Site Location',
            type: 'enum',
            required: true,
            options: ['HQ Jakarta', 'Plant Surabaya', 'Warehouse Bandung', 'Regional Medan'],
            defaultValue: 'HQ Jakarta',
          },
          { name: 'auditor', label: 'Lead Auditor', type: 'string', required: true },
          { name: 'audit_date', label: 'Audit Date', type: 'date', required: true, defaultValue: '{{getDate()}}' },
          { name: 'total_counted', label: 'Counted Items', type: 'number', required: true, defaultValue: 0, min: 0 },
          { name: 'variance_count', label: 'Variances', type: 'number', required: true, defaultValue: 0, min: 0 },
          {
            name: 'status',
            label: 'Status',
            type: 'enum',
            required: true,
            options: ['Planned', 'In Progress', 'Pending Sign-off', 'Completed'],
            defaultValue: 'In Progress',
          },
        ],
      },
      {
        id: 'opname_findings',
        name: 'Discrepancy Findings',
        displayField: 'finding_code',
        description: 'Audit mismatches, missing QR tags, and damaged equipment logs.',
        fields: [
          { name: 'finding_code', label: 'Finding ID', type: 'string', required: true, unique: true },
          {
            name: 'asset_id',
            label: 'Asset',
            type: 'relation',
            required: true,
            relationCollectionId: 'fixed_assets',
            relationDisplayField: 'asset_tag',
          },
          {
            name: 'session_id',
            label: 'Opname Batch',
            type: 'relation',
            required: true,
            relationCollectionId: 'opname_sessions',
            relationDisplayField: 'batch_code',
          },
          {
            name: 'issue_type',
            label: 'Issue Type',
            type: 'enum',
            required: true,
            options: ['Location Mismatch', 'Condition Degraded', 'Tag Missing', 'Unrecorded Asset'],
            defaultValue: 'Location Mismatch',
          },
          {
            name: 'resolution_status',
            label: 'Resolution',
            type: 'enum',
            required: true,
            options: ['Open', 'Investigating', 'Reconciled'],
            defaultValue: 'Open',
          },
          { name: 'notes', label: 'Audit Notes', type: 'text', required: true },
        ],
      },
    ],
    records: {
      fixed_assets: [
        {
          id: 'ast_01',
          asset_tag: 'AST-IT-0101',
          asset_name: 'MacBook Pro 16 M4 Max',
          category: 'IT Hardware',
          location: 'HQ Jakarta',
          custodian: 'Elena Vance',
          book_value: 3400,
          condition: 'Good',
          opname_status: 'Verified',
        },
        {
          id: 'ast_02',
          asset_tag: 'AST-MCH-0204',
          asset_name: 'CNC 5-Axis Milling Unit',
          category: 'Industrial Machinery',
          location: 'Plant Surabaya',
          custodian: 'Plant Ops Lead',
          book_value: 48500,
          condition: 'Good',
          opname_status: 'Verified',
        },
        {
          id: 'ast_03',
          asset_tag: 'AST-IT-0108',
          asset_name: 'Core Fiber Switch 48P',
          category: 'IT Hardware',
          location: 'HQ Jakarta',
          custodian: 'Marcus Chen',
          book_value: 6200,
          condition: 'Needs Service',
          opname_status: 'Pending Audit',
        },
        {
          id: 'ast_04',
          asset_tag: 'AST-LAB-0302',
          asset_name: 'Thermal Calibration Probe',
          category: 'Lab Instrument',
          location: 'Warehouse Bandung',
          custodian: 'QA Cold Chain',
          book_value: 2900,
          condition: 'Damaged',
          opname_status: 'Discrepancy',
        },
        {
          id: 'ast_05',
          asset_tag: 'AST-VEH-0401',
          asset_name: 'Electric Cargo Van #04',
          category: 'Fleet Vehicle',
          location: 'Regional Medan',
          custodian: 'Logistics Dispatch',
          book_value: 31000,
          condition: 'Good',
          opname_status: 'Pending Audit',
        },
      ],
      opname_sessions: [
        {
          id: 'opn_01',
          batch_code: 'OPN-2026-Q4-JKT',
          site_location: 'HQ Jakarta',
          auditor: 'Clara Vance',
          audit_date: '2026-12-05',
          total_counted: 142,
          variance_count: 1,
          status: 'Completed',
        },
        {
          id: 'opn_02',
          batch_code: 'OPN-2026-Q4-BDG',
          site_location: 'Warehouse Bandung',
          auditor: 'Priya Nair',
          audit_date: '2026-12-08',
          total_counted: 64,
          variance_count: 2,
          status: 'In Progress',
        },
      ],
      opname_findings: [
        {
          id: 'fnd_01',
          finding_code: 'FND-401',
          asset_id: 'ast_04',
          session_id: 'opn_02',
          issue_type: 'Condition Degraded',
          resolution_status: 'Investigating',
          notes: 'Probe housing cracked during cold-room rack inspection; RMA requested.',
        },
        {
          id: 'fnd_02',
          finding_code: 'FND-402',
          asset_id: 'ast_03',
          session_id: 'opn_01',
          issue_type: 'Tag Missing',
          resolution_status: 'Open',
          notes: 'Barcode label peeled off rack bezel; reprint QR asset tag.',
        },
      ],
    },
    pages: [
      {
        id: 'page_opn_overview',
        title: 'Opname Dashboard',
        icon: 'LayoutDashboard',
        blocks: [
          {
            id: 'blk_opn_kpi_val',
            type: 'kpi',
            title: 'Total Book Value',
            collectionId: 'fixed_assets',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'sum', field: 'book_value', format: 'currency', unit: 'USD' },
          },
          {
            id: 'blk_opn_kpi_ver',
            type: 'kpi',
            title: 'Verified Assets',
            collectionId: 'fixed_assets',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', filterField: 'opname_status', filterValue: 'Verified', format: 'number' },
          },
          {
            id: 'blk_opn_kpi_disc',
            type: 'kpi',
            title: 'Discrepancies',
            collectionId: 'fixed_assets',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', filterField: 'opname_status', filterValue: 'Discrepancy', format: 'number' },
          },
          {
            id: 'blk_opn_progress',
            type: 'widget',
            widgetType: 'progress',
            title: 'Q4 Audit Completion',
            collectionId: '',
            span24: 6,
            colSpan: 1,
            props: {
              variant: 'dashboard',
              percent: 76,
              status: 'active',
              showInfo: true,
              label: 'Physical Count Coverage',
            },
          },
          {
            id: 'blk_opn_chart_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Fixed Asset Valuation by Category',
            collectionId: '',
            span24: 14,
            colSpan: 3,
            props: {
              subtitle: 'Book value breakdown across audited asset classes',
              extraLabel: 'USD Ledger',
              bordered: true,
              hoverable: true,
            },
            children: [
              {
                id: 'blk_opn_chart',
                type: 'widget',
                widgetType: 'chart',
                title: 'Asset Value by Category',
                collectionId: 'fixed_assets',
                span24: 24,
                props: {
                  chartType: 'bar',
                  groupField: 'category',
                  valueField: 'book_value',
                  series: [
                    { label: 'Machinery', value: 48500, color: '#0284c7' },
                    { label: 'Fleet Vehicle', value: 31000, color: '#0f766e' },
                    { label: 'IT Hardware', value: 9600, color: '#2563eb' },
                    { label: 'Lab Instrument', value: 2900, color: '#d97706' },
                  ],
                },
              },
            ],
          },
          {
            id: 'blk_opn_scanner_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Field Scanner & Batch Summary',
            collectionId: '',
            span24: 10,
            colSpan: 1,
            props: {
              subtitle: 'Active Q4 physical count session',
              extraLabel: 'OPN-2026-Q4-B',
              bordered: true,
              hoverable: true,
            },
            children: [
              {
                id: 'blk_opn_qr',
                type: 'widget',
                widgetType: 'qrcode',
                title: 'Mobile Opname Scanner',
                collectionId: '',
                span24: 24,
                props: {
                  value: 'COREGRID://OPNAME/AST-IT-0101',
                  size: 112,
                  fgColor: '#0f172a',
                  status: 'active',
                  caption: 'Scan Asset Tag during physical audit',
                },
              },
              {
                id: 'blk_opn_batch_desc',
                type: 'widget',
                widgetType: 'descriptions',
                title: 'Active Audit Session',
                collectionId: '',
                span24: 24,
                props: {
                  bordered: true,
                  columns: 1,
                  items: [
                    { label: 'Audit Site', value: 'Cold Hub Surabaya & HQ' },
                    { label: 'Lead Auditor', value: 'Priya Nair (64 counted)' },
                    { label: 'Open Variance', value: '2 Discrepancy Findings' },
                  ],
                },
              },
            ],
          },
          {
            id: 'blk_opn_kanban',
            type: 'kanban',
            title: 'Asset Opname Verification Board',
            collectionId: 'fixed_assets',
            span24: 24,
            colSpan: 4,
            kanbanGroupField: 'opname_status',
            visibleFields: ['asset_tag', 'asset_name', 'location', 'custodian', 'condition', 'book_value'],
          },
        ],
      },
      {
        id: 'page_opn_assets',
        title: 'Asset Registry',
        icon: 'Box',
        blocks: [
          {
            id: 'blk_opn_assets_table',
            type: 'table',
            title: 'Fixed Asset Master Ledger',
            collectionId: 'fixed_assets',
            span24: 24,
            colSpan: 4,
            visibleFields: [
              'asset_tag',
              'asset_name',
              'category',
              'location',
              'custodian',
              'book_value',
              'condition',
              'opname_status',
            ],
            showCreateButton: true,
          },
          {
            id: 'blk_opn_assets_form',
            type: 'form',
            title: 'Register Fixed Asset',
            collectionId: 'fixed_assets',
            span24: 24,
            colSpan: 4,
            visibleFields: [
              'asset_tag',
              'asset_name',
              'category',
              'location',
              'custodian',
              'book_value',
              'condition',
            ],
          },
        ],
      },
      {
        id: 'page_opn_sessions',
        title: 'Audit Batches & Findings',
        icon: 'FileText',
        blocks: [
          {
            id: 'blk_opn_sessions_table',
            type: 'table',
            title: 'Site Opname Audit Sessions',
            collectionId: 'opname_sessions',
            span24: 24,
            colSpan: 4,
            visibleFields: ['batch_code', 'site_location', 'auditor', 'audit_date', 'total_counted', 'variance_count', 'status'],
            showCreateButton: true,
          },
          {
            id: 'blk_opn_findings_table',
            type: 'table',
            title: 'Discrepancy & Reconciliation Log',
            collectionId: 'opname_findings',
            span24: 14,
            colSpan: 2,
            visibleFields: ['finding_code', 'asset_id', 'session_id', 'issue_type', 'resolution_status', 'notes'],
            showCreateButton: true,
          },
          {
            id: 'blk_opn_findings_form',
            type: 'form',
            title: 'Report Discrepancy Finding',
            collectionId: 'opname_findings',
            span24: 10,
            colSpan: 2,
            visibleFields: ['finding_code', 'asset_id', 'session_id', 'issue_type', 'notes'],
          },
        ],
      },
    ],
    decisionTables: [
      {
        id: 'dt_opname_classify',
        name: 'Asset_Opname_Classification',
        collectionId: 'fixed_assets',
        hookEvent: 'beforeSave',
        hitPolicy: 'first_match',
        description: 'Flags damaged or missing physical assets as Discrepancy automatically.',
        aggregates: [],
        rules: [
          {
            id: 'r_opn_damaged',
            name: 'Damaged or Missing Condition -> Discrepancy',
            enabled: true,
            conditions: [
              { id: 'c_op1', field: 'condition', operator: 'in', compareToType: 'static', value: 'Damaged, Missing' },
            ],
            outputs: [{ field: 'opname_status', value: 'Discrepancy' }],
            actions: [
              { id: 'a_op1', type: 'set_field', field: 'opname_status', value: 'Discrepancy' },
              { id: 'a_op2', type: 'trigger_flow', flowId: 'flow_opname_discrepancy' },
            ],
          },
        ],
      },
    ],
    flows: [
      {
        id: 'flow_opname_discrepancy',
        name: 'Asset_Discrepancy_Escalation',
        collectionId: 'fixed_assets',
        triggerEvent: 'onUpdate',
        enabled: true,
        nodes: [
          {
            id: 'opn_n1',
            stepNumber: 1,
            type: 'trigger',
            label: '1. Trigger: Asset Updated',
            position: { x: 60, y: 120 },
            config: { collectionId: 'fixed_assets', event: 'onUpdate' },
          },
          {
            id: 'opn_n2',
            stepNumber: 2,
            type: 'rule_eval',
            label: '2. Rule Eval: Asset_Opname_Classification',
            position: { x: 350, y: 120 },
            config: { decisionTableId: 'dt_opname_classify' },
          },
          {
            id: 'opn_n3',
            stepNumber: 3,
            type: 'condition',
            label: '3. Condition: Discrepancy?',
            position: { x: 650, y: 120 },
            config: {
              mode: 'expression',
              expression: "msg.payload.opname_status == 'Discrepancy'",
              field: 'opname_status',
              operator: '==',
              value: 'Discrepancy',
            },
          },
          {
            id: 'opn_n4',
            stepNumber: 4,
            type: 'audit_log',
            label: '4. Create Discrepancy Entry',
            position: { x: 940, y: 120 },
            config: {
              targetCollectionId: 'opname_findings',
              eventName: 'ASSET_VARIANCE_FLAGGED',
              summaryTemplate: 'Asset {{msg.payload.asset_tag}} flagged for opname discrepancy review.',
            },
          },
        ],
        edges: [
          { id: 'opn_e1', source: 'opn_n1', target: 'opn_n2' },
          { id: 'opn_e2', source: 'opn_n2', target: 'opn_n3' },
          { id: 'opn_e3', source: 'opn_n3', target: 'opn_n4', branchLabel: 'True' },
        ],
      },
    ],
    executionLogs: [],
    roles: [
      { id: 'Admin', name: 'Admin', description: 'Asset governance & write-off authority', rank: 100, isSystem: true },
      { id: 'Asset Auditor', name: 'Asset Auditor', description: 'Conducts physical count & reconciles variances', rank: 80 },
      { id: 'Manager', name: 'Manager', description: 'Site manager sign-off & custodian assignment', rank: 70 },
      { id: 'Staff', name: 'Staff', description: 'Field verification & scan-only contributor', rank: 30 },
    ],
    orgGroups: [],
    positions: [],
    orgMembers: [],
    roleMappings: [],
    aclPolicies: [],
    integrationConfigs: [],
    acl: {
      Admin: {
        fixed_assets: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        opname_sessions: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        opname_findings: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      'Asset Auditor': {
        fixed_assets: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        opname_sessions: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        opname_findings: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Manager: {
        fixed_assets: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['book_value'] },
        opname_sessions: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        opname_findings: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Staff: {
        fixed_assets: { canCreate: false, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: ['book_value'], readOnlyFields: ['asset_tag', 'category', 'book_value'] },
        opname_sessions: { canCreate: false, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['batch_code', 'status'] },
        opname_findings: { canCreate: true, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['finding_code'] },
      },
    },
  };
}

// ======================== 4. HOSPITAL CLINIC & PATIENT CARE ========================

export function createClinicCareWorkspace(
  id = 'ws_clinic_care_template',
  name = 'Clinic & Patient Care (Template)'
): CoreGridWorkspace {
  return {
    id,
    name,
    description:
      'Outpatient triage command with split-pane patient queue, tabbed clinical vitals, ER escalation controls, and lab diagnostic orders.',
    appTheme: CLINIC_CARE_THEME,
    collections: [
      {
        id: 'patients',
        name: 'Patients',
        displayField: 'mrn_code',
        description: 'Registered outpatient & inpatient records with triage acuity.',
        fields: [
          { name: 'mrn_code', label: 'MRN Code', type: 'string', required: true, unique: true },
          { name: 'full_name', label: 'Patient Name', type: 'string', required: true },
          {
            name: 'department',
            label: 'Polyclinic',
            type: 'enum',
            required: true,
            options: ['General Practice', 'Cardiology', 'Pediatrics', 'Emergency'],
            defaultValue: 'General Practice',
          },
          {
            name: 'triage_level',
            label: 'Triage Level',
            type: 'enum',
            required: true,
            options: ['Routine', 'Urgent', 'Emergency'],
            defaultValue: 'Routine',
          },
          { name: 'pain_score', label: 'Acuity (1-10)', type: 'number', required: true, defaultValue: 2, min: 0, max: 10 },
          { name: 'attending_doctor', label: 'Attending Doctor', type: 'string', required: true },
          {
            name: 'visit_status',
            label: 'Visit Status',
            type: 'enum',
            required: true,
            options: ['Checked In', 'In Consultation', 'Lab Pending', 'Discharged'],
            defaultValue: 'Checked In',
          },
        ],
      },
      {
        id: 'appointments',
        name: 'Appointments',
        displayField: 'visit_code',
        description: 'Scheduled doctor consultation slots and clinical shifts.',
        fields: [
          { name: 'visit_code', label: 'Visit ID', type: 'string', required: true, unique: true },
          { name: 'patient_id', label: 'Patient', type: 'relation', required: true, relationCollectionId: 'patients' },
          { name: 'doctor_name', label: 'Physician', type: 'string', required: true },
          { name: 'visit_date', label: 'Visit Date', type: 'date', required: true },
          { name: 'room_no', label: 'Exam Room', type: 'string', required: true },
          {
            name: 'status',
            label: 'Slot Status',
            type: 'enum',
            required: true,
            options: ['Confirmed', 'Checked In', 'Completed', 'Cancelled'],
            defaultValue: 'Confirmed',
          },
        ],
      },
      {
        id: 'lab_orders',
        name: 'Lab Orders',
        displayField: 'lab_code',
        description: 'Diagnostic blood panels, imaging scans, and critical flags.',
        fields: [
          { name: 'lab_code', label: 'Order Code', type: 'string', required: true, unique: true },
          { name: 'patient_id', label: 'Patient', type: 'relation', required: true, relationCollectionId: 'patients' },
          {
            name: 'panel_type',
            label: 'Lab Panel',
            type: 'enum',
            required: true,
            options: ['CBC Hematology', 'Troponin I Stat', 'Chest X-Ray', 'Lipid Profile'],
            defaultValue: 'CBC Hematology',
          },
          {
            name: 'priority',
            label: 'Priority',
            type: 'enum',
            required: true,
            options: ['Standard', 'STAT'],
            defaultValue: 'Standard',
          },
          {
            name: 'status',
            label: 'Result Status',
            type: 'enum',
            required: true,
            options: ['Ordered', 'Sample Collected', 'Verified'],
            defaultValue: 'Ordered',
          },
        ],
      },
    ],
    records: {
      patients: [
        {
          id: 'pat_01',
          mrn_code: 'MRN-2026-081',
          full_name: 'Hendra Wijaya',
          department: 'Cardiology',
          triage_level: 'Emergency',
          pain_score: 8,
          attending_doctor: 'Dr. Aris Setiawan',
          visit_status: 'In Consultation',
        },
        {
          id: 'pat_02',
          mrn_code: 'MRN-2026-082',
          full_name: 'Sari Wulandari',
          department: 'General Practice',
          triage_level: 'Routine',
          pain_score: 2,
          attending_doctor: 'Dr. Maya Putri',
          visit_status: 'Checked In',
        },
        {
          id: 'pat_03',
          mrn_code: 'MRN-2026-083',
          full_name: 'Kevin Tanoto',
          department: 'Pediatrics',
          triage_level: 'Urgent',
          pain_score: 6,
          attending_doctor: 'Dr. Maya Putri',
          visit_status: 'Lab Pending',
        },
        {
          id: 'pat_04',
          mrn_code: 'MRN-2026-084',
          full_name: 'Lestari Dewi',
          department: 'General Practice',
          triage_level: 'Routine',
          pain_score: 1,
          attending_doctor: 'Dr. Aris Setiawan',
          visit_status: 'Discharged',
        },
      ],
      appointments: [
        {
          id: 'apt_01',
          visit_code: 'VST-901',
          patient_id: 'pat_01',
          doctor_name: 'Dr. Aris Setiawan',
          visit_date: '2026-12-08',
          room_no: 'ER-Bay 02',
          status: 'Checked In',
        },
        {
          id: 'apt_02',
          visit_code: 'VST-902',
          patient_id: 'pat_02',
          doctor_name: 'Dr. Maya Putri',
          visit_date: '2026-12-08',
          room_no: 'Poli-A 104',
          status: 'Confirmed',
        },
      ],
      lab_orders: [
        {
          id: 'lab_01',
          lab_code: 'LAB-7721',
          patient_id: 'pat_01',
          panel_type: 'Troponin I Stat',
          priority: 'STAT',
          status: 'Sample Collected',
        },
        {
          id: 'lab_02',
          lab_code: 'LAB-7722',
          patient_id: 'pat_03',
          panel_type: 'CBC Hematology',
          priority: 'Standard',
          status: 'Ordered',
        },
      ],
    },
    pages: [
      {
        id: 'page_clinic_cmd',
        title: 'Clinical Command',
        icon: 'LayoutDashboard',
        blocks: [
          {
            id: 'blk_cln_crumb',
            type: 'widget',
            widgetType: 'breadcrumb',
            title: 'Clinical Breadcrumb',
            collectionId: '',
            span24: 24,
            props: {
              separator: '/',
              items: [
                { label: 'Hospital Operations', targetPageId: '' },
                { label: 'Outpatient Triage', targetPageId: '' },
                { label: 'Live Shift Command', targetPageId: '' },
              ],
            },
          },
          {
            id: 'blk_cln_alert',
            type: 'widget',
            widgetType: 'alert',
            title: 'Triage Protocol Notice',
            collectionId: '',
            span24: 24,
            props: {
              severity: 'warning',
              message: '1 Emergency Cardiology case (MRN-2026-081) flagged for STAT Troponin follow-up.',
              description: 'Acuity scores >= 7 automatically trigger ER physician notification via Flow Engine.',
              closable: true,
              showIcon: true,
            },
          },
          {
            id: 'blk_cln_kpi_patients',
            type: 'kpi',
            title: 'Active Shift Patients',
            collectionId: 'patients',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', format: 'number' },
          },
          {
            id: 'blk_cln_kpi_emergency',
            type: 'kpi',
            title: 'Emergency Acuity',
            collectionId: 'patients',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', filterField: 'triage_level', filterValue: 'Emergency', format: 'number' },
          },
          {
            id: 'blk_cln_kpi_stat_lab',
            type: 'kpi',
            title: 'STAT Lab Orders',
            collectionId: 'lab_orders',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', filterField: 'priority', filterValue: 'STAT', format: 'number' },
          },
          {
            id: 'blk_cln_stat_wait',
            type: 'widget',
            widgetType: 'statistic',
            title: 'Avg Triage Wait Time',
            collectionId: '',
            span24: 6,
            colSpan: 1,
            props: { value: 14, suffix: ' min', trend: '-18%', trendDirection: 'up', precision: 0 },
          },
          {
            id: 'blk_cln_splitter',
            type: 'widget',
            widgetType: 'splitter',
            title: 'Outpatient Queue & Clinical Workspace',
            collectionId: '',
            span24: 24,
            props: { orientation: 'horizontal', initialSplitPct: 48, minHeight: 380 },
            slots: {
              pane1: [
                {
                  id: 'blk_cln_queue_list',
                  type: 'widget',
                  widgetType: 'list',
                  title: 'Live Patient Queue',
                  collectionId: '',
                  span24: 24,
                  props: {
                    items: [
                      { title: 'Hendra Wijaya · MRN-2026-081', description: 'Cardiology · Acuity 8/10 · Emergency Bay 02', meta: 'STAT' },
                      { title: 'Kevin Tanoto · MRN-2026-083', description: 'Pediatrics · CBC Lab Pending', meta: 'Urgent' },
                      { title: 'Sari Wulandari · MRN-2026-082', description: 'General Practice · Room Poli-A 104', meta: 'Checked In' },
                    ],
                  },
                },
                {
                  id: 'blk_cln_cal',
                  type: 'widget',
                  widgetType: 'calendar',
                  title: 'Physician Shift & Lab Schedule',
                  collectionId: '',
                  span24: 24,
                  props: {
                    compact: true,
                    events: [
                      { day: 8, title: 'Cardiology Ward Round', tone: 'rose' },
                      { day: 12, title: 'Pediatric Immunization', tone: 'blue' },
                      { day: 19, title: 'Pharmacy Audit', tone: 'emerald' },
                    ],
                  },
                },
              ],
              pane2: [
                {
                  id: 'blk_cln_tabs',
                  type: 'widget',
                  widgetType: 'tabs',
                  title: 'Patient Chart Inspector',
                  collectionId: '',
                  span24: 24,
                  props: {
                    variant: 'card',
                    tabs: [
                      { key: 'tab_1', label: 'Vitals & Ward Capacity' },
                      { key: 'tab_2', label: 'Triage Escalation' },
                      { key: 'tab_3', label: 'Care Team & Handover' },
                    ],
                  },
                  slots: {
                    tab_1: [
                      {
                        id: 'blk_cln_desc',
                        type: 'widget',
                        widgetType: 'descriptions',
                        title: 'Active Patient Vitals (MRN-2026-081)',
                        collectionId: '',
                        span24: 24,
                        props: {
                          bordered: true,
                          columns: 2,
                          items: [
                            { label: 'Blood Pressure', value: '148 / 94 mmHg' },
                            { label: 'Heart Rate', value: '108 bpm (Sinus Tach)' },
                            { label: 'SpO2 Saturation', value: '96% Room Air' },
                            { label: 'Body Temp', value: '37.4 °C' },
                          ],
                        },
                      },
                      {
                        id: 'blk_cln_gauge',
                        type: 'widget',
                        widgetType: 'gauge',
                        title: 'ICU & ER Bed Occupancy',
                        collectionId: '',
                        span24: 24,
                        props: {
                          value: 74,
                          min: 0,
                          max: 100,
                          unit: '%',
                          label: '18 / 24 Acute Beds Occupied',
                          warningThreshold: 75,
                          goodThreshold: 55,
                        },
                      },
                    ],
                    tab_2: [
                      {
                        id: 'blk_cln_radio',
                        type: 'widget',
                        widgetType: 'radio',
                        title: 'Triage Classification',
                        collectionId: '',
                        span24: 24,
                        props: {
                          label: 'Assign Triage Lane',
                          optionStyle: 'button',
                          options: ['Routine', 'Urgent', 'Emergency'],
                          defaultValue: 'Emergency',
                        },
                      },
                      {
                        id: 'blk_cln_slider',
                        type: 'widget',
                        widgetType: 'slider',
                        title: 'Acuity / Pain Scale',
                        collectionId: '',
                        span24: 24,
                        props: {
                          label: 'Patient Pain Index (0–10)',
                          min: 0,
                          max: 10,
                          step: 1,
                          range: false,
                          defaultValue: 8,
                          unit: ' pts',
                        },
                      },
                      {
                        id: 'blk_cln_switch',
                        type: 'widget',
                        widgetType: 'switch',
                        title: 'Isolation Protocol',
                        collectionId: '',
                        span24: 12,
                        props: {
                          label: 'Airborne Isolation Guard',
                          checkedLabel: 'ACTIVE',
                          uncheckedLabel: 'OFF',
                          defaultChecked: false,
                        },
                      },
                      {
                        id: 'blk_cln_popconfirm',
                        type: 'widget',
                        widgetType: 'popconfirm',
                        title: 'Code Escalation',
                        collectionId: '',
                        span24: 12,
                        props: {
                          buttonLabel: 'Page On-Call Cardiologist',
                          confirmTitle: 'Dispatch STAT pager alert to Cardiology On-Call?',
                          okText: 'Dispatch Page',
                          cancelText: 'Cancel',
                          danger: true,
                        },
                      },
                    ],
                    tab_3: [
                      {
                        id: 'blk_cln_avatar',
                        type: 'widget',
                        widgetType: 'avatar',
                        title: 'On-Duty Clinical Team',
                        collectionId: '',
                        span24: 24,
                        props: {
                          mode: 'group',
                          name: 'Dr. Aris Setiawan',
                          role: 'Shift Lead',
                          shape: 'circle',
                          size: 'lg',
                          status: 'online',
                          groupMembers: ['Dr. Aris S.', 'Dr. Maya P.', 'Ns. Rina K.', 'Lab Tech A.'],
                        },
                      },
                      {
                        id: 'blk_cln_timeline',
                        type: 'widget',
                        widgetType: 'timeline',
                        title: 'Clinical Shift Timeline',
                        collectionId: '',
                        span24: 24,
                        props: {
                          items: [
                            { time: '08:05', title: 'ER Triage Intake', detail: 'MRN-2026-081 admitted to Bay 02', tone: 'rose' },
                            { time: '08:18', title: 'STAT Lab Drawn', detail: 'Troponin I sample sent via pneumatic tube', tone: 'blue' },
                            { time: '08:30', title: 'Nursing Handover', detail: 'Morning shift vitals verified', tone: 'emerald' },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
      {
        id: 'page_clinic_patients',
        title: 'Patient Registry',
        icon: 'Building2',
        blocks: [
          {
            id: 'blk_cln_intake_drawer',
            type: 'widget',
            widgetType: 'drawer',
            title: 'Clinical Intake SOP Drawer',
            collectionId: '',
            span24: 24,
            props: {
              triggerLabel: 'Open Patient Intake & Safety Checklist',
              drawerTitle: 'Standard Triage & Intake SOP',
              placement: 'right',
              bodyText: 'Follow each step before admitting or discharging a patient.',
            },
            children: [
              {
                id: 'blk_cln_drawer_steps',
                type: 'widget',
                widgetType: 'steps',
                title: 'Intake Steps',
                collectionId: '',
                span24: 24,
                props: {
                  direction: 'vertical',
                  current: 1,
                  items: [
                    { title: 'Identity & MRN Check', description: 'Verify wristband barcode & insurance card' },
                    { title: 'Vitals & Allergy Screen', description: 'Record BP, SpO2, Temp, and drug allergies' },
                    { title: 'Assign Polyclinic', description: 'Route to General, Cardiology, or ER bay' },
                  ],
                },
              },
              {
                id: 'blk_cln_drawer_checks',
                type: 'widget',
                widgetType: 'checkbox',
                title: 'Pre-Consult Safety Checks',
                collectionId: '',
                span24: 24,
                props: {
                  label: 'Mandatory Verification',
                  showSelectAll: true,
                  direction: 'vertical',
                  options: ['Consent Form Signed', 'Allergies Verified', 'Fall Risk Screened'],
                  defaultChecked: ['Consent Form Signed', 'Allergies Verified'],
                },
              },
            ],
          },
          {
            id: 'blk_cln_pat_table',
            type: 'table',
            title: 'Patient Master Registry',
            collectionId: 'patients',
            span24: 24,
            colSpan: 4,
            visibleFields: ['mrn_code', 'full_name', 'department', 'triage_level', 'pain_score', 'attending_doctor', 'visit_status'],
            showCreateButton: true,
          },
        ],
      },
      {
        id: 'page_clinic_labs',
        title: 'Lab Orders & Forms',
        icon: 'FileText',
        blocks: [
          {
            id: 'blk_cln_lab_tabs',
            type: 'widget',
            widgetType: 'tabs',
            title: 'Diagnostics & Requests',
            collectionId: '',
            span24: 24,
            props: {
              variant: 'line',
              tabs: [
                { key: 'tab_1', label: 'Active Lab Orders' },
                { key: 'tab_2', label: 'New Diagnostic Order' },
              ],
            },
            slots: {
              tab_1: [
                {
                  id: 'blk_cln_lab_table',
                  type: 'table',
                  title: 'Laboratory & Radiology Queue',
                  collectionId: 'lab_orders',
                  span24: 24,
                  visibleFields: ['lab_code', 'patient_id', 'panel_type', 'priority', 'status'],
                  showCreateButton: true,
                },
              ],
              tab_2: [
                {
                  id: 'blk_cln_lab_form',
                  type: 'form',
                  title: 'Submit Lab Order',
                  collectionId: 'lab_orders',
                  span24: 24,
                  visibleFields: ['lab_code', 'patient_id', 'panel_type', 'priority', 'status'],
                },
              ],
            },
          },
        ],
      },
    ],
    decisionTables: [
      {
        id: 'dt_clinic_triage',
        name: 'Clinical_Triage_Escalation',
        collectionId: 'patients',
        hookEvent: 'beforeSave',
        hitPolicy: 'first_match',
        description: 'Elevates patients with pain score >= 7 to Emergency triage automatically.',
        aggregates: [],
        rules: [
          {
            id: 'r_cln_emerg',
            name: 'High Acuity >= 7 -> Emergency',
            enabled: true,
            conditions: [
              { id: 'c_cl1', field: 'pain_score', operator: '>=', compareToType: 'static', value: '7' },
            ],
            outputs: [{ field: 'triage_level', value: 'Emergency' }],
            actions: [
              { id: 'a_cl1', type: 'set_field', field: 'triage_level', value: 'Emergency' },
              { id: 'a_cl2', type: 'trigger_flow', flowId: 'flow_clinic_alert' },
            ],
          },
        ],
      },
    ],
    flows: [
      {
        id: 'flow_clinic_alert',
        name: 'Critical_Vitals_Alert_Pipeline',
        collectionId: 'patients',
        triggerEvent: 'onCreate',
        enabled: true,
        nodes: [
          {
            id: 'cln_n1',
            stepNumber: 1,
            type: 'trigger',
            label: '1. Trigger: Patient Check-In',
            position: { x: 60, y: 120 },
            config: { collectionId: 'patients', event: 'onCreate' },
          },
          {
            id: 'cln_n2',
            stepNumber: 2,
            type: 'rule_eval',
            label: '2. Rule Eval: Clinical_Triage_Escalation',
            position: { x: 340, y: 120 },
            config: { decisionTableId: 'dt_clinic_triage' },
          },
          {
            id: 'cln_n3',
            stepNumber: 3,
            type: 'condition',
            label: '3. Condition: Emergency Lane?',
            position: { x: 640, y: 120 },
            config: {
              mode: 'expression',
              expression: "msg.payload.triage_level == 'Emergency'",
              field: 'triage_level',
              operator: '==',
              value: 'Emergency',
            },
          },
          {
            id: 'cln_n4',
            stepNumber: 4,
            type: 'audit_log',
            label: '4. Log ER Dispatch',
            position: { x: 930, y: 120 },
            config: {
              targetCollectionId: 'lab_orders',
              eventName: 'ER_TRIAGE_ESCALATED',
              summaryTemplate: 'Emergency triage escalation for {{msg.payload.mrn_code}}.',
            },
          },
        ],
        edges: [
          { id: 'cln_e1', source: 'cln_n1', target: 'cln_n2' },
          { id: 'cln_e2', source: 'cln_n2', target: 'cln_n3' },
          { id: 'cln_e3', source: 'cln_n3', target: 'cln_n4', branchLabel: 'True' },
        ],
      },
    ],
    executionLogs: [],
    roles: [
      { id: 'Admin', name: 'Admin', description: 'Medical Director & HIPAA compliance admin', rank: 100, isSystem: true },
      { id: 'Chief Physician', name: 'Chief Physician', description: 'Clinical authority across triage & diagnostics', rank: 85 },
      { id: 'Manager', name: 'Manager', description: 'Head Nurse & Polyclinic supervisor', rank: 70 },
      { id: 'Staff', name: 'Staff', description: 'Front-desk registration & triage nurse', rank: 30 },
    ],
    orgGroups: [],
    positions: [],
    orgMembers: [],
    roleMappings: [],
    aclPolicies: [],
    integrationConfigs: [],
    acl: {
      Admin: {
        patients: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        appointments: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        lab_orders: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      'Chief Physician': {
        patients: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        appointments: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        lab_orders: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Manager: {
        patients: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        appointments: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        lab_orders: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Staff: {
        patients: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['mrn_code'] },
        appointments: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['visit_code'] },
        lab_orders: { canCreate: false, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['lab_code', 'status'] },
      },
    },
  };
}

// ======================== 5. E-COMMERCE & OMNICHANNEL OMS ========================

export function createEcommerceOmsWorkspace(
  id = 'ws_ecommerce_oms_template',
  name = 'E-Commerce & Omnichannel OMS (Template)'
): CoreGridWorkspace {
  return {
    id,
    name,
    description:
      'Omnichannel storefront pulse with hero campaign Carousel, Masonry analytics cards, TreeMap revenue split, and multi-step fulfillment.',
    appTheme: ECOMMERCE_OMS_THEME,
    collections: [
      {
        id: 'orders',
        name: 'Customer Orders',
        displayField: 'order_no',
        description: 'Marketplace, direct webstore, and wholesale B2B orders.',
        fields: [
          { name: 'order_no', label: 'Order #', type: 'string', required: true, unique: true },
          { name: 'customer_name', label: 'Customer', type: 'string', required: true },
          {
            name: 'channel',
            label: 'Sales Channel',
            type: 'enum',
            required: true,
            options: ['Webstore Direct', 'Shopee Mall', 'Tokopedia Official', 'TikTok Shop', 'B2B Wholesale'],
            defaultValue: 'Webstore Direct',
          },
          { name: 'order_total', label: 'Total (USD)', type: 'number', required: true, defaultValue: 120 },
          {
            name: 'warehouse_hub',
            label: 'Fulfillment Hub',
            type: 'enum',
            required: true,
            options: ['Jakarta Hub', 'Surabaya Hub', 'Bandung Hub'],
            defaultValue: 'Jakarta Hub',
          },
          {
            name: 'fulfillment_status',
            label: 'Fulfillment Stage',
            type: 'enum',
            required: true,
            options: ['Paid', 'Picking', 'Packed', 'Shipped', 'Delivered'],
            defaultValue: 'Paid',
          },
        ],
      },
      {
        id: 'products',
        name: 'Product Catalog',
        displayField: 'sku',
        description: 'Active SKUs, omnichannel inventory levels, and pricing.',
        fields: [
          { name: 'sku', label: 'SKU Code', type: 'string', required: true, unique: true },
          { name: 'product_name', label: 'Product Name', type: 'string', required: true },
          {
            name: 'category',
            label: 'Category',
            type: 'enum',
            required: true,
            options: ['Electronics', 'Home Living', 'Apparel', 'Accessories'],
            defaultValue: 'Electronics',
          },
          { name: 'price_usd', label: 'Unit Price ($)', type: 'number', required: true, defaultValue: 49 },
          { name: 'stock_qty', label: 'Available Stock', type: 'number', required: true, defaultValue: 100 },
          {
            name: 'status',
            label: 'Catalog Status',
            type: 'enum',
            required: true,
            options: ['Published', 'Low Stock', 'Archived'],
            defaultValue: 'Published',
          },
        ],
      },
      {
        id: 'returns_rma',
        name: 'Returns & RMA',
        displayField: 'rma_code',
        description: 'Customer return authorizations and refund tracking.',
        fields: [
          { name: 'rma_code', label: 'RMA #', type: 'string', required: true, unique: true },
          { name: 'order_id', label: 'Order', type: 'relation', required: true, relationCollectionId: 'orders' },
          {
            name: 'reason',
            label: 'Return Reason',
            type: 'enum',
            required: true,
            options: ['Wrong Size', 'Damaged in Transit', 'Defective Unit', 'Customer Remorse'],
            defaultValue: 'Damaged in Transit',
          },
          {
            name: 'status',
            label: 'Resolution',
            type: 'enum',
            required: true,
            options: ['Requested', 'Inspecting', 'Refunded', 'Replaced'],
            defaultValue: 'Requested',
          },
        ],
      },
    ],
    records: {
      orders: [
        {
          id: 'ord_01',
          order_no: 'ORD-88201',
          customer_name: 'Nadia Tan',
          channel: 'Webstore Direct',
          order_total: 420,
          warehouse_hub: 'Jakarta Hub',
          fulfillment_status: 'Picking',
        },
        {
          id: 'ord_02',
          order_no: 'ORD-88202',
          customer_name: 'Budi Santoso',
          channel: 'Shopee Mall',
          order_total: 185,
          warehouse_hub: 'Surabaya Hub',
          fulfillment_status: 'Packed',
        },
        {
          id: 'ord_03',
          order_no: 'ORD-88203',
          customer_name: 'PT Mitra Retail',
          channel: 'B2B Wholesale',
          order_total: 3850,
          warehouse_hub: 'Jakarta Hub',
          fulfillment_status: 'Paid',
        },
        {
          id: 'ord_04',
          order_no: 'ORD-88204',
          customer_name: 'Clara Lim',
          channel: 'TikTok Shop',
          order_total: 92,
          warehouse_hub: 'Bandung Hub',
          fulfillment_status: 'Shipped',
        },
      ],
      products: [
        {
          id: 'prd_01',
          sku: 'SKU-ANC-900',
          product_name: 'Studio ANC Wireless Headphones',
          category: 'Electronics',
          price_usd: 185,
          stock_qty: 142,
          status: 'Published',
        },
        {
          id: 'prd_02',
          sku: 'SKU-KBD-75',
          product_name: 'Aluminum Mechanical Keyboard 75%',
          category: 'Electronics',
          price_usd: 129,
          stock_qty: 18,
          status: 'Low Stock',
        },
        {
          id: 'prd_03',
          sku: 'SKU-LMP-04',
          product_name: 'Smart LED Desk Light Bar',
          category: 'Home Living',
          price_usd: 64,
          stock_qty: 310,
          status: 'Published',
        },
      ],
      returns_rma: [
        {
          id: 'rma_01',
          rma_code: 'RMA-2026-19',
          order_id: 'ord_04',
          reason: 'Damaged in Transit',
          status: 'Inspecting',
        },
      ],
    },
    pages: [
      {
        id: 'page_oms_pulse',
        title: 'Storefront Pulse',
        icon: 'LayoutDashboard',
        blocks: [
          {
            id: 'blk_oms_carousel',
            type: 'widget',
            widgetType: 'carousel',
            title: 'Campaign Highlights',
            collectionId: '',
            span24: 24,
            props: {
              autoplay: true,
              intervalMs: 5000,
              slides: [
                {
                  title: '12.12 Omnichannel Peak Campaign',
                  subtitle: 'Live inventory sync across Webstore Direct, Shopee Mall, and Tokopedia Official',
                  accent: '#ea580c',
                  metric: '+38% GMV',
                },
                {
                  title: 'Same-Day Express Hub SLA',
                  subtitle: 'Orders verified before 15:00 WIB dispatch from nearest regional warehouse',
                  accent: '#0f766e',
                  metric: '98.4% On-Time',
                },
                {
                  title: 'B2B Wholesale Portal Live',
                  subtitle: 'Automated tiered pricing & high-value fraud screening active',
                  accent: '#1d4ed8',
                  metric: '$0 Chargeback',
                },
              ],
            },
          },
          {
            id: 'blk_oms_toolbar_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Channel Telemetry Scope',
            collectionId: '',
            span24: 24,
            props: { subtitle: 'Filter live omnichannel storefronts & courier SLA', extraLabel: '12.12 Peak Live', bordered: true, hoverable: false },
            children: [
              {
                id: 'blk_oms_toolbar_flex',
                type: 'widget',
                widgetType: 'flex',
                title: 'Channel Toolbar',
                collectionId: '',
                span24: 24,
                props: { direction: 'row', justify: 'between', align: 'center', wrap: true, gap: 12 },
                children: [
                  {
                    id: 'blk_oms_segmented',
                    type: 'widget',
                    widgetType: 'segmented',
                    title: 'Channel Scope',
                    collectionId: '',
                    span24: 14,
                    props: {
                      options: ['All Channels', 'Webstore Direct', 'Marketplace', 'B2B Wholesale'],
                      defaultValue: 'All Channels',
                      block: false,
                    },
                  },
                  {
                    id: 'blk_oms_sync_badge',
                    type: 'widget',
                    widgetType: 'badge',
                    title: 'Warehouse Queue',
                    collectionId: '',
                    span24: 10,
                    props: { label: 'Orders Ready to Pack', count: 18, overflowCount: 99, dot: false, status: 'processing', statusText: 'Sync Active' },
                  },
                ],
              },
            ],
          },
          {
            id: 'blk_oms_kpi_orders',
            type: 'kpi',
            title: 'Tracked Orders',
            collectionId: 'orders',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', format: 'number' },
          },
          {
            id: 'blk_oms_kpi_gmv',
            type: 'kpi',
            title: 'Order Value Sum',
            collectionId: 'orders',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'sum', field: 'total_usd', format: 'currency', unit: 'USD' },
          },
          {
            id: 'blk_oms_st2',
            type: 'widget',
            widgetType: 'statistic',
            title: 'Checkout Conversion',
            collectionId: '',
            span24: 6,
            colSpan: 1,
            props: { value: 4.7, suffix: '%', trend: '+0.6%', trendDirection: 'up', precision: 1 },
          },
          {
            id: 'blk_oms_st3',
            type: 'widget',
            widgetType: 'statistic',
            title: 'Same-Day Dispatch SLA',
            collectionId: '',
            span24: 6,
            colSpan: 1,
            props: { value: 98.4, suffix: '%', trend: '+1.2%', trendDirection: 'up', precision: 1 },
          },
          {
            id: 'blk_oms_trend_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Weekly Order Volume Trend',
            collectionId: '',
            span24: 14,
            colSpan: 3,
            props: { subtitle: 'Daily checkout throughput across 6-day flash window', extraLabel: 'Area Trend', bordered: true, hoverable: true },
            children: [
              {
                id: 'blk_oms_chart',
                type: 'widget',
                widgetType: 'chart',
                title: 'Daily Verified Orders',
                collectionId: '',
                span24: 24,
                props: {
                  chartType: 'area',
                  unit: ' orders',
                  series: [
                    { label: 'Mon', value: 310, color: '#ea580c' },
                    { label: 'Tue', value: 425, color: '#ea580c' },
                    { label: 'Wed', value: 390, color: '#ea580c' },
                    { label: 'Thu', value: 540, color: '#0f766e' },
                    { label: 'Fri', value: 680, color: '#ea580c' },
                    { label: 'Sat', value: 790, color: '#0f766e' },
                  ],
                },
              },
            ],
          },
          {
            id: 'blk_oms_mix_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Channel Revenue Mix',
            collectionId: '',
            span24: 10,
            colSpan: 1,
            props: { subtitle: 'GMV contribution ($k)', extraLabel: 'Live Share', bordered: true, hoverable: true },
            children: [
              {
                id: 'blk_oms_treemap',
                type: 'widget',
                widgetType: 'treemap',
                title: 'GMV by Channel',
                collectionId: '',
                span24: 24,
                props: {
                  items: [
                    { label: 'Webstore', value: 520, color: '#ea580c' },
                    { label: 'Shopee', value: 410, color: '#f97316' },
                    { label: 'Tokopedia', value: 290, color: '#0f766e' },
                    { label: 'B2B', value: 195, color: '#2563eb' },
                    { label: 'TikTok', value: 140, color: '#7c3aed' },
                  ],
                },
              },
            ],
          },
          {
            id: 'blk_oms_mcard2',
            type: 'widget',
            widgetType: 'card',
            title: 'Campaign & CSAT Pulse',
            collectionId: '',
            span24: 12,
            colSpan: 2,
            props: { subtitle: 'Customer experience score & active promo tags', extraLabel: '4.8 / 5', bordered: true, hoverable: true },
            children: [
              {
                id: 'blk_oms_rate',
                type: 'widget',
                widgetType: 'rate',
                title: 'Buyer Satisfaction',
                collectionId: '',
                span24: 24,
                props: { label: 'Verified Delivery Rating', count: 5, defaultValue: 4.5, allowHalf: true, iconKind: 'star' },
              },
              {
                id: 'blk_oms_tags',
                type: 'widget',
                widgetType: 'tag',
                title: 'Active Promo Badges',
                collectionId: '',
                span24: 24,
                props: {
                  closable: true,
                  editable: true,
                  tags: [
                    { text: '12.12 Flash Sale', tone: 'amber' },
                    { text: 'Free Express', tone: 'emerald' },
                    { text: 'COD Guard On', tone: 'blue' },
                  ],
                },
              },
              {
                id: 'blk_oms_prog',
                type: 'widget',
                widgetType: 'progress',
                title: 'Flash Allocation',
                collectionId: '',
                span24: 24,
                props: { variant: 'line', percent: 81, status: 'active', showInfo: true, label: 'Campaign Stock Sold' },
              },
            ],
          },
          {
            id: 'blk_oms_mcard3',
            type: 'widget',
            widgetType: 'card',
            title: 'Fulfillment & RMA Policies',
            collectionId: '',
            span24: 12,
            colSpan: 2,
            props: { subtitle: 'Standard courier & fraud SOPs', extraLabel: 'SOP Rules', bordered: true, hoverable: true },
            children: [
              {
                id: 'blk_oms_collapse',
                type: 'widget',
                widgetType: 'collapse',
                title: 'Policy Accordion',
                collectionId: '',
                span24: 24,
                props: {
                  accordion: true,
                  panels: [
                    { key: 'panel_1', title: 'High-Value Order Guard', summary: 'Orders >= $1,000 require manual payment & address verification before picking.' },
                    { key: 'panel_2', title: 'Express Courier Cutoff', summary: 'All orders packed before 15:00 WIB are handed to courier same day.' },
                    { key: 'panel_3', title: 'Damaged Transit RMA Fast-Track', summary: 'Upload unboxing photo within 48h to auto-issue warehouse replacement.' },
                  ],
                },
              },
            ],
          },
        ],
      },
      {
        id: 'page_oms_orders',
        title: 'Order Fulfillment',
        icon: 'Kanban',
        blocks: [
          {
            id: 'blk_oms_steps',
            type: 'widget',
            widgetType: 'steps',
            title: 'Standard Fulfillment Pipeline',
            collectionId: '',
            span24: 24,
            props: {
              direction: 'horizontal',
              current: 2,
              items: [
                { title: 'Paid & Verified', description: 'Payment & fraud clear' },
                { title: 'Warehouse Pick', description: 'Bin & SKU scan' },
                { title: 'Packed & Labeled', description: 'AWB generated' },
                { title: 'Courier Dispatched', description: 'Live tracking active' },
              ],
            },
          },
          {
            id: 'blk_oms_kanban',
            type: 'kanban',
            title: 'Omnichannel Order Board',
            collectionId: 'orders',
            span24: 24,
            colSpan: 4,
            kanbanGroupField: 'fulfillment_status',
            visibleFields: ['order_no', 'customer_name', 'channel', 'order_total', 'warehouse_hub'],
          },
          {
            id: 'blk_oms_table',
            type: 'table',
            title: 'All Customer Orders',
            collectionId: 'orders',
            span24: 24,
            colSpan: 4,
            visibleFields: ['order_no', 'customer_name', 'channel', 'order_total', 'warehouse_hub', 'fulfillment_status'],
            showCreateButton: true,
          },
        ],
      },
      {
        id: 'page_oms_catalog',
        title: 'Catalog & Media',
        icon: 'Box',
        blocks: [
          {
            id: 'blk_oms_cat_splitter',
            type: 'widget',
            widgetType: 'splitter',
            title: 'SKU Catalog & Asset Upload',
            collectionId: '',
            span24: 24,
            props: { orientation: 'horizontal', initialSplitPct: 60, minHeight: 360 },
            slots: {
              pane1: [
                {
                  id: 'blk_oms_prd_table',
                  type: 'table',
                  title: 'Omnichannel SKU Master',
                  collectionId: 'products',
                  span24: 24,
                  visibleFields: ['sku', 'product_name', 'category', 'price_usd', 'stock_qty', 'status'],
                  showCreateButton: true,
                },
              ],
              pane2: [
                {
                  id: 'blk_oms_prd_form',
                  type: 'form',
                  title: 'Add / Edit Product SKU',
                  collectionId: 'products',
                  span24: 24,
                  visibleFields: ['sku', 'product_name', 'category', 'price_usd', 'stock_qty', 'status'],
                },
                {
                  id: 'blk_oms_upload',
                  type: 'widget',
                  widgetType: 'upload',
                  title: 'Product Spec & Lookbook Media',
                  collectionId: '',
                  span24: 24,
                  props: {
                    label: 'Upload SKU Photos or CSV Price Sheet',
                    multiple: true,
                    accept: '.png,.jpg,.csv,.pdf',
                    hint: 'Attach promotional banners or SKU spec sheets.',
                  },
                },
              ],
            },
          },
        ],
      },
    ],
    decisionTables: [
      {
        id: 'dt_oms_routing',
        name: 'Order_Routing_Matrix',
        collectionId: 'orders',
        hookEvent: 'beforeSave',
        hitPolicy: 'first_match',
        description: 'Routes B2B Wholesale orders to Jakarta Hub automatically.',
        aggregates: [],
        rules: [
          {
            id: 'r_oms_b2b',
            name: 'B2B Wholesale -> Jakarta Hub',
            enabled: true,
            conditions: [
              { id: 'c_om1', field: 'channel', operator: '==', compareToType: 'static', value: 'B2B Wholesale' },
            ],
            outputs: [{ field: 'warehouse_hub', value: 'Jakarta Hub' }],
            actions: [
              { id: 'a_om1', type: 'set_field', field: 'warehouse_hub', value: 'Jakarta Hub' },
            ],
          },
        ],
      },
    ],
    flows: [
      {
        id: 'flow_oms_high_value',
        name: 'High_Value_Order_Fulfillment',
        collectionId: 'orders',
        triggerEvent: 'onCreate',
        enabled: true,
        nodes: [
          {
            id: 'oms_n1',
            stepNumber: 1,
            type: 'trigger',
            label: '1. Trigger: Order Placed',
            position: { x: 60, y: 120 },
            config: { collectionId: 'orders', event: 'onCreate' },
          },
          {
            id: 'oms_n2',
            stepNumber: 2,
            type: 'rule_eval',
            label: '2. Rule Eval: Order_Routing_Matrix',
            position: { x: 340, y: 120 },
            config: { decisionTableId: 'dt_oms_routing' },
          },
          {
            id: 'oms_n3',
            stepNumber: 3,
            type: 'condition',
            label: '3. Condition: Order >= $1,000?',
            position: { x: 640, y: 120 },
            config: {
              mode: 'expression',
              expression: 'msg.payload.order_total >= 1000',
              field: 'order_total',
              operator: '>=',
              value: '1000',
            },
          },
          {
            id: 'oms_n4',
            stepNumber: 4,
            type: 'audit_log',
            label: '4. Flag Priority VIP Dispatch',
            position: { x: 930, y: 120 },
            config: {
              targetCollectionId: 'returns_rma',
              eventName: 'VIP_ORDER_VERIFIED',
              summaryTemplate: 'High-value order {{msg.payload.order_no}} routed cleanly.',
            },
          },
        ],
        edges: [
          { id: 'oms_e1', source: 'oms_n1', target: 'oms_n2' },
          { id: 'oms_e2', source: 'oms_n2', target: 'oms_n3' },
          { id: 'oms_e3', source: 'oms_n3', target: 'oms_n4', branchLabel: 'True' },
        ],
      },
    ],
    executionLogs: [],
    roles: [
      { id: 'Admin', name: 'Admin', description: 'Head of E-Commerce & OMS', rank: 100, isSystem: true },
      { id: 'Ops Director', name: 'Ops Director', description: 'Fulfillment hubs, catalog & carrier routing', rank: 85 },
      { id: 'Manager', name: 'Manager', description: 'Warehouse supervisor & RMA reviewer', rank: 70 },
      { id: 'Staff', name: 'Staff', description: 'Packer & customer support agent', rank: 30 },
    ],
    orgGroups: [],
    positions: [],
    orgMembers: [],
    roleMappings: [],
    aclPolicies: [],
    integrationConfigs: [],
    acl: {
      Admin: {
        orders: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        products: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        returns_rma: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      'Ops Director': {
        orders: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        products: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        returns_rma: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Manager: {
        orders: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['order_total'] },
        products: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        returns_rma: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Staff: {
        orders: { canCreate: false, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['order_no', 'order_total', 'channel'] },
        products: { canCreate: false, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['sku', 'price_usd'] },
        returns_rma: { canCreate: true, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['rma_code'] },
      },
    },
  };
}

// ======================== 6. PROJECT PMO & SPRINT HUB ========================

export function createProjectPmoWorkspace(
  id = 'ws_project_pmo_template',
  name = 'Project PMO & Sprint Hub (Template)'
): CoreGridWorkspace {
  return {
    id,
    name,
    description:
      'Strategic PMO portfolio & engineering sprint workspace featuring Flex command banners, Workstream Tree, confidential Watermark brief, and CAB risk matrix.',
    appTheme: PROJECT_PMO_THEME,
    collections: [
      {
        id: 'initiatives',
        name: 'Initiatives',
        displayField: 'epic_code',
        description: 'Executive programs, OKR milestones, and budget tracking.',
        fields: [
          { name: 'epic_code', label: 'Initiative Key', type: 'string', required: true, unique: true },
          { name: 'title', label: 'Program Name', type: 'string', required: true },
          {
            name: 'pillar',
            label: 'Strategic Pillar',
            type: 'enum',
            required: true,
            options: ['Core Platform', 'Security & SOC2', 'AI Automation', 'Customer Portal'],
            defaultValue: 'Core Platform',
          },
          { name: 'owner_name', label: 'Program Lead', type: 'string', required: true },
          { name: 'budget_usd', label: 'Budget (USD)', type: 'number', required: true, defaultValue: 45000 },
          {
            name: 'rag_status',
            label: 'RAG Health',
            type: 'enum',
            required: true,
            options: ['On Track', 'At Risk', 'Blocked', 'Completed'],
            defaultValue: 'On Track',
          },
        ],
      },
      {
        id: 'sprint_tasks',
        name: 'Sprint Backlog',
        displayField: 'issue_key',
        description: 'Engineering sprint tasks across squads.',
        fields: [
          { name: 'issue_key', label: 'Issue Key', type: 'string', required: true, unique: true },
          { name: 'summary', label: 'Task Summary', type: 'string', required: true },
          { name: 'initiative_id', label: 'Initiative', type: 'relation', required: true, relationCollectionId: 'initiatives' },
          { name: 'assignee', label: 'Assignee', type: 'string', required: true },
          { name: 'story_points', label: 'Story Pts', type: 'number', required: true, defaultValue: 5 },
          {
            name: 'status',
            label: 'Sprint Status',
            type: 'enum',
            required: true,
            options: ['Backlog', 'In Progress', 'Code Review', 'Done'],
            defaultValue: 'Backlog',
          },
        ],
      },
      {
        id: 'risk_register',
        name: 'Risk & CAB Register',
        displayField: 'risk_code',
        description: 'Architectural risks, change requests, and CAB escalations.',
        fields: [
          { name: 'risk_code', label: 'Risk ID', type: 'string', required: true, unique: true },
          { name: 'initiative_id', label: 'Initiative', type: 'relation', required: true, relationCollectionId: 'initiatives' },
          {
            name: 'severity',
            label: 'Severity',
            type: 'enum',
            required: true,
            options: ['Low', 'Medium', 'Critical'],
            defaultValue: 'Medium',
          },
          { name: 'mitigation', label: 'Mitigation Plan', type: 'string', required: true },
          {
            name: 'cab_required',
            label: 'CAB Gate Required',
            type: 'enum',
            required: true,
            options: ['No', 'Yes'],
            defaultValue: 'No',
          },
        ],
      },
    ],
    records: {
      initiatives: [
        {
          id: 'ini_01',
          epic_code: 'PMO-101',
          title: 'Zero-Trust Identity & SSO Mesh',
          pillar: 'Security & SOC2',
          owner_name: 'Elena Vance',
          budget_usd: 95000,
          rag_status: 'On Track',
        },
        {
          id: 'ini_02',
          epic_code: 'PMO-102',
          title: 'Multi-Region Read Replica Failover',
          pillar: 'Core Platform',
          owner_name: 'Marcus Chen',
          budget_usd: 120000,
          rag_status: 'At Risk',
        },
        {
          id: 'ini_03',
          epic_code: 'PMO-103',
          title: 'Next-Gen Mobile Self-Service Portal',
          pillar: 'Customer Portal',
          owner_name: 'Rina Wijaya',
          budget_usd: 68000,
          rag_status: 'Completed',
        },
      ],
      sprint_tasks: [
        {
          id: 'tsk_01',
          issue_key: 'ENG-412',
          summary: 'Implement OIDC token rotation worker',
          initiative_id: 'ini_01',
          assignee: 'Marcus Chen',
          story_points: 8,
          status: 'Code Review',
        },
        {
          id: 'tsk_02',
          issue_key: 'ENG-413',
          summary: 'Benchmark Postgres connection pooling under 5k RPS',
          initiative_id: 'ini_02',
          assignee: 'Budi Santoso',
          story_points: 5,
          status: 'In Progress',
        },
        {
          id: 'tsk_03',
          issue_key: 'ENG-414',
          summary: 'Configure Terraform cross-region DNS healthchecks',
          initiative_id: 'ini_02',
          assignee: 'Elena Vance',
          story_points: 3,
          status: 'Backlog',
        },
        {
          id: 'tsk_04',
          issue_key: 'ENG-415',
          summary: 'Publish SOC2 evidence bundle export API',
          initiative_id: 'ini_01',
          assignee: 'Rina Wijaya',
          story_points: 5,
          status: 'Done',
        },
      ],
      risk_register: [
        {
          id: 'rsk_01',
          risk_code: 'RSK-09',
          initiative_id: 'ini_02',
          severity: 'Critical',
          mitigation: 'Schedule blue-green failover rehearsal during Sunday 02:00 UTC maintenance window.',
          cab_required: 'Yes',
        },
      ],
    },
    pages: [
      {
        id: 'page_pmo_roadmap',
        title: 'Portfolio Roadmap',
        icon: 'LayoutDashboard',
        blocks: [
          {
            id: 'blk_pmo_hero_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Sprint 24 PMO Command Banner',
            collectionId: '',
            span24: 24,
            props: { subtitle: 'Q4 Strategic Release Governance', extraLabel: 'Sprint 24', bordered: true, hoverable: false },
            children: [
              {
                id: 'blk_pmo_flex',
                type: 'widget',
                widgetType: 'flex',
                title: 'Hero Toolbar',
                collectionId: '',
                span24: 24,
                props: { direction: 'row', justify: 'between', align: 'center', wrap: true, gap: 12 },
                children: [
                  {
                    id: 'blk_pmo_typo',
                    type: 'widget',
                    widgetType: 'typography',
                    title: 'Command Title',
                    collectionId: '',
                    span24: 14,
                    props: {
                      variant: 'h2',
                      text: 'Q4 Engineering & PMO Portfolio',
                      subText: 'Track strategic workstreams, sprint velocity, and executive change advisory gates.',
                      editable: true,
                    },
                  },
                  {
                    id: 'blk_pmo_tour',
                    type: 'widget',
                    widgetType: 'tour',
                    title: 'PMO Onboarding Tour',
                    collectionId: '',
                    span24: 5,
                    props: {
                      triggerLabel: 'PMO Walkthrough',
                      steps: [
                        { title: '1. Inspect Portfolio Tree', description: 'Expand Strategic Pillars to verify program alignment.' },
                        { title: '2. Track Sprint Velocity', description: 'Compare committed vs delivered story points across sprints.' },
                        { title: '3. Manage CAB Risk Gates', description: 'Critical risks automatically escalate to Change Advisory Board.' },
                      ],
                    },
                  },
                  {
                    id: 'blk_pmo_btn',
                    type: 'widget',
                    widgetType: 'button',
                    title: 'Sync Portfolio',
                    collectionId: '',
                    span24: 5,
                    props: {
                      text: 'Run Release Readiness',
                      variant: 'primary',
                      iconName: 'Rocket',
                      actionType: 'show_notification',
                      actionPayload: 'Release Readiness check: 2 of 3 initiatives green, 1 CAB gate scheduled.',
                    },
                  },
                ],
              },
            ],
          },
          {
            id: 'blk_pmo_kpi_ini',
            type: 'kpi',
            title: 'Active Initiatives',
            collectionId: 'initiatives',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', format: 'number' },
          },
          {
            id: 'blk_pmo_kpi_capex',
            type: 'kpi',
            title: 'Q4 CapEx Pool',
            collectionId: 'initiatives',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'sum', field: 'budget_usd', format: 'currency', unit: 'USD' },
          },
          {
            id: 'blk_pmo_kpi_tasks',
            type: 'kpi',
            title: 'Sprint Stories',
            collectionId: 'sprint_tasks',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', format: 'number' },
          },
          {
            id: 'blk_pmo_kpi_risks',
            type: 'kpi',
            title: 'Critical CAB Risks',
            collectionId: 'risk_register',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', filterField: 'severity', filterValue: 'Critical', format: 'number' },
          },
          {
            id: 'blk_pmo_tree_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Strategic Program Hierarchy',
            collectionId: '',
            span24: 10,
            colSpan: 1,
            props: { subtitle: '2026 Enterprise Pillars & Workstreams', extraLabel: 'WBS Tree', bordered: true, hoverable: true },
            children: [
              {
                id: 'blk_pmo_tree',
                type: 'widget',
                widgetType: 'tree',
                title: 'Portfolio Workstreams',
                collectionId: '',
                span24: 24,
                props: {
                  bindOrgGroups: false,
                  checkable: true,
                  nodes: [
                    {
                      id: 'p_root',
                      label: '2026 Enterprise Portfolio',
                      children: [
                        {
                          id: 'p_sec',
                          label: 'Security & SOC2',
                          children: [
                            { id: 'w_sso', label: 'PMO-101 · Zero-Trust SSO Mesh' },
                            { id: 'w_audit', label: 'SOC2 Evidence Automation' },
                          ],
                        },
                        {
                          id: 'p_core',
                          label: 'Core Platform',
                          children: [
                            { id: 'w_rep', label: 'PMO-102 · Multi-Region Failover' },
                            { id: 'w_pool', label: 'PgBouncer 5k RPS Tuning' },
                          ],
                        },
                      ],
                    },
                  ],
                },
              },
            ],
          },
          {
            id: 'blk_pmo_vel_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Sprint Velocity & Delivery Burn',
            collectionId: '',
            span24: 14,
            colSpan: 3,
            props: { subtitle: 'Delivered story points across Sprints 19–24', extraLabel: '61 pts Peak', bordered: true, hoverable: true },
            children: [
              {
                id: 'blk_pmo_velocity_chart',
                type: 'widget',
                widgetType: 'chart',
                title: 'Sprint Velocity (Story Points)',
                collectionId: '',
                span24: 24,
                props: {
                  chartType: 'line',
                  unit: ' pts',
                  series: [
                    { label: 'Sprint 19', value: 38, color: '#7c3aed' },
                    { label: 'Sprint 20', value: 44, color: '#7c3aed' },
                    { label: 'Sprint 21', value: 41, color: '#7c3aed' },
                    { label: 'Sprint 22', value: 52, color: '#2563eb' },
                    { label: 'Sprint 23', value: 56, color: '#7c3aed' },
                    { label: 'Sprint 24', value: 61, color: '#0f766e' },
                  ],
                },
              },
            ],
          },
          {
            id: 'blk_pmo_watermark',
            type: 'widget',
            widgetType: 'watermark',
            title: 'Executive Board Commitment',
            collectionId: '',
            span24: 24,
            props: {
              text: 'BOARD CONFIDENTIAL',
              opacity: 0.08,
              rotate: -18,
              bodyText: 'Protected Q4 CAPEX & SOC2 release milestones.',
            },
            children: [
              {
                id: 'blk_pmo_exec_desc',
                type: 'widget',
                widgetType: 'descriptions',
                title: 'Release Guardrails',
                collectionId: '',
                span24: 24,
                props: {
                  bordered: true,
                  columns: 3,
                  items: [
                    { label: 'Total Q4 CapEx Pool', value: '$283,000 USD' },
                    { label: 'Code Freeze Target', value: 'Dec 20, 2026 · 18:00 UTC' },
                    { label: 'CAB Sign-Off Quorum', value: 'CTO + Security Lead + PMO' },
                  ],
                },
              },
            ],
          },
        ],
      },
      {
        id: 'page_pmo_sprint',
        title: 'Sprint Backlog',
        icon: 'Kanban',
        blocks: [
          {
            id: 'blk_pmo_menu',
            type: 'widget',
            widgetType: 'menu',
            title: 'Sprint Scope Switcher',
            collectionId: '',
            span24: 24,
            props: {
              mode: 'horizontal',
              syncWithPages: false,
              items: [
                { key: 'board', label: 'Active Sprint 24', iconName: 'Kanban' },
                { key: 'review', label: 'Code Review Queue', iconName: 'GitPullRequest' },
                { key: 'release', label: 'Release Readiness', iconName: 'CheckSquare' },
              ],
            },
          },
          {
            id: 'blk_pmo_kanban',
            type: 'kanban',
            title: 'Engineering Sprint Board',
            collectionId: 'sprint_tasks',
            span24: 24,
            colSpan: 4,
            kanbanGroupField: 'status',
            visibleFields: ['issue_key', 'summary', 'assignee', 'story_points'],
          },
          {
            id: 'blk_pmo_sprint_collapse',
            type: 'widget',
            widgetType: 'collapse',
            title: 'Definition of Done & Standup Notes',
            collectionId: '',
            span24: 24,
            props: {
              accordion: false,
              panels: [
                { key: 'panel_1', title: 'Definition of Done (DoD) Release Gates', summary: 'Verify all quality checks before moving tickets to Done.' },
                { key: 'panel_2', title: 'Standup Blockers & @Mentions', summary: 'Tag squad leads directly on release blockers.' },
              ],
            },
            slots: {
              panel_1: [
                {
                  id: 'blk_pmo_dod_check',
                  type: 'widget',
                  widgetType: 'checkbox',
                  title: 'DoD Checklist',
                  collectionId: '',
                  span24: 24,
                  props: {
                    label: 'Release Verification',
                    showSelectAll: true,
                    direction: 'vertical',
                    options: ['Unit & Integration Tests Passing', 'Peer Code Review Approved', 'Zero Critical CVEs', 'Rollback Script Tested'],
                    defaultChecked: ['Unit & Integration Tests Passing', 'Peer Code Review Approved'],
                  },
                },
              ],
              panel_2: [
                {
                  id: 'blk_pmo_mentions',
                  type: 'widget',
                  widgetType: 'mentions',
                  title: 'Tag Squad Owner',
                  collectionId: '',
                  span24: 24,
                  props: {
                    label: 'Blocker Escalation Note',
                    placeholder: 'Type @ to notify engineering or PMO leads...',
                    bindOrgMembers: true,
                    suggestions: ['elena.vance', 'marcus.chen', 'rina.wijaya', 'cab.security'],
                  },
                },
              ],
            },
          },
        ],
      },
      {
        id: 'page_pmo_risk',
        title: 'Initiatives & CAB',
        icon: 'FileText',
        blocks: [
          {
            id: 'blk_pmo_risk_splitter',
            type: 'widget',
            widgetType: 'splitter',
            title: 'Initiatives Ledger & CAB Risk Control',
            collectionId: '',
            span24: 24,
            props: { orientation: 'horizontal', initialSplitPct: 55, minHeight: 380 },
            slots: {
              pane1: [
                {
                  id: 'blk_pmo_ini_table',
                  type: 'table',
                  title: 'Strategic Initiatives',
                  collectionId: 'initiatives',
                  span24: 24,
                  visibleFields: ['epic_code', 'title', 'pillar', 'owner_name', 'budget_usd', 'rag_status'],
                  showCreateButton: true,
                },
              ],
              pane2: [
                {
                  id: 'blk_pmo_risk_form',
                  type: 'form',
                  title: 'Log Risk / Change Request',
                  collectionId: 'risk_register',
                  span24: 24,
                  visibleFields: ['risk_code', 'initiative_id', 'severity', 'mitigation'],
                },
                {
                  id: 'blk_pmo_cab_transfer',
                  type: 'widget',
                  widgetType: 'transfer',
                  title: 'CAB Approver Assignment',
                  collectionId: '',
                  span24: 24,
                  props: {
                    sourceTitle: 'Eligible Reviewers',
                    targetTitle: 'Required CAB Quorum',
                    items: [
                      { key: 'cto', label: 'CTO / VP Engineering' },
                      { key: 'sec', label: 'CISO / Security Lead' },
                      { key: 'pmo', label: 'PMO Director' },
                      { key: 'dba', label: 'Principal DBA' },
                      { key: 'fin', label: 'FinOps Controller' },
                    ],
                    initialTargetKeys: ['cto', 'sec', 'pmo'],
                  },
                },
              ],
            },
          },
        ],
      },
    ],
    decisionTables: [
      {
        id: 'dt_pmo_cab',
        name: 'Change_Request_Impact_Matrix',
        collectionId: 'risk_register',
        hookEvent: 'beforeSave',
        hitPolicy: 'first_match',
        description: 'Requires CAB approval automatically when risk severity is Critical.',
        aggregates: [],
        rules: [
          {
            id: 'r_pmo_crit',
            name: 'Critical Severity -> CAB Required',
            enabled: true,
            conditions: [
              { id: 'c_pm1', field: 'severity', operator: '==', compareToType: 'static', value: 'Critical' },
            ],
            outputs: [{ field: 'cab_required', value: 'Yes' }],
            actions: [
              { id: 'a_pm1', type: 'set_field', field: 'cab_required', value: 'Yes' },
              { id: 'a_pm2', type: 'trigger_flow', flowId: 'flow_pmo_cab' },
            ],
          },
        ],
      },
    ],
    flows: [
      {
        id: 'flow_pmo_cab',
        name: 'Critical_Risk_CAB_Escalation',
        collectionId: 'risk_register',
        triggerEvent: 'onCreate',
        enabled: true,
        nodes: [
          {
            id: 'pmo_n1',
            stepNumber: 1,
            type: 'trigger',
            label: '1. Trigger: Risk Logged',
            position: { x: 60, y: 120 },
            config: { collectionId: 'risk_register', event: 'onCreate' },
          },
          {
            id: 'pmo_n2',
            stepNumber: 2,
            type: 'rule_eval',
            label: '2. Rule Eval: Change_Request_Impact_Matrix',
            position: { x: 350, y: 120 },
            config: { decisionTableId: 'dt_pmo_cab' },
          },
          {
            id: 'pmo_n3',
            stepNumber: 3,
            type: 'condition',
            label: '3. Condition: CAB Required?',
            position: { x: 650, y: 120 },
            config: {
              mode: 'expression',
              expression: "msg.payload.cab_required == 'Yes'",
              field: 'cab_required',
              operator: '==',
              value: 'Yes',
            },
          },
          {
            id: 'pmo_n4',
            stepNumber: 4,
            type: 'audit_log',
            label: '4. Queue CAB Review',
            position: { x: 940, y: 120 },
            config: {
              targetCollectionId: 'sprint_tasks',
              eventName: 'CAB_ESCALATION_CREATED',
              summaryTemplate: 'CAB review scheduled for critical risk {{msg.payload.risk_code}}.',
            },
          },
        ],
        edges: [
          { id: 'pmo_e1', source: 'pmo_n1', target: 'pmo_n2' },
          { id: 'pmo_e2', source: 'pmo_n2', target: 'pmo_n3' },
          { id: 'pmo_e3', source: 'pmo_n3', target: 'pmo_n4', branchLabel: 'True' },
        ],
      },
    ],
    executionLogs: [],
    roles: [
      { id: 'Admin', name: 'Admin', description: 'VP Engineering & PMO Governance', rank: 100, isSystem: true },
      { id: 'PMO Lead', name: 'PMO Lead', description: 'Portfolio budgeting, CAB gatekeeper & milestones', rank: 85 },
      { id: 'Manager', name: 'Manager', description: 'Engineering Manager & Sprint Lead', rank: 70 },
      { id: 'Staff', name: 'Staff', description: 'Engineer & Sprint Contributor', rank: 30 },
    ],
    orgGroups: [],
    positions: [],
    orgMembers: [],
    roleMappings: [],
    aclPolicies: [],
    integrationConfigs: [],
    acl: {
      Admin: {
        initiatives: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        sprint_tasks: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        risk_register: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      'PMO Lead': {
        initiatives: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        sprint_tasks: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        risk_register: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Manager: {
        initiatives: { canCreate: false, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['budget_usd'] },
        sprint_tasks: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        risk_register: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Staff: {
        initiatives: { canCreate: false, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: ['budget_usd'], readOnlyFields: ['epic_code', 'budget_usd'] },
        sprint_tasks: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['issue_key'] },
        risk_register: { canCreate: true, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['risk_code', 'cab_required'] },
      },
    },
  };
}

// ======================== 7. HOSPITALITY & HOTEL PROPERTY OPS ========================

export function createHotelOpsWorkspace(
  id = 'ws_hotel_ops_template',
  name = 'Hospitality & Hotel Property Ops (Template)'
): CoreGridWorkspace {
  return {
    id,
    name,
    description:
      'Full Application Layout Shell (Header/Sider/Content/Footer) with Image Lightbox, Pie Occupancy, Keycard OTP Modal, FloatButton & AutoComplete guest lookup.',
    appTheme: HOTEL_OPS_THEME,
    collections: [
      {
        id: 'rooms',
        name: 'Hotel Rooms',
        displayField: 'room_no',
        description: 'Property suites, room tiers, nightly rates, and housekeeping readiness.',
        fields: [
          { name: 'room_no', label: 'Room #', type: 'string', required: true, unique: true },
          {
            name: 'room_type',
            label: 'Suite Tier',
            type: 'enum',
            required: true,
            options: ['Deluxe King', 'Executive Twin', 'Club Suite', 'Presidential Penthouse'],
            defaultValue: 'Deluxe King',
          },
          { name: 'nightly_rate', label: 'Rate (USD)', type: 'number', required: true, defaultValue: 190 },
          {
            name: 'housekeeping_status',
            label: 'Housekeeping Status',
            type: 'enum',
            required: true,
            options: ['Clean Ready', 'Occupied', 'Dirty', 'Out of Service'],
            defaultValue: 'Clean Ready',
          },
        ],
      },
      {
        id: 'reservations',
        name: 'Reservations',
        displayField: 'booking_code',
        description: 'Guest bookings, VIP loyalty tiers, check-in dates, and room assignments.',
        fields: [
          { name: 'booking_code', label: 'Booking Ref', type: 'string', required: true, unique: true },
          { name: 'guest_name', label: 'Guest Name', type: 'string', required: true },
          { name: 'room_id', label: 'Assigned Room', type: 'relation', required: true, relationCollectionId: 'rooms' },
          {
            name: 'vip_tier',
            label: 'Loyalty Tier',
            type: 'enum',
            required: true,
            options: ['Standard', 'Gold', 'Platinum Ambassador'],
            defaultValue: 'Standard',
          },
          { name: 'nights', label: 'Nights', type: 'number', required: true, defaultValue: 2 },
          {
            name: 'status',
            label: 'Reservation Status',
            type: 'enum',
            required: true,
            options: ['Confirmed', 'Checked In', 'Checked Out', 'Cancelled'],
            defaultValue: 'Confirmed',
          },
        ],
      },
      {
        id: 'concierge_requests',
        name: 'Concierge & Requests',
        displayField: 'ticket_code',
        description: 'VIP airport pickups, late checkouts, and room service escalations.',
        fields: [
          { name: 'ticket_code', label: 'Request #', type: 'string', required: true, unique: true },
          { name: 'reservation_id', label: 'Reservation', type: 'relation', required: true, relationCollectionId: 'reservations' },
          { name: 'request_note', label: 'Guest Request', type: 'string', required: true },
          {
            name: 'status',
            label: 'Status',
            type: 'enum',
            required: true,
            options: ['Open', 'Dispatched', 'Completed'],
            defaultValue: 'Open',
          },
        ],
      },
    ],
    records: {
      rooms: [
        { id: 'rm_01', room_no: 'RM-1201', room_type: 'Presidential Penthouse', nightly_rate: 850, housekeeping_status: 'Occupied' },
        { id: 'rm_02', room_no: 'RM-904', room_type: 'Club Suite', nightly_rate: 340, housekeeping_status: 'Clean Ready' },
        { id: 'rm_03', room_no: 'RM-512', room_type: 'Deluxe King', nightly_rate: 190, housekeeping_status: 'Dirty' },
        { id: 'rm_04', room_no: 'RM-518', room_type: 'Executive Twin', nightly_rate: 210, housekeeping_status: 'Out of Service' },
      ],
      reservations: [
        { id: 'res_01', booking_code: 'BK-99401', guest_name: 'Alexander Sterling', room_id: 'rm_01', vip_tier: 'Platinum Ambassador', nights: 4, status: 'Checked In' },
        { id: 'res_02', booking_code: 'BK-99402', guest_name: 'Dr. Kartika Putri', room_id: 'rm_02', vip_tier: 'Gold', nights: 2, status: 'Confirmed' },
      ],
      concierge_requests: [
        { id: 'con_01', ticket_code: 'CON-301', reservation_id: 'res_01', request_note: 'Chauffeur airport transfer at 16:30 & sparkling welcome tray', status: 'Dispatched' },
      ],
    },
    pages: [
      {
        id: 'page_hotel_shell',
        title: 'Front Desk Shell',
        icon: 'LayoutDashboard',
        blocks: [
          {
            id: 'blk_htl_layout',
            type: 'widget',
            widgetType: 'layout',
            title: 'Grand Meridian Property Shell',
            collectionId: '',
            span24: 24,
            props: { showHeader: true, showSider: true, showFooter: true, siderWidth: 215 },
            slots: {
              header: [
                {
                  id: 'blk_htl_hdr_space',
                  type: 'widget',
                  widgetType: 'space',
                  title: 'Shell Header Row',
                  collectionId: '',
                  span24: 24,
                  props: { direction: 'horizontal', size: 'md', wrap: true, splitDivider: true },
                  children: [
                    {
                      id: 'blk_htl_hdr_icon',
                      type: 'widget',
                      widgetType: 'icon',
                      title: 'Property Crest',
                      collectionId: '',
                      span24: 4,
                      props: { iconName: 'Crown', size: 22, color: '#f59e0b', label: 'Grand Meridian Hotel', spin: false, withFrame: false },
                    },
                    {
                      id: 'blk_htl_hdr_badge',
                      type: 'widget',
                      widgetType: 'badge',
                      title: 'Arrivals Badge',
                      collectionId: '',
                      span24: 8,
                      props: { label: 'VIP Arrivals Today', count: 14, overflowCount: 99, dot: false, status: 'processing', statusText: 'Front Desk Live' },
                    },
                    {
                      id: 'blk_htl_hdr_drop',
                      type: 'widget',
                      widgetType: 'dropdown',
                      title: 'Shift Actions',
                      collectionId: '',
                      span24: 6,
                      props: {
                        buttonLabel: 'Night Audit Menu',
                        trigger: 'click',
                        items: [
                          { key: 'audit', label: 'Run Night Audit Close' },
                          { key: 'keycard', label: 'Batch Encode RFID Keycards' },
                          { key: 'lock', label: 'Lock Vacant East Wing', danger: true },
                        ],
                      },
                    },
                  ],
                },
              ],
              sider: [
                {
                  id: 'blk_htl_anchor',
                  type: 'widget',
                  widgetType: 'anchor',
                  title: 'Property Sections',
                  collectionId: '',
                  span24: 24,
                  props: {
                    direction: 'vertical',
                    items: [
                      { key: 'sec_kpi', title: 'Occupancy & ADR', href: '#top' },
                      { key: 'sec_suite', title: 'Suite Inspection', href: '#middle' },
                      { key: 'sec_audit', title: 'Keycard Override', href: '#bottom' },
                    ],
                  },
                },
                {
                  id: 'blk_htl_sider_occ',
                  type: 'widget',
                  widgetType: 'statistic',
                  title: 'Live Occupancy',
                  collectionId: '',
                  span24: 24,
                  props: { value: 84, suffix: '%', trend: '+6.2%', trendDirection: 'up', precision: 0 },
                },
                {
                  id: 'blk_htl_float',
                  type: 'widget',
                  widgetType: 'float_button',
                  title: 'Concierge Trigger',
                  collectionId: '',
                  span24: 24,
                  props: {
                    tooltip: 'Bellboy & Valet',
                    badgeCount: 3,
                    iconName: 'Bell',
                    shape: 'circle',
                    variant: 'primary',
                    position: 'bottom-right',
                    actionType: 'show_notification',
                    actionPayload: 'Concierge bell desk notified for Suite RM-1201.',
                  },
                },
              ],
              content: [
                {
                  id: 'blk_htl_kpi_rooms',
                  type: 'kpi',
                  title: 'Tracked Suite Units',
                  collectionId: 'rooms',
                  span24: 8,
                  colSpan: 1,
                  kpiConfig: { aggregation: 'count', format: 'number' },
                },
                {
                  id: 'blk_htl_kpi_res',
                  type: 'kpi',
                  title: 'Active VIP Folios',
                  collectionId: 'reservations',
                  span24: 8,
                  colSpan: 1,
                  kpiConfig: { aggregation: 'count', format: 'number' },
                },
                {
                  id: 'blk_htl_stat_adr',
                  type: 'widget',
                  widgetType: 'statistic',
                  title: 'Average Daily Rate',
                  collectionId: '',
                  span24: 8,
                  colSpan: 1,
                  props: { value: 340, prefix: '$', suffix: '/nt', trend: '+8.4%', trendDirection: 'up', precision: 0 },
                },
                {
                  id: 'blk_htl_suite_card',
                  type: 'widget',
                  widgetType: 'card',
                  title: 'VIP Suite Inspection Preview',
                  collectionId: '',
                  span24: 12,
                  colSpan: 2,
                  props: { subtitle: 'Floor 12 Penthouse · Alexander Sterling', extraLabel: 'RM-1201', bordered: true, hoverable: true },
                  children: [
                    {
                      id: 'blk_htl_img',
                      type: 'widget',
                      widgetType: 'image',
                      title: 'Suite Preview',
                      collectionId: '',
                      span24: 24,
                      props: {
                        preset: 'hotel_suite',
                        caption: 'Presidential Penthouse · Floor 12 Sky Lounge',
                        src: '',
                        aspectRatio: '16:9',
                        previewable: true,
                      },
                    },
                  ],
                },
                {
                  id: 'blk_htl_mix_card',
                  type: 'widget',
                  widgetType: 'card',
                  title: 'Room Inventory Breakdown',
                  collectionId: '',
                  span24: 12,
                  colSpan: 2,
                  props: { subtitle: '120 Total Property Keys', extraLabel: 'Live Status', bordered: true, hoverable: true },
                  children: [
                    {
                      id: 'blk_htl_pie',
                      type: 'widget',
                      widgetType: 'chart',
                      title: 'Housekeeping & Occupancy Split',
                      collectionId: '',
                      span24: 24,
                      props: {
                        chartType: 'pie',
                        unit: ' rooms',
                        series: [
                          { label: 'Occupied', value: 64, color: '#b45309' },
                          { label: 'Clean Ready', value: 32, color: '#0f766e' },
                          { label: 'Housekeeping', value: 18, color: '#d97706' },
                          { label: 'Maintenance', value: 6, color: '#dc2626' },
                        ],
                      },
                    },
                  ],
                },
                {
                  id: 'blk_htl_result',
                  type: 'widget',
                  widgetType: 'result',
                  title: 'Night Audit Verification',
                  collectionId: '',
                  span24: 14,
                  props: {
                    status: 'success',
                    heading: 'Night Audit Reconciled ($42,810 ADR)',
                    subTitle: 'All 120 rooms, minibar folios, and city ledger invoices balanced cleanly.',
                    primaryAction: 'Print Daily Folio Summary',
                  },
                },
                {
                  id: 'blk_htl_modal_card',
                  type: 'widget',
                  widgetType: 'card',
                  title: 'Keycard & Checkout Override',
                  collectionId: '',
                  span24: 10,
                  props: {
                    subtitle: 'Supervisor RFID encoding & late checkout',
                    extraLabel: 'Front Desk',
                    bordered: true,
                    hoverable: true,
                  },
                  children: [
                    {
                      id: 'blk_htl_tags',
                      type: 'widget',
                      widgetType: 'tag',
                      title: 'Guest Privileges',
                      collectionId: '',
                      span24: 24,
                      props: {
                        closable: false,
                        editable: false,
                        tags: [
                          { text: 'Ambassador VIP', tone: 'amber' },
                          { text: '15:00 Late Out', tone: 'emerald' },
                          { text: 'Chauffeur Ready', tone: 'blue' },
                        ],
                      },
                    },
                    {
                      id: 'blk_htl_modal_desc',
                      type: 'widget',
                      widgetType: 'typography',
                      title: 'Override Note',
                      collectionId: '',
                      span24: 24,
                      props: {
                        variant: 'caption',
                        tone: 'muted',
                        text: 'Requires 6-digit Front Desk Supervisor PIN to extend checkout past 12:00 or re-encode guest RFID keycards.',
                      },
                    },
                    {
                      id: 'blk_htl_modal',
                      type: 'widget',
                      widgetType: 'modal',
                      title: 'VIP Keycard & Late Checkout Override',
                      collectionId: '',
                      span24: 24,
                      props: {
                        triggerLabel: 'Issue RFID Keycard / Override',
                        modalTitle: 'Encode Guest Keycard & Checkout Window',
                        bodyText: 'Enter 6-digit front-desk supervisor PIN and set approved checkout time.',
                        okText: 'Encode Keycard',
                        cancelText: 'Cancel',
                      },
                      children: [
                        {
                          id: 'blk_htl_otp',
                          type: 'widget',
                          widgetType: 'input',
                          title: 'Supervisor PIN',
                          collectionId: '',
                          span24: 24,
                          props: { label: 'Front Desk Authorization PIN', inputMode: 'otp', otpLength: 6 },
                        },
                        {
                          id: 'blk_htl_time',
                          type: 'widget',
                          widgetType: 'time_picker',
                          title: 'Late Checkout Time',
                          collectionId: '',
                          span24: 24,
                          props: { label: 'Approved Checkout Time', isRange: false, use12Hours: false, defaultTime: '15:00' },
                        },
                      ],
                    },
                  ],
                },
              ],
              footer: [
                {
                  id: 'blk_htl_pag',
                  type: 'widget',
                  widgetType: 'pagination',
                  title: 'Room Directory Pager',
                  collectionId: '',
                  span24: 16,
                  props: { total: 120, pageSize: 10, showSizeChanger: true, showQuickJumper: true },
                },
                {
                  id: 'blk_htl_msg',
                  type: 'widget',
                  widgetType: 'message',
                  title: 'Housekeeping Ping',
                  collectionId: '',
                  span24: 8,
                  props: { buttonLabel: 'Ping Housekeeping Team', severity: 'success', content: 'Housekeeping turnover alert sent to Floor 5 & 9.' },
                },
              ],
            },
          },
        ],
      },
      {
        id: 'page_hotel_res',
        title: 'Reservations & Lookup',
        icon: 'FileText',
        blocks: [
          {
            id: 'blk_htl_div',
            type: 'widget',
            widgetType: 'divider',
            title: 'Guest Search & Stay Controls',
            collectionId: '',
            span24: 24,
            props: { orientation: 'horizontal', text: 'Quick Reservation Controls', textAlign: 'left', dashed: false },
          },
          {
            id: 'blk_htl_auto',
            type: 'widget',
            widgetType: 'autocomplete',
            title: 'VIP Guest / Corporate Lookup',
            collectionId: '',
            span24: 8,
            props: {
              label: 'Corporate / Ambassador Account',
              placeholder: 'Search VIP guest...',
              options: ['Alexander Sterling (Platinum)', 'Dr. Kartika Putri (Gold)', 'PT Garuda Aviation Corp', 'Singapore Diplomatic Desk'],
            },
          },
          {
            id: 'blk_htl_daterange',
            type: 'widget',
            widgetType: 'date_picker',
            title: 'Stay Date Range',
            collectionId: '',
            span24: 8,
            props: { label: 'Check-In / Check-Out Range', pickerMode: 'range', placeholder: 'Select stay window...' },
          },
          {
            id: 'blk_htl_num',
            type: 'widget',
            widgetType: 'input_number',
            title: 'Approved Nightly Rate',
            collectionId: '',
            span24: 8,
            props: { label: 'Rate Override ($)', min: 80, max: 2500, step: 10, defaultValue: 340, prefix: '$', suffix: '/night' },
          },
          {
            id: 'blk_htl_res_table',
            type: 'table',
            title: 'Active Guest Reservations',
            collectionId: 'reservations',
            span24: 24,
            visibleFields: ['booking_code', 'guest_name', 'room_id', 'vip_tier', 'nights', 'status'],
            showCreateButton: true,
          },
        ],
      },
      {
        id: 'page_hotel_hk',
        title: 'Housekeeping Board',
        icon: 'Kanban',
        blocks: [
          {
            id: 'blk_htl_kanban',
            type: 'kanban',
            title: 'Room Readiness Kanban',
            collectionId: 'rooms',
            span24: 24,
            kanbanGroupField: 'housekeeping_status',
            visibleFields: ['room_no', 'room_type', 'nightly_rate'],
          },
          {
            id: 'blk_htl_empty',
            type: 'widget',
            widgetType: 'empty',
            title: 'Overdue Maintenance Watch',
            collectionId: '',
            span24: 24,
            props: { description: 'Zero overdue engineering work orders across active guest wings.', ctaLabel: 'Log Preventive Inspection', showCta: true },
          },
        ],
      },
    ],
    decisionTables: [
      {
        id: 'dt_hotel_vip',
        name: 'VIP_Suite_Upgrade_Matrix',
        collectionId: 'reservations',
        hookEvent: 'beforeSave',
        hitPolicy: 'first_match',
        description: 'Flags Platinum Ambassador reservations for VIP concierge dispatch.',
        aggregates: [],
        rules: [
          {
            id: 'r_htl_plat',
            name: 'Platinum Ambassador -> Concierge Alert',
            enabled: true,
            conditions: [
              { id: 'c_ht1', field: 'vip_tier', operator: '==', compareToType: 'static', value: 'Platinum Ambassador' },
            ],
            outputs: [],
            actions: [
              { id: 'a_ht1', type: 'trigger_flow', flowId: 'flow_hotel_vip' },
            ],
          },
        ],
      },
    ],
    flows: [
      {
        id: 'flow_hotel_vip',
        name: 'VIP_Arrival_Concierge_Alert',
        collectionId: 'reservations',
        triggerEvent: 'onCreate',
        enabled: true,
        nodes: [
          { id: 'htl_n1', stepNumber: 1, type: 'trigger', label: '1. Trigger: Reservation Saved', position: { x: 60, y: 120 }, config: { collectionId: 'reservations', event: 'onCreate' } },
          { id: 'htl_n2', stepNumber: 2, type: 'condition', label: '2. Condition: Platinum VIP?', position: { x: 350, y: 120 }, config: { mode: 'expression', expression: "msg.payload.vip_tier == 'Platinum Ambassador'", field: 'vip_tier', operator: '==', value: 'Platinum Ambassador' } },
          { id: 'htl_n3', stepNumber: 3, type: 'audit_log', label: '3. Create Concierge Ticket', position: { x: 650, y: 120 }, config: { targetCollectionId: 'concierge_requests', eventName: 'VIP_WELCOME_QUEUED', summaryTemplate: 'Prepare VIP suite amenities for {{msg.payload.guest_name}}.' } },
        ],
        edges: [
          { id: 'htl_e1', source: 'htl_n1', target: 'htl_n2' },
          { id: 'htl_e2', source: 'htl_n2', target: 'htl_n3', branchLabel: 'True' },
        ],
      },
    ],
    executionLogs: [],
    roles: [
      { id: 'Admin', name: 'Admin', description: 'Hotel General Manager & Night Audit Authority', rank: 100, isSystem: true },
      { id: 'General Manager', name: 'General Manager', description: 'Full rate override, VIP upgrades & room blocks', rank: 85 },
      { id: 'Manager', name: 'Manager', description: 'Front Office & Housekeeping Supervisor', rank: 70 },
      { id: 'Staff', name: 'Staff', description: 'Front Desk Receptionist & Room Attendant', rank: 30 },
    ],
    orgGroups: [],
    positions: [],
    orgMembers: [],
    roleMappings: [],
    aclPolicies: [],
    integrationConfigs: [],
    acl: {
      Admin: {
        rooms: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        reservations: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        concierge_requests: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      'General Manager': {
        rooms: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        reservations: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        concierge_requests: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Manager: {
        rooms: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        reservations: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        concierge_requests: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Staff: {
        rooms: { canCreate: false, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['room_no', 'nightly_rate'] },
        reservations: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['booking_code'] },
        concierge_requests: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['ticket_code'] },
      },
    },
  };
}

// ======================== 8. UNIVERSITY LMS & ACADEMIC PORTAL ========================

export function createEduLmsWorkspace(
  id = 'ws_edu_lms_template',
  name = 'University LMS & Academic Portal (Template)'
): CoreGridWorkspace {
  return {
    id,
    name,
    description:
      'Academic Dean & Registrar workbench featuring Cascader program selectors, TreeSelect faculty pickers, Tooltip/Popover policy helpers, Spin-wrapped Skeleton & Searchable Catalog.',
    appTheme: EDU_LMS_THEME,
    collections: [
      {
        id: 'courses',
        name: 'Course Catalog',
        displayField: 'course_code',
        description: 'Accredited university courses, credit hours, and assigned lecturers.',
        fields: [
          { name: 'course_code', label: 'Course Code', type: 'string', required: true, unique: true },
          { name: 'course_title', label: 'Course Title', type: 'string', required: true },
          {
            name: 'faculty',
            label: 'Faculty',
            type: 'enum',
            required: true,
            options: ['Computer Science', 'Business & Finance', 'Biomedical Engineering', 'Design Arts'],
            defaultValue: 'Computer Science',
          },
          { name: 'credits', label: 'Credits (SKS)', type: 'number', required: true, defaultValue: 3 },
          { name: 'lecturer', label: 'Lecturer', type: 'string', required: true },
          {
            name: 'status',
            label: 'Term Status',
            type: 'enum',
            required: true,
            options: ['Open', 'Full', 'Archived'],
            defaultValue: 'Open',
          },
        ],
      },
      {
        id: 'students',
        name: 'Students',
        displayField: 'nim',
        description: 'Enrolled undergraduate & graduate students with GPA standing.',
        fields: [
          { name: 'nim', label: 'Student ID (NIM)', type: 'string', required: true, unique: true },
          { name: 'full_name', label: 'Student Name', type: 'string', required: true },
          { name: 'faculty', label: 'Faculty', type: 'string', required: true },
          { name: 'gpa', label: 'Cumulative GPA', type: 'number', required: true, defaultValue: 3.5 },
          {
            name: 'standing',
            label: 'Academic Standing',
            type: 'enum',
            required: true,
            options: ["Dean's List", 'Good Standing', 'Academic Probation'],
            defaultValue: 'Good Standing',
          },
        ],
      },
      {
        id: 'enrollments',
        name: 'Enrollments & Grades',
        displayField: 'enroll_ref',
        description: 'Semester course registrations and final grade postings.',
        fields: [
          { name: 'enroll_ref', label: 'Enrollment ID', type: 'string', required: true, unique: true },
          { name: 'course_id', label: 'Course', type: 'relation', required: true, relationCollectionId: 'courses' },
          { name: 'student_id', label: 'Student', type: 'relation', required: true, relationCollectionId: 'students' },
          {
            name: 'grade_letter',
            label: 'Grade',
            type: 'enum',
            required: true,
            options: ['In Progress', 'A', 'A-', 'B+', 'B', 'C'],
            defaultValue: 'In Progress',
          },
        ],
      },
    ],
    records: {
      courses: [
        { id: 'crs_01', course_code: 'CS-401', course_title: 'Distributed Systems Architecture', faculty: 'Computer Science', credits: 4, lecturer: 'Prof. Hendro Kusuma', status: 'Open' },
        { id: 'crs_02', course_code: 'FIN-310', course_title: 'Corporate Valuation & Risk', faculty: 'Business & Finance', credits: 3, lecturer: 'Dr. Anita Wijaya', status: 'Full' },
        { id: 'crs_03', course_code: 'BIO-205', course_title: 'Medical Signal Processing', faculty: 'Biomedical Engineering', credits: 3, lecturer: 'Dr. Riko Pratama', status: 'Open' },
      ],
      students: [
        { id: 'std_01', nim: 'NIM-2401901', full_name: 'Alya Nabila', faculty: 'Computer Science', gpa: 3.92, standing: "Dean's List" },
        { id: 'std_02', nim: 'NIM-2401902', full_name: 'Fajar Ramadhan', faculty: 'Business & Finance', gpa: 3.25, standing: 'Good Standing' },
        { id: 'std_03', nim: 'NIM-2401903', full_name: 'Kevin Wijaya', faculty: 'Computer Science', gpa: 2.05, standing: 'Academic Probation' },
      ],
      enrollments: [
        { id: 'enr_01', enroll_ref: 'ENR-2026-101', course_id: 'crs_01', student_id: 'std_01', grade_letter: 'A' },
        { id: 'enr_02', enroll_ref: 'ENR-2026-102', course_id: 'crs_02', student_id: 'std_02', grade_letter: 'In Progress' },
      ],
    },
    pages: [
      {
        id: 'page_edu_dean',
        title: 'Academic Dean Hub',
        icon: 'LayoutDashboard',
        blocks: [
          {
            id: 'blk_edu_scope_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Academic Term & Department Scope',
            collectionId: '',
            span24: 24,
            props: { subtitle: 'Select curriculum track and faculty unit to filter dean analytics', extraLabel: 'Fall 2026', bordered: true, hoverable: false },
            children: [
              {
                id: 'blk_edu_cascader',
                type: 'widget',
                widgetType: 'cascader',
                title: 'Program Curriculum Cascader',
                collectionId: '',
                span24: 12,
                props: {
                  label: 'Degree / Faculty / Semester',
                  bindOrgGroups: false,
                  placeholder: 'Select study track...',
                  options: [
                    {
                      value: 's1',
                      label: 'Undergraduate (S1)',
                      children: [
                        { value: 'cs', label: 'Computer Science', children: [{ value: 'fall', label: 'Fall 2026' }, { value: 'spring', label: 'Spring 2027' }] },
                        { value: 'biz', label: 'Business & Finance', children: [{ value: 'fall', label: 'Fall 2026' }] },
                      ],
                    },
                    {
                      value: 's2',
                      label: 'Master (S2)',
                      children: [{ value: 'ai', label: 'AI & Data Systems' }],
                    },
                  ],
                },
              },
              {
                id: 'blk_edu_treeselect',
                type: 'widget',
                widgetType: 'tree_select',
                title: 'Department / Org Unit',
                collectionId: '',
                span24: 12,
                props: { label: 'Academic Department Picker', bindOrgGroups: true, placeholder: 'Pick department unit...' },
              },
            ],
          },
          {
            id: 'blk_edu_kpi_courses',
            type: 'kpi',
            title: 'Active Courses',
            collectionId: 'courses',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', format: 'number' },
          },
          {
            id: 'blk_edu_kpi_students',
            type: 'kpi',
            title: 'Tracked Students',
            collectionId: 'students',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', format: 'number' },
          },
          {
            id: 'blk_edu_kpi_honors',
            type: 'kpi',
            title: "Dean's List",
            collectionId: 'students',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', filterField: 'standing', filterValue: "Dean's List", format: 'number' },
          },
          {
            id: 'blk_edu_stat_grad',
            type: 'widget',
            widgetType: 'statistic',
            title: 'On-Time Graduation',
            collectionId: '',
            span24: 6,
            colSpan: 1,
            props: { value: 94.2, suffix: '%', trend: '+2.1%', trendDirection: 'up', precision: 1 },
          },
          {
            id: 'blk_edu_card',
            type: 'widget',
            widgetType: 'card',
            title: 'GPA & Accreditation Helpers',
            collectionId: '',
            span24: 10,
            props: { subtitle: 'Interactive policy references', extraLabel: '2026–2027', bordered: true, hoverable: true },
            children: [
              {
                id: 'blk_edu_tooltip',
                type: 'widget',
                widgetType: 'tooltip',
                title: 'GPA Formula Helper',
                collectionId: '',
                span24: 24,
                props: {
                  label: 'Hover: How Honors Standing is Calculated',
                  tooltipText: "Dean's List requires GPA >= 3.75 with minimum 15 credit hours and zero disciplinary holds.",
                  placement: 'top',
                },
              },
              {
                id: 'blk_edu_popover',
                type: 'widget',
                widgetType: 'popover',
                title: 'Credit Transfer Rules',
                collectionId: '',
                span24: 24,
                props: {
                  triggerLabel: 'Click: Inspect Credit Transfer Policy',
                  popoverTitle: 'Accredited Transfer Guardrails',
                  popoverContent: 'Up to 24 SKS from partner ABET/AACSB universities can transfer upon Dean sign-off.',
                  triggerMode: 'click',
                },
              },
              {
                id: 'blk_edu_anchor',
                type: 'widget',
                widgetType: 'anchor',
                title: 'Quick Links',
                collectionId: '',
                span24: 24,
                props: {
                  direction: 'vertical',
                  items: [
                    { key: 'a1', title: 'Faculty Enrollment Bar Chart', href: '#top' },
                    { key: 'a2', title: 'SIS Sync & Accreditation Card', href: '#bottom' },
                  ],
                },
              },
            ],
          },
          {
            id: 'blk_edu_chart_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Active Enrollment by Faculty',
            collectionId: '',
            span24: 14,
            props: { subtitle: '1,750 registered undergraduates & master fellows', extraLabel: '4 Faculties', bordered: true, hoverable: true },
            children: [
              {
                id: 'blk_edu_chart',
                type: 'widget',
                widgetType: 'chart',
                title: 'Headcount Distribution',
                collectionId: '',
                span24: 24,
                props: {
                  chartType: 'bar',
                  unit: ' students',
                  series: [
                    { label: 'CompSci', value: 640, color: '#1d4ed8' },
                    { label: 'Business', value: 520, color: '#d97706' },
                    { label: 'Biomed', value: 280, color: '#0f766e' },
                    { label: 'Design', value: 310, color: '#7c3aed' },
                  ],
                },
              },
            ],
          },
          {
            id: 'blk_edu_accred_card',
            type: 'widget',
            widgetType: 'card',
            title: 'SIS Ledger & Accreditation Readiness',
            collectionId: '',
            span24: 24,
            props: { subtitle: 'Ban-PT & ABET 2026 audit readiness snapshot', extraLabel: '94% Ready', bordered: true, hoverable: false },
            children: [
              {
                id: 'blk_edu_accred_prog',
                type: 'widget',
                widgetType: 'progress',
                title: 'Accreditation Evidence Progress',
                collectionId: '',
                span24: 24,
                props: { variant: 'line', percent: 94, status: 'success', showInfo: true, label: 'Syllabus, Gradebooks & OBE Outcomes Verified' },
              },
              {
                id: 'blk_edu_spin',
                type: 'widget',
                widgetType: 'spin',
                title: 'SIS Ledger Sync Preview (Toggle Spin)',
                collectionId: '',
                span24: 24,
                props: { spinning: false, tip: 'Syncing National Accreditation Ledger...', size: 'md' },
                children: [
                  {
                    id: 'blk_edu_skeleton',
                    type: 'widget',
                    widgetType: 'skeleton',
                    title: 'Accreditation Audit Report Preview',
                    collectionId: '',
                    span24: 24,
                    props: {
                      loading: false,
                      avatar: true,
                      rows: 3,
                      loadedText: 'Ban-PT & ABET 2026 Compliance Snapshot Verified — 94.2% graduation-on-time index across 4 faculties.',
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'page_edu_courses',
        title: 'Catalog & Grading',
        icon: 'FileText',
        blocks: [
          {
            id: 'blk_edu_toolbar',
            type: 'widget',
            widgetType: 'space',
            title: 'Catalog Search & Grade Publish',
            collectionId: '',
            span24: 24,
            props: { direction: 'horizontal', size: 'md', wrap: true, splitDivider: false },
            children: [
              {
                id: 'blk_edu_search',
                type: 'widget',
                widgetType: 'input',
                title: 'Course Search',
                collectionId: '',
                span24: 12,
                props: { label: 'Search Course / Lecturer', inputMode: 'search', placeholder: 'e.g. CS-401 or Distributed Systems...' },
              },
              {
                id: 'blk_edu_notif',
                type: 'widget',
                widgetType: 'notification',
                title: 'Publish Midterm Grades',
                collectionId: '',
                span24: 6,
                props: {
                  buttonLabel: 'Publish Grades Notification',
                  severity: 'info',
                  notifTitle: 'Midterm Grades Released',
                  description: 'Student portal & advisor notifications were queued cleanly.',
                },
              },
              {
                id: 'blk_edu_export',
                type: 'widget',
                widgetType: 'button',
                title: 'Export SIS CSV',
                collectionId: '',
                span24: 6,
                props: {
                  text: 'Export Accredited Transcripts',
                  variant: 'default',
                  iconName: 'Download',
                  actionType: 'show_message',
                  actionPayload: 'SIS transcript bundle prepared.',
                },
              },
            ],
          },
          {
            id: 'blk_edu_crs_table',
            type: 'table',
            title: 'University Course Catalog',
            collectionId: 'courses',
            span24: 14,
            visibleFields: ['course_code', 'course_title', 'faculty', 'credits', 'lecturer', 'status'],
            showCreateButton: true,
          },
          {
            id: 'blk_edu_enr_form',
            type: 'form',
            title: 'Post Enrollment / Grade',
            collectionId: 'enrollments',
            span24: 10,
            visibleFields: ['enroll_ref', 'course_id', 'student_id', 'grade_letter'],
          },
        ],
      },
      {
        id: 'page_edu_calendar',
        title: 'Academic Calendar',
        icon: 'Building2',
        blocks: [
          {
            id: 'blk_edu_cal',
            type: 'widget',
            widgetType: 'calendar',
            title: 'Term Milestones & Exam Dates',
            collectionId: '',
            span24: 12,
            props: {
              compact: false,
              events: [
                { day: 6, title: 'Course Add/Drop Cutoff', tone: 'blue' },
                { day: 14, title: 'Midterm Examinations', tone: 'amber' },
                { day: 22, title: 'Thesis Defense Week', tone: 'emerald' },
                { day: 28, title: 'Probation Counseling', tone: 'rose' },
              ],
            },
          },
          {
            id: 'blk_edu_std_table',
            type: 'table',
            title: 'Student Standing Roster',
            collectionId: 'students',
            span24: 12,
            visibleFields: ['nim', 'full_name', 'faculty', 'gpa', 'standing'],
            showCreateButton: true,
          },
        ],
      },
    ],
    decisionTables: [
      {
        id: 'dt_edu_standing',
        name: 'Honors_And_Probation_Matrix',
        collectionId: 'students',
        hookEvent: 'beforeSave',
        hitPolicy: 'first_match',
        description: "Classifies student standing into Dean's List or Academic Probation based on GPA.",
        aggregates: [],
        rules: [
          {
            id: 'r_edu_prob',
            name: 'GPA < 2.25 -> Academic Probation',
            enabled: true,
            conditions: [{ id: 'c_ed1', field: 'gpa', operator: '<', compareToType: 'static', value: '2.25' }],
            outputs: [{ field: 'standing', value: 'Academic Probation' }],
            actions: [
              { id: 'a_ed1', type: 'set_field', field: 'standing', value: 'Academic Probation' },
              { id: 'a_ed2', type: 'trigger_flow', flowId: 'flow_edu_probation' },
            ],
          },
          {
            id: 'r_edu_dean',
            name: "GPA >= 3.75 -> Dean's List",
            enabled: true,
            conditions: [{ id: 'c_ed2', field: 'gpa', operator: '>=', compareToType: 'static', value: '3.75' }],
            outputs: [{ field: 'standing', value: "Dean's List" }],
            actions: [{ id: 'a_ed3', type: 'set_field', field: 'standing', value: "Dean's List" }],
          },
        ],
      },
    ],
    flows: [
      {
        id: 'flow_edu_probation',
        name: 'Academic_Probation_Advisor_Alert',
        collectionId: 'students',
        triggerEvent: 'onUpdate',
        enabled: true,
        nodes: [
          { id: 'edu_n1', stepNumber: 1, type: 'trigger', label: '1. Trigger: Student GPA Updated', position: { x: 60, y: 120 }, config: { collectionId: 'students', event: 'onUpdate' } },
          { id: 'edu_n2', stepNumber: 2, type: 'rule_eval', label: '2. Rule Eval: Honors_And_Probation_Matrix', position: { x: 350, y: 120 }, config: { decisionTableId: 'dt_edu_standing' } },
          { id: 'edu_n3', stepNumber: 3, type: 'condition', label: '3. Condition: Probation?', position: { x: 650, y: 120 }, config: { mode: 'expression', expression: "msg.payload.standing == 'Academic Probation'", field: 'standing', operator: '==', value: 'Academic Probation' } },
          { id: 'edu_n4', stepNumber: 4, type: 'audit_log', label: '4. Notify Academic Advisor', position: { x: 940, y: 120 }, config: { targetCollectionId: 'enrollments', eventName: 'ADVISOR_COUNSELING_TRIGGERED', summaryTemplate: 'Advisor review opened for {{msg.payload.nim}} (GPA {{msg.payload.gpa}}).' } },
        ],
        edges: [
          { id: 'edu_e1', source: 'edu_n1', target: 'edu_n2' },
          { id: 'edu_e2', source: 'edu_n2', target: 'edu_n3' },
          { id: 'edu_e3', source: 'edu_n3', target: 'edu_n4', branchLabel: 'True' },
        ],
      },
    ],
    executionLogs: [],
    roles: [
      { id: 'Admin', name: 'Admin', description: 'University Registrar & Provost Authority', rank: 100, isSystem: true },
      { id: 'Dean', name: 'Dean', description: 'Faculty Dean — honors, probation & curriculum sign-off', rank: 85 },
      { id: 'Manager', name: 'Manager', description: 'Department Chair & Academic Advisor', rank: 70 },
      { id: 'Staff', name: 'Staff', description: 'Lecturer & Teaching Assistant', rank: 30 },
    ],
    orgGroups: [],
    positions: [],
    orgMembers: [],
    roleMappings: [],
    aclPolicies: [],
    integrationConfigs: [],
    acl: {
      Admin: {
        courses: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        students: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        enrollments: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Dean: {
        courses: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        students: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        enrollments: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Manager: {
        courses: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        students: { canCreate: false, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['nim'] },
        enrollments: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Staff: {
        courses: { canCreate: false, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['course_code'] },
        students: { canCreate: false, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: ['gpa'], readOnlyFields: ['nim', 'standing'] },
        enrollments: { canCreate: false, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['enroll_ref'] },
      },
    },
  };
}

// ======================== 9. INSURANCE CLAIMS & UNDERWRITING ========================

export function createInsuranceClaimsWorkspace(
  id = 'ws_insurance_claims_template',
  name = 'Insurance Claims & Underwriting (Template)'
): CoreGridWorkspace {
  return {
    id,
    name,
    description:
      'Actuarial claims triage & policy underwriting desk featuring Donut loss distribution, ColorPicker risk tiering, Result auto-settlement & SIU Fraud Modal.',
    appTheme: INSURANCE_CLAIMS_THEME,
    collections: [
      {
        id: 'policies',
        name: 'Insurance Policies',
        displayField: 'policy_no',
        description: 'Underwritten commercial & personal coverage contracts.',
        fields: [
          { name: 'policy_no', label: 'Policy #', type: 'string', required: true, unique: true },
          { name: 'holder_name', label: 'Policyholder', type: 'string', required: true },
          {
            name: 'line_of_business',
            label: 'Coverage Line',
            type: 'enum',
            required: true,
            options: ['Commercial Property', 'Fleet Auto', 'Group Health', 'Marine Cargo'],
            defaultValue: 'Commercial Property',
          },
          { name: 'coverage_limit_usd', label: 'Limit (USD)', type: 'number', required: true, defaultValue: 250000 },
          {
            name: 'status',
            label: 'Policy Status',
            type: 'enum',
            required: true,
            options: ['Underwriting', 'Active', 'Endorsed', 'Expired'],
            defaultValue: 'Active',
          },
        ],
      },
      {
        id: 'claims',
        name: 'Insurance Claims',
        displayField: 'claim_no',
        description: 'Filed loss notices with automated fast-track vs SIU fraud routing.',
        fields: [
          { name: 'claim_no', label: 'Claim #', type: 'string', required: true, unique: true },
          { name: 'policy_id', label: 'Policy', type: 'relation', required: true, relationCollectionId: 'policies' },
          {
            name: 'line_of_business',
            label: 'Coverage Line',
            type: 'enum',
            required: true,
            options: ['Commercial Property', 'Fleet Auto', 'Group Health', 'Marine Cargo'],
            defaultValue: 'Fleet Auto',
          },
          { name: 'claim_amount_usd', label: 'Claimed Amount ($)', type: 'number', required: true, defaultValue: 3500 },
          { name: 'fraud_score', label: 'SIU Fraud Score', type: 'number', required: true, defaultValue: 18, min: 0, max: 100 },
          {
            name: 'claim_status',
            label: 'Adjuster Stage',
            type: 'enum',
            required: true,
            options: ['FNOL Filed', 'Adjuster Review', 'SIU Investigation', 'Approved', 'Settled'],
            defaultValue: 'FNOL Filed',
          },
        ],
      },
      {
        id: 'adjuster_audits',
        name: 'SIU & Settlement Logs',
        displayField: 'audit_code',
        description: 'Special Investigations Unit (SIU) escalations and payout logs.',
        fields: [
          { name: 'audit_code', label: 'Audit Ref', type: 'string', required: true, unique: true },
          { name: 'claim_id', label: 'Claim', type: 'relation', required: true, relationCollectionId: 'claims' },
          { name: 'finding_summary', label: 'Finding Summary', type: 'string', required: true },
          {
            name: 'outcome',
            label: 'SIU Outcome',
            type: 'enum',
            required: true,
            options: ['Cleared', 'Flagged', 'Escalated'],
            defaultValue: 'Flagged',
          },
        ],
      },
    ],
    records: {
      policies: [
        { id: 'pol_01', policy_no: 'POL-CP-7011', holder_name: 'PT Nusantara Cold Chain', line_of_business: 'Commercial Property', coverage_limit_usd: 750000, status: 'Active' },
        { id: 'pol_02', policy_no: 'POL-FA-3310', holder_name: 'Java Express Logistics', line_of_business: 'Fleet Auto', coverage_limit_usd: 180000, status: 'Active' },
        { id: 'pol_03', policy_no: 'POL-MC-9020', holder_name: 'Pacific Freight Lines', line_of_business: 'Marine Cargo', coverage_limit_usd: 500000, status: 'Underwriting' },
      ],
      claims: [
        { id: 'clm_01', claim_no: 'CLM-9041', policy_id: 'pol_02', line_of_business: 'Fleet Auto', claim_amount_usd: 4200, fraud_score: 12, claim_status: 'Approved' },
        { id: 'clm_02', claim_no: 'CLM-9042', policy_id: 'pol_01', line_of_business: 'Commercial Property', claim_amount_usd: 64000, fraud_score: 79, claim_status: 'SIU Investigation' },
        { id: 'clm_03', claim_no: 'CLM-9043', policy_id: 'pol_02', line_of_business: 'Fleet Auto', claim_amount_usd: 1850, fraud_score: 8, claim_status: 'Settled' },
      ],
      adjuster_audits: [
        { id: 'aud_01', audit_code: 'SIU-551', claim_id: 'clm_02', finding_summary: 'Loss timestamp mismatch flagged for forensic adjuster site visit.', outcome: 'Escalated' },
      ],
    },
    pages: [
      {
        id: 'page_ins_cmd',
        title: 'Claims Command',
        icon: 'LayoutDashboard',
        blocks: [
          {
            id: 'blk_ins_alert',
            type: 'widget',
            widgetType: 'alert',
            title: 'Actuarial Guard Notice',
            collectionId: '',
            span24: 24,
            props: {
              severity: 'info',
              message: 'Auto-settlement active for claims <= $5,000 with SIU Fraud Score < 25.',
              description: 'Claims scoring >= 70 automatically route to Special Investigations Unit (SIU) via Decision Table.',
              closable: true,
              showIcon: true,
            },
          },
          {
            id: 'blk_ins_kpi_pol',
            type: 'kpi',
            title: 'Active Policies',
            collectionId: 'policies',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', filterField: 'status', filterValue: 'Active', format: 'number' },
          },
          {
            id: 'blk_ins_kpi_clm',
            type: 'kpi',
            title: 'Filed Claims',
            collectionId: 'claims',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', format: 'number' },
          },
          {
            id: 'blk_ins_kpi_amt',
            type: 'kpi',
            title: 'Total Claimed ($)',
            collectionId: 'claims',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'sum', field: 'claim_amount_usd', format: 'currency', unit: 'USD' },
          },
          {
            id: 'blk_ins_kpi_siu',
            type: 'kpi',
            title: 'SIU Investigations',
            collectionId: 'claims',
            span24: 6,
            colSpan: 1,
            kpiConfig: { aggregation: 'count', filterField: 'claim_status', filterValue: 'SIU Investigation', format: 'number' },
          },
          {
            id: 'blk_ins_donut_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Reserve Mix by Coverage Line',
            collectionId: '',
            span24: 10,
            colSpan: 1,
            props: { subtitle: 'Incurred loss reserves ($k)', extraLabel: '$125k Total', bordered: true, hoverable: true },
            children: [
              {
                id: 'blk_ins_donut',
                type: 'widget',
                widgetType: 'chart',
                title: 'Claims Reserve Distribution',
                collectionId: '',
                span24: 24,
                props: {
                  chartType: 'donut',
                  unit: ' $k',
                  series: [
                    { label: 'Commercial Property', value: 64, color: '#1e3a8a' },
                    { label: 'Fleet Auto', value: 28, color: '#0284c7' },
                    { label: 'Group Health', value: 19, color: '#0f766e' },
                    { label: 'Marine Cargo', value: 14, color: '#dc2626' },
                  ],
                },
              },
            ],
          },
          {
            id: 'blk_ins_risk_card',
            type: 'widget',
            widgetType: 'card',
            title: 'Actuarial Loss Triage & SIU Escalation',
            collectionId: '',
            span24: 14,
            colSpan: 3,
            props: { subtitle: 'Adjust reserve parameters or authorize SIU payout release', extraLabel: 'CLM-9042', bordered: true, hoverable: true },
            children: [
              {
                id: 'blk_ins_color',
                type: 'widget',
                widgetType: 'color_picker',
                title: 'Risk Band Indicator',
                collectionId: '',
                span24: 8,
                props: { label: 'SIU Risk Marker', defaultColor: '#dc2626', presets: ['#16a34a', '#d97706', '#dc2626', '#1e3a8a'] },
              },
              {
                id: 'blk_ins_amt',
                type: 'widget',
                widgetType: 'input_number',
                title: 'Reserve Estimate ($)',
                collectionId: '',
                span24: 8,
                props: { label: 'Loss Reserve ($)', min: 500, max: 500000, step: 500, defaultValue: 64000, prefix: '$', suffix: 'USD' },
              },
              {
                id: 'blk_ins_time',
                type: 'widget',
                widgetType: 'time_picker',
                title: 'Incident Time',
                collectionId: '',
                span24: 8,
                props: { label: 'Reported Loss Time', isRange: false, use12Hours: false, defaultTime: '02:15' },
              },
              {
                id: 'blk_ins_result',
                type: 'widget',
                widgetType: 'result',
                title: 'Fast-Track Decision',
                collectionId: '',
                span24: 14,
                props: {
                  status: 'warning',
                  heading: 'CLM-9042 Escalated to SIU Review',
                  subTitle: 'SIU Fraud Score (79/100) exceeded automated payout threshold.',
                  primaryAction: 'Open Forensic Checklist',
                },
              },
              {
                id: 'blk_ins_actions_col',
                type: 'widget',
                widgetType: 'flex',
                title: 'Adjuster Sign-Off Controls',
                collectionId: '',
                span24: 10,
                props: { direction: 'column', justify: 'center', align: 'stretch', wrap: false, gap: 10 },
                children: [
                  {
                    id: 'blk_ins_popover',
                    type: 'widget',
                    widgetType: 'popover',
                    title: 'Loss Ratio Spec',
                    collectionId: '',
                    span24: 24,
                    props: {
                      triggerLabel: 'Inspect Actuarial Formula',
                      popoverTitle: 'Combined Loss Ratio',
                      popoverContent: '(Incurred Losses + LAE) / Earned Premium — Target threshold <= 62.5%.',
                      triggerMode: 'click',
                    },
                  },
                  {
                    id: 'blk_ins_modal',
                    type: 'widget',
                    widgetType: 'modal',
                    title: 'Senior Adjuster Override',
                    collectionId: '',
                    span24: 24,
                    props: {
                      triggerLabel: 'Authorize Dual-Signoff Release',
                      modalTitle: 'Senior Underwriter & SIU Dual Release',
                      bodyText: 'Document field verification before clearing an SIU hold.',
                      okText: 'Authorize Payout',
                      cancelText: 'Cancel',
                    },
                    children: [
                      {
                        id: 'blk_ins_mod_chk',
                        type: 'widget',
                        widgetType: 'checkbox',
                        title: 'SIU Evidence Checks',
                        collectionId: '',
                        span24: 24,
                        props: {
                          label: 'Verified Artifacts',
                          showSelectAll: true,
                          direction: 'vertical',
                          options: ['Police / Fire Report Attached', 'Adjuster Site Photos', 'Reinsurance Carrier Notified'],
                          defaultChecked: ['Police / Fire Report Attached'],
                        },
                      },
                      {
                        id: 'blk_ins_mod_note',
                        type: 'widget',
                        widgetType: 'input',
                        title: 'Sign-Off Reason',
                        collectionId: '',
                        span24: 24,
                        props: { label: 'Adjuster Justification', inputMode: 'textarea', placeholder: 'Provide actuarial justification...' },
                      },
                    ],
                  },
                ],
              },
            ],
          },
          {
            id: 'blk_ins_claims_tbl',
            type: 'table',
            title: 'Filed Claims Ledger',
            collectionId: 'claims',
            span24: 24,
            visibleFields: ['claim_no', 'policy_id', 'line_of_business', 'claim_amount_usd', 'fraud_score', 'claim_status'],
            showCreateButton: true,
          },
        ],
      },
      {
        id: 'page_ins_underwriting',
        title: 'Policy Underwriting',
        icon: 'FileText',
        blocks: [
          {
            id: 'blk_ins_steps',
            type: 'widget',
            widgetType: 'steps',
            title: 'Underwriting Lifecycle',
            collectionId: '',
            span24: 24,
            props: {
              direction: 'horizontal',
              current: 1,
              items: [
                { title: 'Submission', description: 'Broker risk intake' },
                { title: 'Actuarial Pricing', description: 'Loss history & limit' },
                { title: 'Reinsurance Check', description: 'Treaty capacity check' },
                { title: 'Policy Bound', description: 'Certificate issued' },
              ],
            },
          },
          {
            id: 'blk_ins_pol_tbl',
            type: 'table',
            title: 'Underwritten Policies',
            collectionId: 'policies',
            span24: 15,
            visibleFields: ['policy_no', 'holder_name', 'line_of_business', 'coverage_limit_usd', 'status'],
            showCreateButton: true,
          },
          {
            id: 'blk_ins_pol_form',
            type: 'form',
            title: 'Bind New Policy',
            collectionId: 'policies',
            span24: 9,
            visibleFields: ['policy_no', 'holder_name', 'line_of_business', 'coverage_limit_usd', 'status'],
          },
        ],
      },
      {
        id: 'page_ins_adjusters',
        title: 'Adjuster Queue',
        icon: 'Kanban',
        blocks: [
          {
            id: 'blk_ins_kanban',
            type: 'kanban',
            title: 'Claims Settlement Pipeline',
            collectionId: 'claims',
            span24: 24,
            kanbanGroupField: 'claim_status',
            visibleFields: ['claim_no', 'line_of_business', 'claim_amount_usd', 'fraud_score'],
          },
          {
            id: 'blk_ins_timeline',
            type: 'widget',
            widgetType: 'timeline',
            title: 'SIU & Settlement Audit Trail',
            collectionId: '',
            span24: 24,
            props: {
              items: [
                { time: '14:05', title: 'CLM-9042 SIU Hold', detail: 'Fraud score 79 triggered automated SIU escalation', tone: 'rose' },
                { time: '11:30', title: 'CLM-9041 Approved', detail: 'Fleet Auto claim ($4,200) cleared for payout', tone: 'emerald' },
                { time: '09:00', title: 'Treaty Sync Complete', detail: 'Reinsurance reserve caps verified cleanly', tone: 'blue' },
              ],
            },
          },
        ],
      },
    ],
    decisionTables: [
      {
        id: 'dt_ins_claims',
        name: 'Claim_Auto_Settlement_Matrix',
        collectionId: 'claims',
        hookEvent: 'beforeSave',
        hitPolicy: 'first_match',
        description: 'Routes high fraud-score claims to SIU Investigation and low-risk small claims to Approved.',
        aggregates: [],
        rules: [
          {
            id: 'r_ins_siu',
            name: 'SIU Score >= 70 -> SIU Investigation',
            enabled: true,
            conditions: [{ id: 'c_in1', field: 'fraud_score', operator: '>=', compareToType: 'static', value: '70' }],
            outputs: [{ field: 'claim_status', value: 'SIU Investigation' }],
            actions: [
              { id: 'a_in1', type: 'set_field', field: 'claim_status', value: 'SIU Investigation' },
              { id: 'a_in2', type: 'trigger_flow', flowId: 'flow_ins_siu' },
            ],
          },
          {
            id: 'r_ins_fast',
            name: 'Amount <= 5000 & Score < 25 -> Approved',
            enabled: true,
            conditions: [
              { id: 'c_in2', field: 'claim_amount_usd', operator: '<=', compareToType: 'static', value: '5000' },
              { id: 'c_in3', field: 'fraud_score', operator: '<', compareToType: 'static', value: '25' },
            ],
            outputs: [{ field: 'claim_status', value: 'Approved' }],
            actions: [{ id: 'a_in3', type: 'set_field', field: 'claim_status', value: 'Approved' }],
          },
        ],
      },
    ],
    flows: [
      {
        id: 'flow_ins_siu',
        name: 'High_Severity_SIU_Fraud_Pipeline',
        collectionId: 'claims',
        triggerEvent: 'onCreate',
        enabled: true,
        nodes: [
          { id: 'ins_n1', stepNumber: 1, type: 'trigger', label: '1. Trigger: Claim Filed', position: { x: 60, y: 120 }, config: { collectionId: 'claims', event: 'onCreate' } },
          { id: 'ins_n2', stepNumber: 2, type: 'rule_eval', label: '2. Rule Eval: Claim_Auto_Settlement_Matrix', position: { x: 350, y: 120 }, config: { decisionTableId: 'dt_ins_claims' } },
          { id: 'ins_n3', stepNumber: 3, type: 'condition', label: '3. Condition: SIU Investigation?', position: { x: 650, y: 120 }, config: { mode: 'expression', expression: "msg.payload.claim_status == 'SIU Investigation'", field: 'claim_status', operator: '==', value: 'SIU Investigation' } },
          { id: 'ins_n4', stepNumber: 4, type: 'audit_log', label: '4. Open SIU Audit Dossier', position: { x: 940, y: 120 }, config: { targetCollectionId: 'adjuster_audits', eventName: 'SIU_HOLD_OPENED', summaryTemplate: 'SIU forensic audit opened for {{msg.payload.claim_no}}.' } },
        ],
        edges: [
          { id: 'ins_e1', source: 'ins_n1', target: 'ins_n2' },
          { id: 'ins_e2', source: 'ins_n2', target: 'ins_n3' },
          { id: 'ins_e3', source: 'ins_n3', target: 'ins_n4', branchLabel: 'True' },
        ],
      },
    ],
    executionLogs: [],
    roles: [
      { id: 'Admin', name: 'Admin', description: 'Chief Risk Officer & Claims Authority', rank: 100, isSystem: true },
      { id: 'Chief Underwriter', name: 'Chief Underwriter', description: 'Treaty capacity, policy binding & SIU release', rank: 85 },
      { id: 'Manager', name: 'Manager', description: 'Senior Claims Adjuster', rank: 70 },
      { id: 'Staff', name: 'Staff', description: 'FNOL Intake & Customer Claims Officer', rank: 30 },
    ],
    orgGroups: [],
    positions: [],
    orgMembers: [],
    roleMappings: [],
    aclPolicies: [],
    integrationConfigs: [],
    acl: {
      Admin: {
        policies: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        claims: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        adjuster_audits: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      'Chief Underwriter': {
        policies: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        claims: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        adjuster_audits: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Manager: {
        policies: { canCreate: false, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['coverage_limit_usd'] },
        claims: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
        adjuster_audits: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Staff: {
        policies: { canCreate: false, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['policy_no', 'coverage_limit_usd'] },
        claims: { canCreate: true, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: ['fraud_score'], readOnlyFields: ['claim_no', 'claim_status'] },
        adjuster_audits: { canCreate: false, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: ['audit_code'] },
      },
    },
  };
}

// ======================== 10. STYLE GUIDE (ALL 72 WIDGETS SHOWCASE) ========================

function sgCard(
  id: string,
  title: string,
  categoryBadge: string,
  whatItDoes: string,
  bestFor: string,
  span24: number,
  childBlocks: any[]
) {
  return {
    id,
    type: 'widget' as const,
    widgetType: 'card' as const,
    title,
    collectionId: '',
    span24,
    props: {
      subtitle: whatItDoes,
      extraLabel: categoryBadge,
      bordered: true,
      hoverable: true,
    },
    children: [
      {
        id: `${id}_guide`,
        type: 'widget' as const,
        widgetType: 'typography' as const,
        title: `${title} Usage`,
        collectionId: '',
        span24: 24,
        props: {
          variant: 'caption',
          tone: 'muted',
          text: `Bagusnya untuk: ${bestFor}`,
        },
      },
      ...childBlocks,
    ],
  };
}

export function createStyleGuideWorkspace(
  id = 'ws_style_guide_template',
  name = 'Style Guide'
): CoreGridWorkspace {
  return {
    id,
    name,
    description:
      'Referensi interaktif seluruh 72 komponen widget UI CoreGrid beserta panduan penggunaan dan rekomendasi kapan sebaiknya dipakai.',
    appTheme: STYLE_GUIDE_THEME,
    collections: [
      {
        id: 'style_samples',
        name: 'Component Samples',
        displayField: 'item_code',
        description: 'Sample dataset used to demonstrate Collection-bound KPI, Table, Form, and Kanban widgets.',
        fields: [
          { name: 'item_code', label: 'Code', type: 'string', required: true, unique: true },
          { name: 'title', label: 'Component / Feature', type: 'string', required: true },
          {
            name: 'category',
            label: 'Category',
            type: 'enum',
            required: true,
            options: ['General', 'Layout', 'Navigation', 'Data Entry', 'Data Display', 'Feedback'],
            defaultValue: 'General',
          },
          { name: 'owner', label: 'Maintainer', type: 'string', required: true },
          { name: 'budget', label: 'Effort Points', type: 'number', required: true, defaultValue: 5 },
          {
            name: 'status',
            label: 'Stage',
            type: 'enum',
            required: true,
            options: ['Draft', 'Review', 'Approved', 'Live'],
            defaultValue: 'Draft',
          },
        ],
      },
    ],
    records: {
      style_samples: [
        { id: 'sg_r1', item_code: 'UI-001', title: '24-Column Responsive Grid', category: 'Layout', owner: 'Design System', budget: 8, status: 'Live' },
        { id: 'sg_r2', item_code: 'UI-002', title: 'Interactive Data Table', category: 'Data Display', owner: 'Core Platform', budget: 13, status: 'Approved' },
        { id: 'sg_r3', item_code: 'UI-003', title: 'Cascader & TreeSelect Pickers', category: 'Data Entry', owner: 'Forms Squad', budget: 5, status: 'Review' },
        { id: 'sg_r4', item_code: 'UI-004', title: 'Modal & Drawer Overlays', category: 'Feedback', owner: 'UX Guild', budget: 8, status: 'Draft' },
      ],
    },
    pages: [
      {
        id: 'sg_page_enterprise',
        title: '1. Overview & Enterprise',
        icon: 'LayoutDashboard',
        description: 'Ringkasan Style Guide & 4 blok data utama yang terhubung langsung ke Collection (KPI, Table, Form, Kanban).',
        blocks: [
          {
            id: 'sg_hero_card',
            type: 'widget',
            widgetType: 'card',
            title: 'CoreGrid UI Style Guide & Widget Encyclopedia',
            collectionId: '',
            span24: 24,
            props: {
              subtitle: '72 komponen UI dikelompokkan rapi per halaman sesuai fungsinya',
              extraLabel: 'v2.0 Catalog',
              bordered: true,
              hoverable: false,
            },
            children: [
              {
                id: 'sg_hero_flex',
                type: 'widget',
                widgetType: 'flex',
                title: 'Hero Header',
                collectionId: '',
                span24: 24,
                props: { direction: 'row', justify: 'between', align: 'center', wrap: true, gap: 12 },
                children: [
                  {
                    id: 'sg_hero_typo',
                    type: 'widget',
                    widgetType: 'typography',
                    title: 'Guide Intro',
                    collectionId: '',
                    span24: 18,
                    props: {
                      variant: 'h2',
                      text: 'Panduan Lengkap Komponen UI CoreGrid',
                      subText:
                        'Buka tiap halaman di sidebar kiri untuk mencoba langsung seluruh widget beserta penjelasan deskripsi dan rekomendasi penggunaan terbaiknya.',
                      editable: false,
                    },
                  },
                  {
                    id: 'sg_hero_tag',
                    type: 'widget',
                    widgetType: 'tag',
                    title: 'Catalog Coverage',
                    collectionId: '',
                    span24: 6,
                    props: {
                      closable: false,
                      editable: false,
                      tags: [
                        { text: '72 Widgets', tone: 'blue' },
                        { text: '8 Pages', tone: 'emerald' },
                      ],
                    },
                  },
                ],
              },
            ],
          },
          {
            id: 'sg_kpi_row_header',
            type: 'widget',
            widgetType: 'divider',
            title: 'Enterprise Data & Workflow Blocks',
            collectionId: '',
            span24: 24,
            props: { orientation: 'horizontal', text: 'Enterprise Data & Workflow Blocks (4)', textAlign: 'left', dashed: false },
          },
          sgCard(
            'sg_card_kpi_count',
            'KPI Metric (Count)',
            'kpi',
            'Menghitung jumlah record real-time dari sebuah Collection.',
            'Ringkasan angka total di bagian paling atas dashboard (Total PO, Total Karyawan, Total Tiket).',
            12,
            [
              {
                id: 'sg_kpi_1',
                type: 'kpi',
                title: 'Total Sample Components',
                collectionId: 'style_samples',
                span24: 24,
                kpiConfig: { aggregation: 'count', unit: 'items', format: 'number' },
              },
            ]
          ),
          sgCard(
            'sg_card_kpi_sum',
            'KPI Metric (Sum)',
            'kpi',
            'Menjumlahkan nilai numerik dari field Collection dengan filter opsional.',
            'Total anggaran, total nilai transaksi, akumulasi skor, atau total kapasitas.',
            12,
            [
              {
                id: 'sg_kpi_2',
                type: 'kpi',
                title: 'Total Effort Points',
                collectionId: 'style_samples',
                span24: 24,
                kpiConfig: { aggregation: 'sum', field: 'budget', unit: 'pts', format: 'number' },
              },
            ]
          ),
          sgCard(
            'sg_card_table',
            'Data Table (Collection CRUD)',
            'table',
            'Tabel interaktif dengan pencarian, sorting, tambah/edit/hapus record, dan kontrol akses ACL per role.',
            'Daftar master data, ledger transaksi, antrean persetujuan, dan inventaris barang.',
            24,
            [
              {
                id: 'sg_table_demo',
                type: 'table',
                title: 'Component Samples Table',
                collectionId: 'style_samples',
                span24: 24,
                visibleFields: ['item_code', 'title', 'category', 'owner', 'budget', 'status'],
                showCreateButton: true,
              },
            ]
          ),
          sgCard(
            'sg_card_form_auto',
            'Dynamic Form (Collection Auto-Schema)',
            'form',
            'Form yang otomatis membentuk field input berdasarkan skema Collection & menjalankan Rule/Flow saat submit.',
            'Halaman input transaksi baru, pendaftaran data master, atau pengajuan workflow terstruktur.',
            12,
            [
              {
                id: 'sg_form_demo',
                type: 'form',
                title: 'Tambah Sample Baru',
                collectionId: 'style_samples',
                span24: 24,
                visibleFields: ['item_code', 'title', 'category', 'owner', 'budget'],
              },
            ]
          ),
          sgCard(
            'sg_card_kanban',
            'Kanban Board',
            'kanban',
            'Papan kolom berbasis field Enum dengan tombol pindah tahap antar status secara langsung.',
            'Pipeline rekrutmen, papan pengerjaan tiket/sprint, pelacakan order, dan alur investigasi.',
            12,
            [
              {
                id: 'sg_kanban_demo',
                type: 'kanban',
                title: 'Stage Pipeline Board',
                collectionId: 'style_samples',
                span24: 24,
                kanbanGroupField: 'status',
                visibleFields: ['item_code', 'title', 'owner', 'budget'],
              },
            ]
          ),
        ],
      },
      {
        id: 'sg_page_general_layout',
        title: '2. General & Layout',
        icon: 'Layers',
        description: '4 komponen General dasar dan 7 kontainer Layout untuk menyusun struktur halaman yang rapi dan responsif.',
        blocks: [
          {
            id: 'sg_div_general',
            type: 'widget',
            widgetType: 'divider',
            title: 'General Section',
            collectionId: '',
            span24: 24,
            props: { orientation: 'horizontal', text: 'General Widgets (4)', textAlign: 'left', dashed: false },
          },
          sgCard(
            'sg_card_button',
            'Button',
            'button',
            'Tombol pemicu aksi dengan variasi primary, default, dashed, dan danger.',
            'Aksi utama formulir (Submit/Save), ekspor data, navigasi halaman, atau tombol hapus berisiko tinggi (danger).',
            12,
            [
              {
                id: 'sg_btn_space',
                type: 'widget',
                widgetType: 'space',
                title: 'Button Variants',
                collectionId: '',
                span24: 24,
                props: { direction: 'horizontal', size: 'sm', wrap: true },
                children: [
                  {
                    id: 'sg_btn_1',
                    type: 'widget',
                    widgetType: 'button',
                    title: 'Primary',
                    collectionId: '',
                    span24: 8,
                    props: { text: 'Primary CTA', variant: 'primary', iconName: 'Zap', actionType: 'show_message', actionPayload: 'Primary Button diklik!' },
                  },
                  {
                    id: 'sg_btn_2',
                    type: 'widget',
                    widgetType: 'button',
                    title: 'Secondary',
                    collectionId: '',
                    span24: 8,
                    props: { text: 'Secondary', variant: 'default', iconName: 'Download', actionType: 'show_message', actionPayload: 'Secondary Button diklik!' },
                  },
                  {
                    id: 'sg_btn_3',
                    type: 'widget',
                    widgetType: 'button',
                    title: 'Danger',
                    collectionId: '',
                    span24: 8,
                    props: { text: 'Danger', variant: 'primary', danger: true, iconName: 'Trash2', actionType: 'show_message', actionPayload: 'Aksi destruktif dipicu!' },
                  },
                ],
              },
            ]
          ),
          sgCard(
            'sg_card_float_button',
            'FloatButton',
            'float_button',
            'Tombol aksi cepat dengan ikon bulat/kotak, tooltip, dan badge penghitung.',
            'Shortcut tambah cepat, tombol bantuan/support, atau pemicu notifikasi penting tanpa memakan ruang form.',
            12,
            [
              {
                id: 'sg_float_demo',
                type: 'widget',
                widgetType: 'float_button',
                title: 'Quick Support Trigger',
                collectionId: '',
                span24: 24,
                props: {
                  tooltip: 'Buka Bantuan Cepat',
                  badgeCount: 3,
                  iconName: 'Bell',
                  shape: 'circle',
                  variant: 'primary',
                  actionType: 'show_notification',
                  actionPayload: 'FloatButton mengaktifkan panel bantuan cepat.',
                },
              },
            ]
          ),
          sgCard(
            'sg_card_icon',
            'Icon',
            'icon',
            'Ikon vektor Lucide dengan ukuran, warna, bingkai, dan animasi putar yang bisa dikustomisasi.',
            'Penanda identitas modul, indikator status proses (spin), atau penjelas visual di samping metrik.',
            12,
            [
              {
                id: 'sg_icon_space',
                type: 'widget',
                widgetType: 'space',
                title: 'Icon Variations',
                collectionId: '',
                span24: 24,
                props: { direction: 'horizontal', size: 'md', wrap: true },
                children: [
                  {
                    id: 'sg_icon_1',
                    type: 'widget',
                    widgetType: 'icon',
                    title: 'Verified',
                    collectionId: '',
                    span24: 8,
                    props: { iconName: 'ShieldCheck', size: 24, color: '#0f766e', label: 'Verified', withFrame: true },
                  },
                  {
                    id: 'sg_icon_2',
                    type: 'widget',
                    widgetType: 'icon',
                    title: 'Syncing',
                    collectionId: '',
                    span24: 8,
                    props: { iconName: 'RefreshCw', size: 22, color: '#2563eb', label: 'Syncing', spin: true, withFrame: true },
                  },
                  {
                    id: 'sg_icon_3',
                    type: 'widget',
                    widgetType: 'icon',
                    title: 'Alert',
                    collectionId: '',
                    span24: 8,
                    props: { iconName: 'Sparkles', size: 22, color: '#d97706', label: 'Featured', withFrame: true },
                  },
                ],
              },
            ]
          ),
          sgCard(
            'sg_card_typography',
            'Typography',
            'typography',
            'Tipografi heading, paragraf, kode, tautan, serta dukungan salin cepat (copyable) dan edit inline.',
            'Judul bagian halaman, kode API/referensi yang bisa disalin sekali klik, dan teks instruksi yang dapat diedit.',
            12,
            [
              {
                id: 'sg_typo_1',
                type: 'widget',
                widgetType: 'typography',
                title: 'Heading Sample',
                collectionId: '',
                span24: 24,
                props: {
                  variant: 'h3',
                  text: 'Heading H3 dengan Edit Inline',
                  subText: 'Klik ikon pensil atau double-click untuk mengedit teks langsung.',
                  editable: true,
                },
              },
              {
                id: 'sg_typo_2',
                type: 'widget',
                widgetType: 'typography',
                title: 'Copyable Code',
                collectionId: '',
                span24: 24,
                props: {
                  variant: 'code',
                  text: 'API_KEY_PREFIX_2026_PRD',
                  copyable: true,
                },
              },
            ]
          ),
          {
            id: 'sg_div_layout',
            type: 'widget',
            widgetType: 'divider',
            title: 'Layout Section',
            collectionId: '',
            span24: 24,
            props: { orientation: 'horizontal', text: 'Layout Containers (7)', textAlign: 'left', dashed: false },
          },
          sgCard(
            'sg_card_divider',
            'Divider',
            'divider',
            'Garis pemisah horizontal atau vertikal (solid/putus-putus) dengan teks judul opsional.',
            'Memecah formulir panjang menjadi beberapa seksi logis atau memisahkan baris KPI dan tabel.',
            12,
            [
              {
                id: 'sg_div_demo_1',
                type: 'widget',
                widgetType: 'divider',
                title: 'Solid Left',
                collectionId: '',
                span24: 24,
                props: { orientation: 'horizontal', text: 'Bagian Identitas', textAlign: 'left', dashed: false },
              },
              {
                id: 'sg_div_demo_2',
                type: 'widget',
                widgetType: 'divider',
                title: 'Dashed Center',
                collectionId: '',
                span24: 24,
                props: { orientation: 'horizontal', text: 'Batas Opsional (Dashed)', textAlign: 'center', dashed: true },
              },
            ]
          ),
          sgCard(
            'sg_card_space',
            'Space',
            'space',
            'Menjaga jarak antar elemen saudara secara konsisten baik horizontal maupun vertikal.',
            'Baris tombol aksi, jajaran tag filter, atau kumpulan badge agar tidak menempel satu sama lain.',
            12,
            [
              {
                id: 'sg_space_demo',
                type: 'widget',
                widgetType: 'space',
                title: 'Space Row',
                collectionId: '',
                span24: 24,
                props: { direction: 'horizontal', size: 'md', wrap: true },
                children: [
                  { id: 'sg_sp_b1', type: 'widget', widgetType: 'button', title: 'B1', collectionId: '', span24: 8, props: { text: 'Simpan Draft', variant: 'default', iconName: 'Save', actionType: 'show_message', actionPayload: 'Draft tersimpan' } },
                  { id: 'sg_sp_b2', type: 'widget', widgetType: 'button', title: 'B2', collectionId: '', span24: 8, props: { text: 'Kirim Review', variant: 'primary', iconName: 'Send', actionType: 'show_message', actionPayload: 'Dikirim untuk review' } },
                  { id: 'sg_sp_b3', type: 'widget', widgetType: 'dropdown', title: 'D1', collectionId: '', span24: 8, props: { buttonLabel: 'Lainnya', items: [{ key: 'dup', label: 'Duplikat' }, { key: 'exp', label: 'Ekspor PDF' }] } },
                ],
              },
            ]
          ),
          sgCard(
            'sg_card_flex',
            'Flex Container',
            'flex',
            'Kontainer Flexbox untuk mengatur perataan horizontal/vertikal (between, center, start) dan wrapping.',
            'Header halaman (judul di sisi kiri, tombol CTA di sisi kanan) serta bar kontrol yang fleksibel.',
            12,
            [
              {
                id: 'sg_flex_demo',
                type: 'widget',
                widgetType: 'flex',
                title: 'Flex Between',
                collectionId: '',
                span24: 24,
                props: { direction: 'row', justify: 'between', align: 'center', wrap: true, gap: 12 },
                children: [
                  { id: 'sg_fl_t', type: 'widget', widgetType: 'typography', title: 'Flex Title', collectionId: '', span24: 12, props: { variant: 'h4', text: 'Laporan Kuartalan', subText: 'Update otomatis setiap jam' } },
                  { id: 'sg_fl_b', type: 'widget', widgetType: 'button', title: 'Flex CTA', collectionId: '', span24: 12, props: { text: 'Refresh Data', variant: 'primary', iconName: 'RefreshCw', actionType: 'show_message', actionPayload: 'Data diperbarui' } },
                ],
              },
            ]
          ),
          sgCard(
            'sg_card_grid',
            'Grid (24-Col)',
            'grid',
            'Sistem grid responsif 24 kolom (`span24`) yang otomatis menumpuk rapi pada layar mobile.',
            'Menata kartu KPI (mis. 8+8+8 atau 6+6+6+6) maupun tata letak dua kolom asimetris (16+8).',
            12,
            [
              {
                id: 'sg_grid_demo',
                type: 'widget',
                widgetType: 'grid',
                title: '24-Col Sample',
                collectionId: '',
                span24: 24,
                props: { gutter: 12, align: 'stretch' },
                children: [
                  { id: 'sg_gr_1', type: 'widget', widgetType: 'statistic', title: 'Kolom 8/24', collectionId: '', span24: 8, props: { value: 98.5, suffix: '%', trend: '+1.2%', trendDirection: 'up', precision: 1 } },
                  { id: 'sg_gr_2', type: 'widget', widgetType: 'statistic', title: 'Kolom 8/24', collectionId: '', span24: 8, props: { value: 412, suffix: ' req', trend: '+14', trendDirection: 'up', precision: 0 } },
                  { id: 'sg_gr_3', type: 'widget', widgetType: 'statistic', title: 'Kolom 8/24', collectionId: '', span24: 8, props: { value: 18, suffix: ' ms', trend: '-3ms', trendDirection: 'up', precision: 0 } },
                ],
              },
            ]
          ),
          sgCard(
            'sg_card_masonry',
            'Masonry',
            'masonry',
            'Tata letak kolom bertingkat seperti Pinterest untuk kartu dengan tinggi konten berbeda-beda.',
            'Galeri insight analitik, papan catatan, atau kartu metrik dengan isi panjang pendek yang beragam.',
            24,
            [
              {
                id: 'sg_masonry_demo',
                type: 'widget',
                widgetType: 'masonry',
                title: 'Masonry Showcase',
                collectionId: '',
                span24: 24,
                props: { columns: 3, gap: 16 },
                children: [
                  {
                    id: 'sg_ms_1',
                    type: 'widget',
                    widgetType: 'card',
                    title: 'Kartu Pendek',
                    collectionId: '',
                    span24: 24,
                    props: { subtitle: 'Ringkas', bordered: true },
                    children: [{ id: 'sg_ms_1_st', type: 'widget', widgetType: 'statistic', title: 'Active Users', collectionId: '', span24: 24, props: { value: 1240, trend: '+8%', trendDirection: 'up' } }],
                  },
                  {
                    id: 'sg_ms_2',
                    type: 'widget',
                    widgetType: 'card',
                    title: 'Kartu Menengah',
                    collectionId: '',
                    span24: 24,
                    props: { subtitle: 'Dengan Timeline', bordered: true },
                    children: [
                      {
                        id: 'sg_ms_2_tl',
                        type: 'widget',
                        widgetType: 'timeline',
                        title: 'Log',
                        collectionId: '',
                        span24: 24,
                        props: {
                          items: [
                            { time: '10:00', title: 'Deploy v2.4', detail: 'Produksi stabil', tone: 'emerald' },
                            { time: '10:15', title: 'Audit Passed', detail: 'Zero error', tone: 'blue' },
                          ],
                        },
                      },
                    ],
                  },
                  {
                    id: 'sg_ms_3',
                    type: 'widget',
                    widgetType: 'card',
                    title: 'Kartu Progres',
                    collectionId: '',
                    span24: 24,
                    props: { subtitle: 'Target Q4', bordered: true },
                    children: [{ id: 'sg_ms_3_pr', type: 'widget', widgetType: 'progress', title: 'Adopsi', collectionId: '', span24: 24, props: { variant: 'line', percent: 84, status: 'success', label: 'Design System Adoption' } }],
                  },
                ],
              },
            ]
          ),
          sgCard(
            'sg_card_splitter',
            'Splitter',
            'splitter',
            'Dua panel bersebelahan yang pembatasnya bisa digeser (drag) secara horizontal atau vertikal.',
            'Tampilan Master-Detail: tabel daftar di kiri dan form edit atau pratinjau dokumen di panel kanan.',
            24,
            [
              {
                id: 'sg_splitter_demo',
                type: 'widget',
                widgetType: 'splitter',
                title: 'Resizable Master-Detail',
                collectionId: '',
                span24: 24,
                props: { orientation: 'horizontal', initialSplitPct: 45, minHeight: 220 },
                slots: {
                  pane1: [
                    {
                      id: 'sg_spl_l',
                      type: 'widget',
                      widgetType: 'list',
                      title: 'Panel Kiri (Master)',
                      collectionId: '',
                      span24: 24,
                      props: {
                        items: [
                          { title: 'Dokumen Kontrak #A1', description: 'Geser garis pemisah di tengah untuk memperlebar panel', meta: 'Aktif' },
                          { title: 'Dokumen Kontrak #A2', description: 'Cocok untuk memilih item lalu melihat detail di kanan', meta: 'Review' },
                        ],
                      },
                    },
                  ],
                  pane2: [
                    {
                      id: 'sg_spl_r',
                      type: 'widget',
                      widgetType: 'descriptions',
                      title: 'Panel Kanan (Detail)',
                      collectionId: '',
                      span24: 24,
                      props: {
                        bordered: true,
                        columns: 2,
                        items: [
                          { label: 'Kode', value: 'DOC-A1' },
                          { label: 'Status', value: 'Terverifikasi' },
                          { label: 'Owner', value: 'Legal Ops' },
                          { label: 'Pembaruan', value: 'Hari ini' },
                        ],
                      },
                    },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_layout_shell',
            'Layout Shell',
            'layout',
            'Kerangka halaman aplikasi utuh yang memiliki slot Header, Sider, Content, dan Footer.',
            'Portal khusus atau workspace terisolasi dengan menu samping lokal, header status, dan pagination di footer.',
            24,
            [
              {
                id: 'sg_layout_demo',
                type: 'widget',
                widgetType: 'layout',
                title: 'Portal Layout Shell',
                collectionId: '',
                span24: 24,
                props: { showHeader: true, showSider: true, showFooter: true, siderWidth: 200 },
                slots: {
                  header: [
                    { id: 'sg_ly_ico', type: 'widget', widgetType: 'icon', title: 'Brand', collectionId: '', span24: 8, props: { iconName: 'Layers', size: 20, color: '#60a5fa', label: 'Header Portal', withFrame: false } },
                    { id: 'sg_ly_bdg', type: 'widget', widgetType: 'badge', title: 'Status', collectionId: '', span24: 16, props: { label: 'Antrean', count: 5, status: 'processing', statusText: 'Live System' } },
                  ],
                  sider: [
                    {
                      id: 'sg_ly_anc',
                      type: 'widget',
                      widgetType: 'anchor',
                      title: 'Sider Menu',
                      collectionId: '',
                      span24: 24,
                      props: {
                        direction: 'vertical',
                        items: [
                          { key: 's1', title: 'Ringkasan', href: '#top' },
                          { key: 's2', title: 'Detail Data', href: '#middle' },
                        ],
                      },
                    },
                  ],
                  content: [
                    { id: 'sg_ly_res', type: 'widget', widgetType: 'result', title: 'Content Slot', collectionId: '', span24: 24, props: { status: 'info', heading: 'Area Konten Utama (Content Slot)', subTitle: 'Menampung grid 24 kolom untuk form, chart, dan tabel.', primaryAction: 'Aksi Contoh' } },
                  ],
                  footer: [
                    { id: 'sg_ly_pag', type: 'widget', widgetType: 'pagination', title: 'Footer Pager', collectionId: '', span24: 24, props: { total: 40, pageSize: 10, showSizeChanger: false, showQuickJumper: false } },
                  ],
                },
              },
            ]
          ),
        ],
      },
      {
        id: 'sg_page_navigation',
        title: '3. Navigation',
        icon: 'Compass',
        description: '7 komponen navigasi untuk memandu perpindahan antar halaman, seksi, tab, maupun langkah wizard.',
        blocks: [
          sgCard(
            'sg_card_breadcrumb',
            'Breadcrumb',
            'breadcrumb',
            'Jejak navigasi hierarkis yang dapat diklik untuk kembali ke level sebelumnya.',
            'Halaman detail bertingkat (mis. Workspace / Pengadaan / Detail PO) agar user tahu posisi halamannya.',
            12,
            [
              {
                id: 'sg_bc_demo',
                type: 'widget',
                widgetType: 'breadcrumb',
                title: 'Breadcrumb Trail',
                collectionId: '',
                span24: 24,
                props: {
                  separator: '/',
                  items: [
                    { label: 'Style Guide' },
                    { label: 'Navigation' },
                    { label: 'Breadcrumb Example' },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_dropdown',
            'Dropdown',
            'dropdown',
            'Menu daftar aksi kontekstual yang muncul saat diklik atau di-hover.',
            'Menyembunyikan aksi sekunder (Ekspor, Duplikat, Arsip) agar toolbar tetap ringkas dan tidak penuh tombol.',
            12,
            [
              {
                id: 'sg_dd_demo',
                type: 'widget',
                widgetType: 'dropdown',
                title: 'Action Menu',
                collectionId: '',
                span24: 24,
                props: {
                  buttonLabel: 'Menu Aksi Lainnya',
                  trigger: 'click',
                  items: [
                    { key: 'exp', label: 'Ekspor ke CSV' },
                    { key: 'dup', label: 'Duplikat Record' },
                    { key: 'del', label: 'Arsipkan Item', danger: true },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_menu',
            'Menu',
            'menu',
            'Navigasi bar horizontal atau vertikal yang bisa berdiri sendiri atau otomatis sinkron dengan daftar halaman.',
            'Sub-navigasi di bagian atas modul (Overview / Analitik / Pengaturan) atau menu navigasi dalam Layout Shell.',
            12,
            [
              {
                id: 'sg_menu_demo',
                type: 'widget',
                widgetType: 'menu',
                title: 'Horizontal Menu',
                collectionId: '',
                span24: 24,
                props: {
                  mode: 'horizontal',
                  syncWithPages: false,
                  items: [
                    { key: 'm1', label: 'Ringkasan', iconName: 'Home' },
                    { key: 'm2', label: 'Analitik', iconName: 'BarChart3' },
                    { key: 'm3', label: 'Persetujuan', iconName: 'CheckSquare' },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_anchor',
            'Anchor',
            'anchor',
            'Daftar tautan gulir cepat untuk melompat ke bagian tertentu di halaman panjang.',
            'Halaman dokumentasi SOP, formulir audit panjang, atau ringkasan laporan tahunan.',
            12,
            [
              {
                id: 'sg_anchor_demo',
                type: 'widget',
                widgetType: 'anchor',
                title: 'Section Links',
                collectionId: '',
                span24: 24,
                props: {
                  direction: 'vertical',
                  items: [
                    { key: 'a1', title: '1. Ringkasan Eksekutif', href: '#top' },
                    { key: 'a2', title: '2. Data Operasional', href: '#middle' },
                    { key: 'a3', title: '3. Lampiran Audit', href: '#bottom' },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_pagination',
            'Pagination',
            'pagination',
            'Kontrol pindah halaman dataset lengkap dengan pengubah jumlah baris dan Quick Jumper.',
            'Katalog produk, daftar log audit ribuan baris, atau direktori anggota berukuran besar.',
            24,
            [
              {
                id: 'sg_pag_demo',
                type: 'widget',
                widgetType: 'pagination',
                title: 'Dataset Pager',
                collectionId: '',
                span24: 24,
                props: { total: 240, pageSize: 10, showSizeChanger: true, showQuickJumper: true },
              },
            ]
          ),
          sgCard(
            'sg_card_steps',
            'Steps',
            'steps',
            'Indikator progres tahapan berurutan yang dapat diklik untuk simulasi atau navigasi wizard.',
            'Pelacak status persetujuan (Draft -> Review -> Approved -> Settled) dan alur pengisian wizard bertahap.',
            24,
            [
              {
                id: 'sg_steps_demo',
                type: 'widget',
                widgetType: 'steps',
                title: 'Alur Persetujuan',
                collectionId: '',
                span24: 24,
                props: {
                  direction: 'horizontal',
                  current: 1,
                  items: [
                    { title: 'Draft Pengajuan', description: 'Isi rincian kebutuhan' },
                    { title: 'Review Manajer', description: 'Pengecekan ACL & anggaran' },
                    { title: 'Otorisasi Finance', description: 'Verifikasi faktur' },
                    { title: 'Selesai', description: 'Dana dicairkan' },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_tabs',
            'Tabs',
            'tabs',
            'Kontainer tab yang dapat beralih konten dan menampung child widgets di setiap tab.',
            'Mengelompokkan informasi terkait (Detail Umum, Grafik Metrik, Riwayat Log) di satu halaman tanpa scroll berlebihan.',
            24,
            [
              {
                id: 'sg_tabs_demo',
                type: 'widget',
                widgetType: 'tabs',
                title: 'Tabbed Container',
                collectionId: '',
                span24: 24,
                props: {
                  variant: 'card',
                  tabs: [
                    { key: 'tab_1', label: 'Detail Umum' },
                    { key: 'tab_2', label: 'Metrik Singkat' },
                    { key: 'tab_3', label: 'Riwayat Aktivitas' },
                  ],
                },
                slots: {
                  tab_1: [
                    { id: 'sg_tb1_d', type: 'widget', widgetType: 'descriptions', title: 'Ringkasan', collectionId: '', span24: 24, props: { bordered: true, columns: 2, items: [{ label: 'Modul', value: 'CoreGrid Tabs' }, { label: 'Mode', value: 'Card Variant' }] } },
                  ],
                  tab_2: [
                    { id: 'sg_tb2_s', type: 'widget', widgetType: 'statistic', title: 'Performa Tab', collectionId: '', span24: 24, props: { value: 99.2, suffix: '%', trend: '+0.4%', trendDirection: 'up', precision: 1 } },
                  ],
                  tab_3: [
                    { id: 'sg_tb3_t', type: 'widget', widgetType: 'timeline', title: 'Log', collectionId: '', span24: 24, props: { items: [{ time: '09:00', title: 'Tab Dibuat', detail: 'Siap diisi widget anak', tone: 'blue' }] } },
                  ],
                },
              },
            ]
          ),
        ],
      },
      {
        id: 'sg_page_entry_basic',
        title: '4. Data Entry (Basic)',
        icon: 'FileText',
        description: '10 widget input & pemilih standar untuk menangkap teks, angka, pilihan, tanggal, waktu, dan warna.',
        blocks: [
          sgCard(
            'sg_card_input',
            'Input (Text, Search, OTP, Textarea)',
            'input',
            'Input teks serbaguna yang mendukung mode teks biasa, pencarian, kata sandi, kode OTP, hingga paragraf panjang.',
            'Nomor referensi, kotak pencarian tabel, verifikasi PIN/OTP 6 digit, dan kolom catatan/alasan penolakan.',
            12,
            [
              { id: 'sg_in_1', type: 'widget', widgetType: 'input', title: 'Text Input', collectionId: '', span24: 12, props: { label: 'Mode Text', inputMode: 'text', placeholder: 'Masukkan kode...' } },
              { id: 'sg_in_2', type: 'widget', widgetType: 'input', title: 'Search Input', collectionId: '', span24: 12, props: { label: 'Mode Search', inputMode: 'search', placeholder: 'Cari data...' } },
              { id: 'sg_in_3', type: 'widget', widgetType: 'input', title: 'OTP Input', collectionId: '', span24: 12, props: { label: 'Mode OTP (PIN)', inputMode: 'otp', otpLength: 6 } },
              { id: 'sg_in_4', type: 'widget', widgetType: 'input', title: 'Textarea Input', collectionId: '', span24: 12, props: { label: 'Mode Textarea', inputMode: 'textarea', placeholder: 'Catatan tambahan...' } },
            ]
          ),
          sgCard(
            'sg_card_input_number',
            'InputNumber',
            'input_number',
            'Input angka khusus dengan tombol stepper (+/-), batas min/max, serta awalan/akhiran satuan.',
            'Kuantitas barang, nominal anggaran mata uang ($ / Rp), nilai SLA, atau batas stok minimum.',
            12,
            [
              {
                id: 'sg_num_demo',
                type: 'widget',
                widgetType: 'input_number',
                title: 'Nominal Anggaran',
                collectionId: '',
                span24: 24,
                props: { label: 'Estimasi Biaya ($)', min: 100, max: 100000, step: 50, defaultValue: 2500, prefix: '$', suffix: 'USD' },
              },
            ]
          ),
          sgCard(
            'sg_card_autocomplete',
            'AutoComplete',
            'autocomplete',
            'Kotak ketik yang langsung memfilter daftar saran teks yang relevan saat pengguna mengetik.',
            'Pencarian cepat nama vendor, akun korporat, atau kode SKU yang daftarnya sering diulang.',
            12,
            [
              {
                id: 'sg_auto_demo',
                type: 'widget',
                widgetType: 'autocomplete',
                title: 'Cari Vendor',
                collectionId: '',
                span24: 24,
                props: {
                  label: 'Nama Vendor / Partner',
                  placeholder: 'Ketik mis. "Apex" atau "Global"...',
                  options: ['Apex Cloud Infrastructure', 'Global Logistics Corp', 'Nordic Hardware AB', 'Vertex Security Labs'],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_select',
            'Select',
            'select',
            'Dropdown pilihan tunggal maupun multi-pilihan dengan fitur pencarian opsi di dalamnya.',
            'Memilih kategori, departemen, status, atau relasi tabel ketika jumlah pilihannya cukup banyak (> 5 opsi).',
            12,
            [
              {
                id: 'sg_sel_demo',
                type: 'widget',
                widgetType: 'select',
                title: 'Cost Center',
                collectionId: '',
                span24: 24,
                props: {
                  label: 'Pilih Cost Center',
                  multiple: false,
                  searchable: true,
                  placeholder: 'Pilih salah satu...',
                  options: ['IT Infrastructure', 'Cloud Operations', 'Supply Chain', 'Finance & Tax', 'People Ops'],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_radio',
            'Radio',
            'radio',
            'Pilihan tunggal yang langsung menampilkan semua opsi dalam bentuk tombol segmented atau radio.',
            'Pilihan singkat (2–4 opsi) yang perlu langsung terlihat semua oleh user, seperti Tingkat Urgensi atau Metode Kirim.',
            12,
            [
              {
                id: 'sg_radio_demo',
                type: 'widget',
                widgetType: 'radio',
                title: 'Prioritas',
                collectionId: '',
                span24: 24,
                props: { label: 'Tingkat Prioritas', optionStyle: 'button', options: ['Normal', 'Urgent', 'Emergency'], defaultValue: 'Urgent' },
              },
            ]
          ),
          sgCard(
            'sg_card_checkbox',
            'Checkbox',
            'checkbox',
            'Grup kotak centang multi-pilihan dengan dukungan otomatis tombol "Select All".',
            'Daftar verifikasi kepatuhan (checklist syarat dokumen, izin fitur, atau inspeksi lapangan).',
            12,
            [
              {
                id: 'sg_chk_demo',
                type: 'widget',
                widgetType: 'checkbox',
                title: 'Checklist Kepatuhan',
                collectionId: '',
                span24: 24,
                props: {
                  label: 'Syarat Verifikasi',
                  showSelectAll: true,
                  direction: 'vertical',
                  options: ['Faktur Pajak Valid', 'Tanda Tangan Manajer', 'Bukti Terima Barang'],
                  defaultChecked: ['Faktur Pajak Valid', 'Tanda Tangan Manajer'],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_switch',
            'Switch',
            'switch',
            'Saklar on/off biner dengan label status aktif/nonaktif yang jelas.',
            'Mengaktifkan aturan otomatis, mode pemeliharaan, persetujuan ganda, atau status aktif perangkat.',
            12,
            [
              {
                id: 'sg_sw_demo',
                type: 'widget',
                widgetType: 'switch',
                title: 'Saklar Otomatis',
                collectionId: '',
                span24: 24,
                props: { label: 'Aktifkan Persetujuan Otomatis', checkedLabel: 'ON', uncheckedLabel: 'OFF', defaultChecked: true },
              },
            ]
          ),
          sgCard(
            'sg_card_color_picker',
            'ColorPicker',
            'color_picker',
            'Pemilih kode warna hex lengkap dengan palet preset dan pratinjau langsung.',
            'Menandai level risiko/status, kategori label kalender, atau kustomisasi aksen tema.',
            12,
            [
              {
                id: 'sg_cp_demo',
                type: 'widget',
                widgetType: 'color_picker',
                title: 'Warna Kategori',
                collectionId: '',
                span24: 24,
                props: { label: 'Pilih Warna Penanda', defaultColor: '#2563eb', presets: ['#2563eb', '#0f766e', '#d97706', '#dc2626', '#7c3aed'] },
              },
            ]
          ),
          sgCard(
            'sg_card_date_picker',
            'DatePicker',
            'date_picker',
            'Pemilih kalender untuk tanggal tunggal maupun rentang tanggal mulai–selesai (date range).',
            'Jadwal pengiriman barang, tanggal jatuh tempo faktur, atau filter rentang tanggal laporan.',
            12,
            [
              {
                id: 'sg_dp_demo',
                type: 'widget',
                widgetType: 'date_picker',
                title: 'Rentang Tanggal',
                collectionId: '',
                span24: 24,
                props: { label: 'Periode Jadwal (Range)', pickerMode: 'range', placeholder: 'Pilih tanggal mulai & selesai...' },
              },
            ]
          ),
          sgCard(
            'sg_card_time_picker',
            'TimePicker',
            'time_picker',
            'Pemilih jam operasional (format 24 jam atau 12 jam) atau rentang waktu.',
            'Jam batas cutoff pengiriman harian, jadwal shift jaga, atau waktu kejadian insiden.',
            12,
            [
              {
                id: 'sg_tp_demo',
                type: 'widget',
                widgetType: 'time_picker',
                title: 'Jam Cutoff',
                collectionId: '',
                span24: 24,
                props: { label: 'Batas Jam Operasional', isRange: false, use12Hours: false, defaultTime: '17:00' },
              },
            ]
          ),
        ],
      },
      {
        id: 'sg_page_entry_advanced',
        title: '5. Data Entry (Advanced)',
        icon: 'Sliders',
        description: '7 widget input lanjutan (hierarki, rentang, rating, upload, transfer, mentions) + Composable Form Container.',
        blocks: [
          sgCard(
            'sg_card_slider',
            'Slider',
            'slider',
            'Penggeser nilai tunggal maupun rentang min–maks secara visual.',
            'Mengatur persentase kapasitas, target diskon, atau rentang nilai ambang batas (threshold).',
            12,
            [
              {
                id: 'sg_sl_demo',
                type: 'widget',
                widgetType: 'slider',
                title: 'Batas Diskon (%)',
                collectionId: '',
                span24: 24,
                props: { label: 'Target Kapasitas (%)', min: 0, max: 100, step: 5, range: false, defaultValue: 70, unit: '%' },
              },
            ]
          ),
          sgCard(
            'sg_card_rate',
            'Rate',
            'rate',
            'Kontrol penilaian bintang atau hati yang mendukung skor setengah (half-star).',
            'Survei kepuasan pelanggan (CSAT), evaluasi performa vendor, atau penilaian skor kualitas audit.',
            12,
            [
              {
                id: 'sg_rt_demo',
                type: 'widget',
                widgetType: 'rate',
                title: 'Skor Kualitas',
                collectionId: '',
                span24: 24,
                props: { label: 'Penilaian Layanan Vendor', count: 5, defaultValue: 4.5, allowHalf: true, iconKind: 'star' },
              },
            ]
          ),
          sgCard(
            'sg_card_cascader',
            'Cascader',
            'cascader',
            'Dropdown pilihan berjenjang multi-level dari kategori induk hingga sub-item.',
            'Struktur organisasi (Divisi > Departemen > Tim), kategori barang bertingkat, atau lokasi Provinsi > Kota.',
            12,
            [
              {
                id: 'sg_cas_demo',
                type: 'widget',
                widgetType: 'cascader',
                title: 'Lokasi & Unit',
                collectionId: '',
                span24: 24,
                props: {
                  label: 'Jalur Hierarki Unit',
                  bindOrgGroups: false,
                  placeholder: 'Pilih divisi / sub-unit...',
                  options: [
                    {
                      value: 'ops',
                      label: 'Operasional',
                      children: [
                        { value: 'wh', label: 'Gudang Pusat', children: [{ value: 'cold', label: 'Zona Cold-Chain' }, { value: 'dry', label: 'Zona Reguler' }] },
                        { value: 'fleet', label: 'Armada Kirim' },
                      ],
                    },
                    {
                      value: 'tech',
                      label: 'Teknologi',
                      children: [{ value: 'infra', label: 'Cloud Infra' }],
                    },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_tree_select',
            'TreeSelect',
            'tree_select',
            'Dropdown dengan struktur pohon yang dapat dibuka-tutup langsung (terhubung ke Org Groups).',
            'Memilih unit kerja target, folder arsip bertingkat, atau pusat biaya dengan banyak cabang.',
            12,
            [
              {
                id: 'sg_ts_demo',
                type: 'widget',
                widgetType: 'tree_select',
                title: 'Pilih Unit Kerja',
                collectionId: '',
                span24: 24,
                props: { label: 'Departemen Organisasi', bindOrgGroups: true, placeholder: 'Pilih cabang unit...' },
              },
            ]
          ),
          sgCard(
            'sg_card_mentions',
            'Mentions',
            'mentions',
            'Area komentar yang otomatis memunculkan daftar @username anggota organisasi saat mengetik "@".',
            'Kolaborasi catatan approval, eskalasi kendala tim, dan diskusi review tugas.',
            12,
            [
              {
                id: 'sg_mnt_demo',
                type: 'widget',
                widgetType: 'mentions',
                title: 'Komentar Kolaborasi',
                collectionId: '',
                span24: 24,
                props: {
                  label: 'Catatan Eskalasi (@mention)',
                  placeholder: 'Ketik @ untuk menandai anggota tim...',
                  bindOrgMembers: true,
                  suggestions: ['elena.vance', 'marcus.chen', 'siti.rahma', 'finance.lead'],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_upload',
            'Upload',
            'upload',
            'Area drag-and-drop dan pemilih file dengan daftar lampiran pratinjau lokal.',
            'Unggah lampiran faktur PDF, foto bukti inspeksi lapangan, atau berkas spreadsheet CSV.',
            12,
            [
              {
                id: 'sg_upl_demo',
                type: 'widget',
                widgetType: 'upload',
                title: 'Lampiran Berkas',
                collectionId: '',
                span24: 24,
                props: {
                  label: 'Unggah Dokumen Pendukung (PDF, PNG, CSV)',
                  multiple: true,
                  accept: '.pdf,.png,.jpg,.csv',
                  hint: 'Klik atau seret berkas ke area ini untuk melampirkan.',
                },
              },
            ]
          ),
          sgCard(
            'sg_card_transfer',
            'Transfer',
            'transfer',
            'Kotak dua kolom (Available <-> Assigned) dengan pencarian untuk memindahkan banyak item.',
            'Menugaskan hak akses role, memilih anggota tim proyek, atau alokasi fitur secara massal.',
            12,
            [
              {
                id: 'sg_trf_demo',
                type: 'widget',
                widgetType: 'transfer',
                title: 'Penugasan Akses',
                collectionId: '',
                span24: 24,
                props: {
                  sourceTitle: 'Izin Tersedia',
                  targetTitle: 'Izin Diberikan',
                  items: [
                    { key: 'read', label: 'Lihat Data' },
                    { key: 'create', label: 'Buat Pengajuan' },
                    { key: 'approve', label: 'Approve > $10k' },
                    { key: 'export', label: 'Ekspor Laporan' },
                  ],
                  initialTargetKeys: ['read', 'create'],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_form_container',
            'Composable Form Container',
            'form (container)',
            'Mode container pada Form yang membolehkan penyusunan widget input kustom sesuka hati di dalamnya.',
            'Formulir khusus non-standar yang memadukan berbagai picker (Input, Slider, Switch) dengan satu tombol Submit.',
            12,
            [
              {
                id: 'sg_frm_cnt_demo',
                type: 'widget',
                widgetType: 'form',
                title: 'Custom Form Container',
                collectionId: '',
                span24: 24,
                props: { mode: 'container', layout: 'vertical', submitLabel: 'Kirim Form Kustom', showReset: true },
                children: [
                  { id: 'sg_fc_1', type: 'widget', widgetType: 'input', title: 'Nama Pengaju', collectionId: '', span24: 24, props: { label: 'Nama Lengkap', inputMode: 'text', placeholder: 'Mis. Budi Santoso' } },
                  { id: 'sg_fc_2', type: 'widget', widgetType: 'switch', title: 'Urgent', collectionId: '', span24: 24, props: { label: 'Tandai Prioritas Tinggi', defaultChecked: false } },
                ],
              },
            ]
          ),
        ],
      },
      {
        id: 'sg_page_display_media',
        title: '6. Data Display & Lists',
        icon: 'Box',
        description: '12 widget untuk menampilkan identitas pengguna, statistik, daftar aktivitas, kalender, gambar, dan QR.',
        blocks: [
          sgCard(
            'sg_card_avatar',
            'Avatar (Single & Group)',
            'avatar',
            'Menampilkan inisial/foto pengguna dengan titik status online, atau tumpukan grup tim.',
            'Kartu profil penanggung jawab tugas, daftar approver, atau tim pelaksana proyek.',
            12,
            [
              {
                id: 'sg_av_1',
                type: 'widget',
                widgetType: 'avatar',
                title: 'Single Avatar',
                collectionId: '',
                span24: 12,
                props: { mode: 'single', name: 'Siti Rahma', role: 'Finance Lead', shape: 'circle', status: 'online' },
              },
              {
                id: 'sg_av_2',
                type: 'widget',
                widgetType: 'avatar',
                title: 'Team Group',
                collectionId: '',
                span24: 12,
                props: { mode: 'group', shape: 'circle', groupMembers: ['Siti R.', 'Alex C.', 'Budi S.', 'Maya K.', 'Rizal P.'] },
              },
            ]
          ),
          sgCard(
            'sg_card_badge',
            'Badge',
            'badge',
            'Lencana angka penghitung notifikasi, titik indikator status, atau status koneksi berdenyut.',
            'Menampilkan jumlah antrean approval tertunda, status sinkronisasi real-time, atau jumlah pesan masuk.',
            12,
            [
              {
                id: 'sg_bdg_demo',
                type: 'widget',
                widgetType: 'badge',
                title: 'Antrean Approval',
                collectionId: '',
                span24: 24,
                props: { label: 'Menunggu Persetujuan', count: 12, overflowCount: 99, dot: false, status: 'processing', statusText: 'Live Sync Active' },
              },
            ]
          ),
          sgCard(
            'sg_card_tag',
            'Tag',
            'tag',
            'Label berwarna interaktif yang mendukung penambahan maupun penghapusan tag secara langsung.',
            'Menandai kategori produk, label status kepatuhan (ISO Verified), atau filter aktif di atas daftar.',
            12,
            [
              {
                id: 'sg_tag_demo',
                type: 'widget',
                widgetType: 'tag',
                title: 'Label Kategori',
                collectionId: '',
                span24: 24,
                props: {
                  closable: true,
                  editable: true,
                  tags: [
                    { text: 'Production Ready', tone: 'emerald' },
                    { text: 'UI Kit v2', tone: 'blue' },
                    { text: 'Review SLA', tone: 'amber' },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_statistic',
            'Statistic',
            'statistic',
            'Kartu angka metrik utama lengkap dengan prefix/suffix, presisi desimal, dan panah tren naik/turun.',
            'Menampilkan KPI statis maupun terhubung ke data seperti Konversi Checkout, Omzet Harian, atau Tingkat SLA.',
            12,
            [
              {
                id: 'sg_stat_demo',
                type: 'widget',
                widgetType: 'statistic',
                title: 'Tingkat Kepatuhan SLA',
                collectionId: '',
                span24: 24,
                props: { value: 96.4, suffix: '%', trend: '+3.1%', trendDirection: 'up', precision: 1 },
              },
            ]
          ),
          sgCard(
            'sg_card_descriptions',
            'Descriptions',
            'descriptions',
            'Matriks pasangan Label–Nilai yang rapi (statis maupun otomatis membaca record terbaru Collection).',
            'Halaman detail profil aset, spesifikasi pesanan, ringkasan kontrak, atau metadata dokumen.',
            12,
            [
              {
                id: 'sg_desc_demo',
                type: 'widget',
                widgetType: 'descriptions',
                title: 'Detail Spesifikasi',
                collectionId: '',
                span24: 24,
                props: {
                  bordered: true,
                  columns: 2,
                  items: [
                    { label: 'No. Referensi', value: 'PO-2026-0842' },
                    { label: 'Departemen', value: 'Cloud Infra' },
                    { label: 'Penanggung Jawab', value: 'Elena Vance' },
                    { label: 'Termin Bayar', value: 'Net 30 · USD' },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_list',
            'List',
            'list',
            'Daftar item terstruktur dengan avatar inisial, judul, deskripsi, dan label meta di sisi kanan.',
            'Umpan aktivitas terbaru, daftar tugas singkat, atau ringkasan notifikasi sistem.',
            12,
            [
              {
                id: 'sg_list_demo',
                type: 'widget',
                widgetType: 'list',
                title: 'Aktivitas Terbaru',
                collectionId: '',
                span24: 24,
                props: {
                  items: [
                    { title: 'PO-1042 Disetujui', description: 'Disahkan oleh Finance Lead · $14,200', meta: '2m lalu' },
                    { title: 'Sinkronisasi Vendor', description: 'Sertifikat kepatuhan diperbarui', meta: '18m lalu' },
                    { title: 'Alert Sensor Cold-Chain', description: 'Suhu hub #3 kembali normal', meta: '1j lalu' },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_timeline',
            'Timeline',
            'timeline',
            'Linimasa kronologis kejadian dari atas ke bawah (bisa langsung membaca Flow Execution Logs).',
            'Riwayat proses approval, pelacakan status pengiriman logistik, atau audit log eksekusi alur otomatis.',
            12,
            [
              {
                id: 'sg_tl_demo',
                type: 'widget',
                widgetType: 'timeline',
                title: 'Linimasa Audit',
                collectionId: '',
                span24: 24,
                props: {
                  bindFlowLogs: false,
                  items: [
                    { time: '09:15', title: 'Pengajuan Dibuat', detail: 'Dikirim oleh Staf Pengadaan', tone: 'blue' },
                    { time: '09:18', title: 'Rule Matrix Dievaluasi', detail: 'Lolos batas CapEx otomatis', tone: 'indigo' },
                    { time: '09:42', title: 'Disetujui Finance', detail: 'Tercatat di log audit', tone: 'emerald' },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_calendar',
            'Calendar',
            'calendar',
            'Kalender bulanan interaktif dengan titik penanda acara berwarna dan detail jadwal per tanggal.',
            'Jadwal audit aset, tanggal jatuh tempo proyek, jadwal praktik klinik, atau kalender akademik.',
            12,
            [
              {
                id: 'sg_cal_demo',
                type: 'widget',
                widgetType: 'calendar',
                title: 'Kalender Jadwal',
                collectionId: '',
                span24: 24,
                props: {
                  events: [
                    { day: 5, title: 'Audit Vendor Q4', tone: 'blue' },
                    { day: 14, title: 'Cutoff Invoice', tone: 'amber' },
                    { day: 22, title: 'Tutup Buku Bulanan', tone: 'emerald' },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_image',
            'Image',
            'image',
            'Pratinjau gambar atau blueprint lengkap dengan fitur Lightbox zoom in/out dan rotasi.',
            'Foto produk katalog, bukti inspeksi aset lapangan, atau diagram arsitektur yang perlu diperbesar.',
            12,
            [
              {
                id: 'sg_img_demo',
                type: 'widget',
                widgetType: 'image',
                title: 'Pratinjau Visual',
                collectionId: '',
                span24: 24,
                props: { preset: 'styleguide', caption: 'Klik tombol Preview untuk membuka modal zoom & rotasi', src: '', aspectRatio: '16:9', previewable: true },
              },
            ]
          ),
          sgCard(
            'sg_card_qrcode',
            'QRCode',
            'qrcode',
            'Generator QR Code SVG tajam secara deterministik dari teks, ID aset, atau tautan.',
            'Label inventaris aset opname, tiket check-in tamu hotel/event, dan kode verifikasi cepat mobile.',
            12,
            [
              {
                id: 'sg_qr_demo',
                type: 'widget',
                widgetType: 'qrcode',
                title: 'QR Aset / Tiket',
                collectionId: '',
                span24: 24,
                props: { value: 'COREGRID://STYLE-GUIDE/2026', size: 120, fgColor: '#0f172a', status: 'active', caption: 'Scan QR untuk membuka ID record' },
              },
            ]
          ),
          sgCard(
            'sg_card_segmented',
            'Segmented',
            'segmented',
            'Kontrol pemilih segmen geser yang ringkas untuk mengganti cakupan atau mode tampilan.',
            'Filter periode cepat (Harian / Mingguan / Bulanan) atau peralihan tampilan ringkas di atas chart.',
            12,
            [
              {
                id: 'sg_seg_demo',
                type: 'widget',
                widgetType: 'segmented',
                title: 'Filter Periode',
                collectionId: '',
                span24: 24,
                props: { options: ['Harian', 'Mingguan', 'Bulanan', 'Kuartalan'], defaultValue: 'Mingguan', block: false },
              },
            ]
          ),
          sgCard(
            'sg_card_empty',
            'Empty',
            'empty',
            'Ilustrasi keadaan kosong yang rapi disertai pesan informatif dan tombol aksi opsional.',
            'Saat tabel/antrean belum memiliki data, hasil pencarian kosong, atau antrean insiden sudah nol.',
            12,
            [
              {
                id: 'sg_empty_demo',
                type: 'widget',
                widgetType: 'empty',
                title: 'Status Kosong',
                collectionId: '',
                span24: 24,
                props: { description: 'Belum ada item pada antrean terpilih.', ctaLabel: 'Tambah Data Baru', showCta: true },
              },
            ]
          ),
        ],
      },
      {
        id: 'sg_page_charts_helpers',
        title: '7. Charts, Trees & Helpers',
        icon: 'BarChart3',
        description: 'Visualisasi grafik (Chart, Gauge, TreeMap), struktur pohon (Tree), Tooltip, Popover, Collapse, Carousel, dan Tour.',
        blocks: [
          sgCard(
            'sg_card_chart_bar',
            'Chart (Bar / Line / Area)',
            'chart',
            'Grafik analitik SVG untuk membandingkan kategori (Bar) atau tren waktu (Line / Area).',
            'Dashboard performa penjualan per hari, tren kecepatan sprint tim, atau jumlah tiket per departemen.',
            12,
            [
              {
                id: 'sg_ch_bar',
                type: 'widget',
                widgetType: 'chart',
                title: 'Throughput Harian (Bar)',
                collectionId: '',
                span24: 24,
                props: {
                  chartType: 'bar',
                  unit: ' req',
                  series: [
                    { label: 'Sen', value: 42, color: '#2563eb' },
                    { label: 'Sel', value: 68, color: '#2563eb' },
                    { label: 'Rab', value: 54, color: '#2563eb' },
                    { label: 'Kam', value: 89, color: '#0f766e' },
                    { label: 'Jum', value: 76, color: '#2563eb' },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_chart_donut',
            'Chart (Pie & Donut Variant)',
            'chart (donut)',
            'Varian lingkaran Pie dan Donut pada widget Chart untuk menampilkan proporsi bagian dari keseluruhan.',
            'Komposisi status inventaris kamar, distribusi klaim per lini asuransi, atau pembagian kategori biaya.',
            12,
            [
              {
                id: 'sg_ch_donut',
                type: 'widget',
                widgetType: 'chart',
                title: 'Distribusi Kategori (Donut)',
                collectionId: '',
                span24: 24,
                props: {
                  chartType: 'donut',
                  unit: '%',
                  series: [
                    { label: 'Cloud Infra', value: 45, color: '#2563eb' },
                    { label: 'Supply Chain', value: 30, color: '#0f766e' },
                    { label: 'Security', value: 25, color: '#d97706' },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_gauge',
            'Gauge',
            'gauge',
            'Meteran radial SVG dengan zona warna ambang batas (kritis, peringatan, sehat).',
            'Memantau kepatuhan SLA, tingkat okupansi gudang, suhu sensor, atau beban CPU server.',
            12,
            [
              {
                id: 'sg_gauge_demo',
                type: 'widget',
                widgetType: 'gauge',
                title: 'Skor Kesehatan SLA',
                collectionId: '',
                span24: 24,
                props: { value: 86, min: 0, max: 100, unit: '%', label: 'Target >= 80%', warningThreshold: 60, goodThreshold: 80 },
              },
            ]
          ),
          sgCard(
            'sg_card_treemap',
            'TreeMap',
            'treemap',
            'Peta kotak proporsional yang menunjukkan besar kecilnya porsi nilai antar kategori.',
            'Alokasi anggaran per divisi, kontribusi omzet per kanal penjualan, atau pemakaian kapasitas storage.',
            12,
            [
              {
                id: 'sg_tm_demo',
                type: 'widget',
                widgetType: 'treemap',
                title: 'Alokasi Anggaran ($k)',
                collectionId: '',
                span24: 24,
                props: {
                  items: [
                    { label: 'Cloud Infra', value: 420, color: '#2563eb' },
                    { label: 'Supply Chain', value: 310, color: '#0f766e' },
                    { label: 'Security', value: 185, color: '#4f46e5' },
                    { label: 'Hardware', value: 140, color: '#d97706' },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_tree',
            'Tree',
            'tree',
            'Struktur pohon bercabang yang bisa dibuka-tutup dan dicentang (statis atau Org Groups).',
            'Menampilkan struktur organisasi perusahaan, daftar WBS program proyek, atau hirarki folder/izin.',
            12,
            [
              {
                id: 'sg_tree_demo',
                type: 'widget',
                widgetType: 'tree',
                title: 'Struktur Organisasi',
                collectionId: '',
                span24: 24,
                props: {
                  bindOrgGroups: false,
                  checkable: true,
                  nodes: [
                    {
                      id: 'root',
                      label: 'Perusahaan Induk',
                      children: [
                        { id: 'fin', label: 'Keuangan & Risiko', children: [{ id: 'ap', label: 'Accounts Payable' }, { id: 'aud', label: 'Audit Internal' }] },
                        { id: 'ops', label: 'Operasional', children: [{ id: 'proc', label: 'Pengadaan' }, { id: 'wh', label: 'Gudang' }] },
                      ],
                    },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_helpers',
            'Tooltip, Popover & Tour',
            'tooltip / popover / tour',
            'Tiga widget bantuan kontekstual: Tooltip (hover singkat), Popover (kartu detail), dan Tour (panduan bertahap).',
            'Menjelaskan rumus perhitungan KPI, rincian aturan kebijakan, dan onboarding pengguna baru di aplikasi.',
            12,
            [
              {
                id: 'sg_hlp_tip',
                type: 'widget',
                widgetType: 'tooltip',
                title: 'Tooltip Helper',
                collectionId: '',
                span24: 24,
                props: { label: 'Arahkan kursor: Rumus Perhitungan SLA', tooltipText: 'SLA = (Tiket Tepat Waktu / Total Tiket) × 100%', placement: 'top' },
              },
              {
                id: 'sg_hlp_pop',
                type: 'widget',
                widgetType: 'popover',
                title: 'Popover Helper',
                collectionId: '',
                span24: 24,
                props: { triggerLabel: 'Klik: Lihat Aturan Eskalasi', popoverTitle: 'Kebijakan Eskalasi Otomatis', popoverContent: 'Permintaan di atas $10,000 otomatis meminta tanda tangan Finance Director.', triggerMode: 'click' },
              },
              {
                id: 'sg_hlp_tour',
                type: 'widget',
                widgetType: 'tour',
                title: 'Guided Tour',
                collectionId: '',
                span24: 24,
                props: {
                  triggerLabel: 'Mulai Guided Tour Interaktif',
                  steps: [
                    { title: '1. Pilih Kategori di Sidebar', description: 'Tiap halaman merangkum keluarga widget yang berbeda.' },
                    { title: '2. Uji Langsung Komponen', description: 'Semua tombol, input, chart, dan modal aktif interaktif.' },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_collapse',
            'Collapse (Accordion)',
            'collapse',
            'Panel akordeon lipat-buka untuk menyembunyikan detail panjang dan dapat diisi widget anak.',
            'Daftar Tanya Jawab (FAQ), panduan SOP per langkah, atau pengaturan lanjutan yang jarang diubah.',
            12,
            [
              {
                id: 'sg_col_demo',
                type: 'widget',
                widgetType: 'collapse',
                title: 'Kebijakan & FAQ',
                collectionId: '',
                span24: 24,
                props: {
                  accordion: true,
                  panels: [
                    { key: 'panel_1', title: 'Kapan memakai Collapse?', summary: 'Gunakan saat informasi penjelas cukup panjang agar halaman utama tetap ringkas.' },
                    { key: 'panel_2', title: 'Bisa menampung widget lain?', summary: 'Ya, tiap panel memiliki slot anak untuk menampung checkbox, form, atau teks.' },
                  ],
                },
              },
            ]
          ),
          sgCard(
            'sg_card_carousel',
            'Carousel',
            'carousel',
            'Banner slide bergeser otomatis atau manual dengan indikator titik dan lencana metrik.',
            'Sorotan kampanye promosi utama, pengumuman penting perusahaan, atau ringkasan pencapaian kuartal.',
            12,
            [
              {
                id: 'sg_car_demo',
                type: 'widget',
                widgetType: 'carousel',
                title: 'Sorotan Utama',
                collectionId: '',
                span24: 24,
                props: {
                  autoplay: false,
                  slides: [
                    { title: 'Efisiensi Pengadaan Q4', subtitle: 'Otomatisasi Rule Engine memangkas waktu approval hingga 42%', accent: '#2563eb', metric: '-42% SLA' },
                    { title: 'Integrasi IoT MQTT Aktif', subtitle: 'Sensor suhu gudang terhubung langsung ke pipeline insiden', accent: '#0f766e', metric: '18ms Latency' },
                  ],
                },
              },
            ]
          ),
        ],
      },
      {
        id: 'sg_page_feedback',
        title: '8. Feedback & Overlays',
        icon: 'Bell',
        description: '11 widget umpan balik, dialog overlay, indikator loading, dan lapisan keamanan visual.',
        blocks: [
          sgCard(
            'sg_card_alert',
            'Alert',
            'alert',
            'Banner pemberitahuan kontekstual (info, success, warning, error) dengan tombol tutup opsional.',
            'Peringatan penting di bagian atas form/halaman seperti info batas waktu, maintenance, atau aturan aktif.',
            24,
            [
              {
                id: 'sg_alt_demo',
                type: 'widget',
                widgetType: 'alert',
                title: 'Info Banner',
                collectionId: '',
                span24: 24,
                props: {
                  severity: 'info',
                  message: 'Contoh Alert Info — Semua perubahan data divalidasi oleh Decision Table & Flow Engine.',
                  description: 'Tersedia variasi severity: info, success, warning, dan error.',
                  closable: true,
                  showIcon: true,
                },
              },
            ]
          ),
          sgCard(
            'sg_card_result',
            'Result',
            'result',
            'Kartu status hasil akhir operasi (Success, Info, Warning, 403, 404, 500) dengan tombol aksi utama.',
            'Layar konfirmasi setelah transaksi selesai dikirim, hasil penolakan otomatis, atau halaman error akses.',
            12,
            [
              {
                id: 'sg_res_demo',
                type: 'widget',
                widgetType: 'result',
                title: 'Konfirmasi Sukses',
                collectionId: '',
                span24: 24,
                props: {
                  status: 'success',
                  heading: 'Pengajuan Berhasil Dikirim',
                  subTitle: 'Nomor transaksi TX-90214 telah masuk ke antrean persetujuan.',
                  primaryAction: 'Lihat Status Pengajuan',
                },
              },
            ]
          ),
          sgCard(
            'sg_card_progress',
            'Progress',
            'progress',
            'Bilah atau lingkaran indikator kemajuan dengan persentase dan status warna dinamis.',
            'Menampilkan realisasi anggaran, progres kelengkapan audit aset, atau tahap unggahan.',
            12,
            [
              {
                id: 'sg_prg_1',
                type: 'widget',
                widgetType: 'progress',
                title: 'Line Progress',
                collectionId: '',
                span24: 24,
                props: { variant: 'line', percent: 76, status: 'active', showInfo: true, label: 'Realisasi Anggaran Q4' },
              },
              {
                id: 'sg_prg_2',
                type: 'widget',
                widgetType: 'progress',
                title: 'Circle Progress',
                collectionId: '',
                span24: 24,
                props: { variant: 'circle', percent: 92, status: 'success', showInfo: true, label: 'Kelengkapan Audit Dokumen' },
              },
            ]
          ),
          sgCard(
            'sg_card_modal',
            'Modal',
            'modal',
            'Jendela dialog pop-up di tengah layar yang dapat menampung widget anak (input, checkbox, dll).',
            'Konfirmasi tindakan penting, input PIN otorisasi, atau form ringkas tanpa berpindah halaman.',
            12,
            [
              {
                id: 'sg_mod_demo',
                type: 'widget',
                widgetType: 'modal',
                title: 'Dialog Otorisasi',
                collectionId: '',
                span24: 24,
                props: {
                  triggerLabel: 'Buka Contoh Modal Dialog',
                  modalTitle: 'Konfirmasi Otorisasi',
                  bodyText: 'Anda bisa menaruh input OTP atau catatan di dalam Modal ini.',
                  okText: 'Konfirmasi',
                  cancelText: 'Batal',
                },
                children: [
                  { id: 'sg_mod_in', type: 'widget', widgetType: 'input', title: 'PIN', collectionId: '', span24: 24, props: { label: 'Masukkan PIN Konfirmasi', inputMode: 'otp', otpLength: 6 } },
                ],
              },
            ]
          ),
          sgCard(
            'sg_card_drawer',
            'Drawer',
            'drawer',
            'Panel geser dari sisi layar (slide-over) yang lega untuk menampung detail atau formulir anak.',
            'Inspektor detail record, panduan SOP sampingan, atau form edit cepat sambil tetap melihat tabel.',
            12,
            [
              {
                id: 'sg_drw_demo',
                type: 'widget',
                widgetType: 'drawer',
                title: 'Panel Geser',
                collectionId: '',
                span24: 24,
                props: {
                  triggerLabel: 'Buka Contoh Drawer Panel',
                  drawerTitle: 'Detail Inspektor (Slide-Over)',
                  placement: 'right',
                  bodyText: 'Drawer cocok untuk menampilkan informasi detail vertikal tanpa menutup konteks halaman.',
                },
                children: [
                  { id: 'sg_drw_d', type: 'widget', widgetType: 'descriptions', title: 'Info', collectionId: '', span24: 24, props: { bordered: true, columns: 1, items: [{ label: 'Komponen', value: 'Drawer' }, { label: 'Posisi', value: 'Right Slide-Over' }] } },
                ],
              },
            ]
          ),
          sgCard(
            'sg_card_toasts',
            'Popconfirm, Message & Notification',
            'popconfirm / message / notification',
            'Tiga pemicu umpan balik ringan: Popconfirm (konfirmasi di tempat), Message (toast atas), dan Notification (kartu sudut).',
            'Melindungi tombol hapus agar tidak salah klik (Popconfirm) dan memberi konfirmasi aksi cepat setelah klik tombol.',
            12,
            [
              {
                id: 'sg_tst_space',
                type: 'widget',
                widgetType: 'space',
                title: 'Feedback Triggers',
                collectionId: '',
                span24: 24,
                props: { direction: 'horizontal', size: 'sm', wrap: true },
                children: [
                  { id: 'sg_popc', type: 'widget', widgetType: 'popconfirm', title: 'Popconfirm', collectionId: '', span24: 8, props: { buttonLabel: 'Tes Popconfirm', confirmTitle: 'Yakin lanjutkan aksi ini?', okText: 'Ya, Lanjut', cancelText: 'Batal', danger: true } },
                  { id: 'sg_msg', type: 'widget', widgetType: 'message', title: 'Message', collectionId: '', span24: 8, props: { buttonLabel: 'Tes Toast Message', severity: 'success', content: 'Data berhasil disinkronkan!' } },
                  { id: 'sg_ntf', type: 'widget', widgetType: 'notification', title: 'Notification', collectionId: '', span24: 8, props: { buttonLabel: 'Tes Notification', severity: 'info', notifTitle: 'Sinkronisasi Selesai', description: 'Webhook dan log audit telah diperbarui.' } },
                ],
              },
            ]
          ),
          sgCard(
            'sg_card_loading',
            'Spin & Skeleton',
            'spin / skeleton',
            'Spin menampilkan animasi putar pembungkus konten, sedangkan Skeleton menampilkan kerangka shimmer saat memuat data.',
            'Memberi tahu pengguna bahwa data API sedang diproses tanpa membuat tata letak halaman melompat.',
            12,
            [
              {
                id: 'sg_spin_demo',
                type: 'widget',
                widgetType: 'spin',
                title: 'Spin Wrapper',
                collectionId: '',
                span24: 24,
                props: { spinning: false, tip: 'Memuat data...', size: 'md' },
                children: [
                  { id: 'sg_skel_demo', type: 'widget', widgetType: 'skeleton', title: 'Skeleton Preview', collectionId: '', span24: 24, props: { loading: true, avatar: true, rows: 2, loadedText: 'Data selesai dimuat!' } },
                ],
              },
            ]
          ),
          sgCard(
            'sg_card_watermark',
            'Watermark',
            'watermark',
            'Lapisan cap air diagonal berulang yang membungkus konten sensitif di dalamnya.',
            'Melindungi laporan keuangan rahasia, kontrak internal, atau ringkasan gaji dari penyebaran sembarangan.',
            24,
            [
              {
                id: 'sg_wm_demo',
                type: 'widget',
                widgetType: 'watermark',
                title: 'Area Dilindungi Watermark',
                collectionId: '',
                span24: 24,
                props: {
                  text: 'INTERNAL CONFIDENTIAL',
                  opacity: 0.09,
                  rotate: -18,
                  bodyText: 'Konten di dalam container ini dilapisi cap air otomatis.',
                },
                children: [
                  {
                    id: 'sg_wm_desc',
                    type: 'widget',
                    widgetType: 'descriptions',
                    title: 'Ringkasan Rahasia',
                    collectionId: '',
                    span24: 24,
                    props: {
                      bordered: true,
                      columns: 3,
                      items: [
                        { label: 'Klasifikasi', value: 'Internal Only' },
                        { label: 'Anggaran Q4', value: '$450,000 USD' },
                        { label: 'Otoritas', value: 'Finance & Executive' },
                      ],
                    },
                  },
                ],
              },
            ]
          ),
        ],
      },
    ],
    decisionTables: [],
    flows: [],
    executionLogs: [],
    roles: [
      { id: 'Admin', name: 'Admin', description: 'Design System Admin', rank: 100, isSystem: true },
      { id: 'Manager', name: 'Manager', description: 'Product & UX Reviewer', rank: 70 },
      { id: 'Staff', name: 'Staff', description: 'Component Viewer', rank: 30 },
    ],
    orgGroups: [],
    positions: [],
    orgMembers: [],
    roleMappings: [],
    aclPolicies: [],
    integrationConfigs: [],
    acl: {
      Admin: {
        style_samples: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Manager: {
        style_samples: { canCreate: true, canRead: true, canUpdate: true, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
      Staff: {
        style_samples: { canCreate: true, canRead: true, canUpdate: false, canDelete: false, rowFilter: 'all', hiddenFields: [], readOnlyFields: [] },
      },
    },
  };
}

// ======================== TEMPLATE CATALOG & FACTORY ========================

export const WORKSPACE_TEMPLATES: WorkspaceTemplateMeta[] = [
  {
    id: 'style_guide',
    canonicalWorkspaceId: 'ws_style_guide_template',
    name: 'Style Guide',
    category: 'Design System',
    description:
      'Referensi interaktif seluruh 72 komponen UI CoreGrid dalam 8 halaman terstruktur lengkap dengan deskripsi fungsi & rekomendasi penggunaannya.',
    accentColor: '#2563eb',
    collectionsSummary: 'Component Samples · 72 Widgets · 8 Pages',
    pagesCount: 8,
    collectionsCount: 1,
    flowsCount: 0,
  },
  {
    id: 'iot_fleet',
    canonicalWorkspaceId: 'ws_iot_fleet_template',
    name: 'IoT Fleet Management',
    category: 'IoT & Telemetry',
    description:
      'Edge gateways, live temperature & battery rules, telemetry incident Kanban, and OTA firmware rollout manager.',
    accentColor: '#0f766e',
    collectionsSummary: 'IoT Devices · Telemetry Alerts · OTA Deployments',
    pagesCount: 3,
    collectionsCount: 3,
    flowsCount: 1,
  },
  {
    id: 'recruitment',
    canonicalWorkspaceId: 'ws_recruitment_template',
    name: 'Recruitment Management',
    category: 'HR & Talent',
    description:
      'Job requisitions, Kanban candidate hiring pipeline, auto-screening score matrix, and interview scheduling.',
    accentColor: '#4f46e5',
    collectionsSummary: 'Job Requisitions · Candidates · Interview Schedule',
    pagesCount: 3,
    collectionsCount: 3,
    flowsCount: 1,
  },
  {
    id: 'asset_opname',
    canonicalWorkspaceId: 'ws_asset_opname_template',
    name: 'Asset Opname',
    category: 'Finance & Ops',
    description:
      'Fixed asset master ledger, QR-assisted physical audit batches, discrepancy rules, and reconciliation findings.',
    accentColor: '#0284c7',
    collectionsSummary: 'Fixed Assets · Opname Sessions · Discrepancy Findings',
    pagesCount: 3,
    collectionsCount: 3,
    flowsCount: 1,
  },
  {
    id: 'clinic_care',
    canonicalWorkspaceId: 'ws_clinic_care_template',
    name: 'Clinic & Patient Care',
    category: 'Healthcare',
    description:
      'Split-pane triage queue, tabbed clinical vitals, interactive ER escalation controls, intake SOP drawer & lab diagnostics.',
    accentColor: '#0891b2',
    collectionsSummary: 'Patients · Appointments · Lab Orders',
    pagesCount: 3,
    collectionsCount: 3,
    flowsCount: 1,
  },
  {
    id: 'ecommerce_oms',
    canonicalWorkspaceId: 'ws_ecommerce_oms_template',
    name: 'E-Commerce & Omnichannel OMS',
    category: 'Retail & Commerce',
    description:
      'Promotional hero Carousel, Masonry insight cards, TreeMap channel mix, multi-step fulfillment, and SKU media catalog.',
    accentColor: '#ea580c',
    collectionsSummary: 'Customer Orders · Product Catalog · Returns & RMA',
    pagesCount: 3,
    collectionsCount: 3,
    flowsCount: 1,
  },
  {
    id: 'project_pmo',
    canonicalWorkspaceId: 'ws_project_pmo_template',
    name: 'Project PMO & Sprint Hub',
    category: 'Engineering & PMO',
    description:
      'Flex executive banner with guided Tour, Program Tree, velocity line chart, Watermark brief, and CAB Transfer matrix.',
    accentColor: '#7c3aed',
    collectionsSummary: 'Initiatives · Sprint Backlog · Risk & CAB Register',
    pagesCount: 3,
    collectionsCount: 3,
    flowsCount: 1,
  },
  {
    id: 'hotel_ops',
    canonicalWorkspaceId: 'ws_hotel_ops_template',
    name: 'Hospitality & Hotel Property Ops',
    category: 'Hospitality',
    description:
      'Full App Layout Shell (Header/Sider/Content/Footer) with Suite Lightbox, Pie Occupancy, Keycard OTP Modal & AutoComplete stay desk.',
    accentColor: '#b45309',
    collectionsSummary: 'Hotel Rooms · Reservations · Concierge Requests',
    pagesCount: 3,
    collectionsCount: 3,
    flowsCount: 1,
  },
  {
    id: 'edu_lms',
    canonicalWorkspaceId: 'ws_edu_lms_template',
    name: 'University LMS & Academic Portal',
    category: 'Education & EdTech',
    description:
      'Cascader & TreeSelect faculty pickers, Tooltip/Popover policy helpers, Spin-wrapped Skeleton preview & searchable course grading desk.',
    accentColor: '#1d4ed8',
    collectionsSummary: 'Course Catalog · Students · Enrollments & Grades',
    pagesCount: 3,
    collectionsCount: 3,
    flowsCount: 1,
  },
  {
    id: 'insurance_claims',
    canonicalWorkspaceId: 'ws_insurance_claims_template',
    name: 'Insurance Claims & Underwriting',
    category: 'InsurTech & Finance',
    description:
      'Donut reserve breakdown, ColorPicker risk bands, Result fast-track outcome card, Dual-Signoff SIU Modal & underwriting steps.',
    accentColor: '#1e3a8a',
    collectionsSummary: 'Insurance Policies · Claims · SIU Audit Logs',
    pagesCount: 3,
    collectionsCount: 3,
    flowsCount: 1,
  },
  {
    id: 'procurement',
    canonicalWorkspaceId: 'ws_procurement_template',
    name: 'Procurement System',
    category: 'Enterprise ERP',
    description:
      'Vendor master, Purchase Order approval matrix, REST API ingest, and immutable audit compliance logs.',
    accentColor: '#2563eb',
    collectionsSummary: 'Vendors · Purchase Orders · Audit Logs',
    pagesCount: 3,
    collectionsCount: 3,
    flowsCount: 2,
  },
  {
    id: 'blank',
    canonicalWorkspaceId: '',
    name: 'Blank Workspace',
    category: 'Custom',
    description:
      'Clean metadata workspace ready for custom collections, decision rules, flows, and UI screens.',
    accentColor: '#475569',
    collectionsSummary: 'Start from scratch',
    pagesCount: 1,
    collectionsCount: 0,
    flowsCount: 0,
  },
];

export function buildWorkspaceFromTemplate(
  templateId: WorkspaceTemplateId,
  existingWorkspaces: CoreGridWorkspace[]
): CoreGridWorkspace {
  const existingIds = new Set(existingWorkspaces.map((w) => w.id));
  const uniqueSuffix = Date.now().toString(36);

  if (templateId === 'style_guide') {
    const useCanonical = !existingIds.has('ws_style_guide_template');
    const copyCount = existingWorkspaces.filter((w) =>
      w.name.startsWith('Style Guide')
    ).length;
    return createStyleGuideWorkspace(
      useCanonical ? 'ws_style_guide_template' : `ws_style_guide_${uniqueSuffix}`,
      copyCount === 0 ? 'Style Guide' : `Style Guide ${copyCount + 1}`
    );
  }

  if (templateId === 'iot_fleet') {
    const useCanonical = !existingIds.has('ws_iot_fleet_template');
    const copyCount = existingWorkspaces.filter((w) =>
      w.name.startsWith('IoT Fleet Management')
    ).length;
    return createIotFleetWorkspace(
      useCanonical ? 'ws_iot_fleet_template' : `ws_iot_fleet_${uniqueSuffix}`,
      copyCount === 0
        ? 'IoT Fleet Management (Template)'
        : `IoT Fleet Management ${copyCount + 1}`
    );
  }

  if (templateId === 'recruitment') {
    const useCanonical = !existingIds.has('ws_recruitment_template');
    const copyCount = existingWorkspaces.filter((w) =>
      w.name.startsWith('Recruitment Management')
    ).length;
    return createRecruitmentWorkspace(
      useCanonical ? 'ws_recruitment_template' : `ws_recruitment_${uniqueSuffix}`,
      copyCount === 0
        ? 'Recruitment Management (Template)'
        : `Recruitment Management ${copyCount + 1}`
    );
  }

  if (templateId === 'asset_opname') {
    const useCanonical = !existingIds.has('ws_asset_opname_template');
    const copyCount = existingWorkspaces.filter((w) =>
      w.name.startsWith('Asset Opname')
    ).length;
    return createAssetOpnameWorkspace(
      useCanonical ? 'ws_asset_opname_template' : `ws_asset_opname_${uniqueSuffix}`,
      copyCount === 0
        ? 'Asset Opname (Template)'
        : `Asset Opname ${copyCount + 1}`
    );
  }

  if (templateId === 'clinic_care') {
    const useCanonical = !existingIds.has('ws_clinic_care_template');
    const copyCount = existingWorkspaces.filter((w) =>
      w.name.startsWith('Clinic & Patient Care')
    ).length;
    return createClinicCareWorkspace(
      useCanonical ? 'ws_clinic_care_template' : `ws_clinic_care_${uniqueSuffix}`,
      copyCount === 0
        ? 'Clinic & Patient Care (Template)'
        : `Clinic & Patient Care ${copyCount + 1}`
    );
  }

  if (templateId === 'ecommerce_oms') {
    const useCanonical = !existingIds.has('ws_ecommerce_oms_template');
    const copyCount = existingWorkspaces.filter((w) =>
      w.name.startsWith('E-Commerce & Omnichannel OMS')
    ).length;
    return createEcommerceOmsWorkspace(
      useCanonical ? 'ws_ecommerce_oms_template' : `ws_ecommerce_oms_${uniqueSuffix}`,
      copyCount === 0
        ? 'E-Commerce & Omnichannel OMS (Template)'
        : `E-Commerce & Omnichannel OMS ${copyCount + 1}`
    );
  }

  if (templateId === 'project_pmo') {
    const useCanonical = !existingIds.has('ws_project_pmo_template');
    const copyCount = existingWorkspaces.filter((w) =>
      w.name.startsWith('Project PMO & Sprint Hub')
    ).length;
    return createProjectPmoWorkspace(
      useCanonical ? 'ws_project_pmo_template' : `ws_project_pmo_${uniqueSuffix}`,
      copyCount === 0
        ? 'Project PMO & Sprint Hub (Template)'
        : `Project PMO & Sprint Hub ${copyCount + 1}`
    );
  }

  if (templateId === 'hotel_ops') {
    const useCanonical = !existingIds.has('ws_hotel_ops_template');
    const copyCount = existingWorkspaces.filter((w) =>
      w.name.startsWith('Hospitality & Hotel Property Ops')
    ).length;
    return createHotelOpsWorkspace(
      useCanonical ? 'ws_hotel_ops_template' : `ws_hotel_ops_${uniqueSuffix}`,
      copyCount === 0
        ? 'Hospitality & Hotel Property Ops (Template)'
        : `Hospitality & Hotel Property Ops ${copyCount + 1}`
    );
  }

  if (templateId === 'edu_lms') {
    const useCanonical = !existingIds.has('ws_edu_lms_template');
    const copyCount = existingWorkspaces.filter((w) =>
      w.name.startsWith('University LMS & Academic Portal')
    ).length;
    return createEduLmsWorkspace(
      useCanonical ? 'ws_edu_lms_template' : `ws_edu_lms_${uniqueSuffix}`,
      copyCount === 0
        ? 'University LMS & Academic Portal (Template)'
        : `University LMS & Academic Portal ${copyCount + 1}`
    );
  }

  if (templateId === 'insurance_claims') {
    const useCanonical = !existingIds.has('ws_insurance_claims_template');
    const copyCount = existingWorkspaces.filter((w) =>
      w.name.startsWith('Insurance Claims & Underwriting')
    ).length;
    return createInsuranceClaimsWorkspace(
      useCanonical ? 'ws_insurance_claims_template' : `ws_insurance_claims_${uniqueSuffix}`,
      copyCount === 0
        ? 'Insurance Claims & Underwriting (Template)'
        : `Insurance Claims & Underwriting ${copyCount + 1}`
    );
  }

  if (templateId === 'procurement') {
    const base = createProcurementWorkspace();
    const useCanonical = !existingIds.has(base.id);
    const copyCount = existingWorkspaces.filter((w) =>
      w.name.startsWith('Procurement System')
    ).length;
    return {
      ...base,
      id: useCanonical ? base.id : `ws_procurement_${uniqueSuffix}`,
      name: copyCount === 0 ? base.name : `Procurement System ${copyCount + 1}`,
      integrationConfigs: [],
      orgGroups: [],
      positions: [],
      orgMembers: [],
    };
  }

  const blank = createBlankWorkspace();
  const count = existingWorkspaces.filter((w) => w.name.startsWith('Blank Workspace')).length;
  if (count > 0) {
    blank.name = `Blank Workspace ${count + 1}`;
  }
  return blank;
}
