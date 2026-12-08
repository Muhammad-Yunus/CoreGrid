import {
  AppRuntimeTheme,
  CoreGridWorkspace,
  PageBlock,
  ReusableBlockDefinition,
  RuntimeWidgetType,
  WidgetCategory,
} from '../../types/coregrid';

export interface WidgetCatalogItem {
  type: RuntimeWidgetType;
  label: string;
  category: WidgetCategory;
  description: string;
  isContainer?: boolean;
  slotKeys?: string[];
  defaultSpan24: number;
  defaultColSpan?: 1 | 2 | 3 | 4;
  defaultTitle: string;
  defaultProps: Record<string, unknown>;
}

export const WIDGET_CATEGORY_META: {
  id: WidgetCategory;
  label: string;
  countHint: string;
  description: string;
}[] = [
  { id: 'enterprise', label: 'Data & Workflow Blocks', countHint: '4', description: 'Collection-bound KPI, Table, Form & Kanban' },
  { id: 'general', label: 'General', countHint: '4', description: 'Buttons, FloatButton, Icon, Typography' },
  { id: 'layout', label: 'Layout', countHint: '7', description: 'Divider, Flex, 24-Col Grid, Layout Shell, Masonry, Space, Splitter' },
  { id: 'navigation', label: 'Navigation', countHint: '7', description: 'Anchor, Breadcrumb, Dropdown, Menu, Pagination, Steps, Tabs' },
  { id: 'data_entry', label: 'Data Entry', countHint: '18', description: 'Inputs, Pickers, Form, Cascader, Transfer, Upload' },
  { id: 'data_display', label: 'Data Display & Charts', countHint: '23', description: 'Cards, Carousel, Charts, Gauges, QRCode, Tables, Trees' },
  { id: 'feedback', label: 'Feedback', countHint: '11', description: 'Alerts, Modals, Drawers, Toasts, Progress, Skeleton, Watermark' },
];

export const WIDGET_CATALOG: WidgetCatalogItem[] = [
  // ======================== ENTERPRISE DATA BLOCKS ========================
  {
    type: 'kpi',
    label: 'KPI Metric',
    category: 'enterprise',
    description: 'Collection aggregation metric (Count / Sum / Avg).',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Total Records',
    defaultProps: {},
  },
  {
    type: 'table',
    label: 'Table',
    category: 'enterprise',
    description: 'Interactive data table (collection-bound CRUD or custom rows).',
    defaultSpan24: 24,
    defaultColSpan: 4,
    defaultTitle: 'Data Table',
    defaultProps: {
      mode: 'auto',
      bordered: true,
      selectable: true,
      pageSize: 5,
      columns: ['Item', 'Category', 'Owner', 'Value', 'Status'],
      rows: [
        { id: 'r1', Item: 'Core Server Rack', Category: 'Infrastructure', Owner: 'Ops Team', Value: '$12,400', Status: 'Active' },
        { id: 'r2', Item: 'Telemetry Gateway', Category: 'IoT Edge', Owner: 'Field Eng', Value: '$3,150', Status: 'Pending' },
        { id: 'r3', Item: 'Backup SAN Node', Category: 'Storage', Owner: 'Infra', Value: '$8,900', Status: 'Active' },
      ],
    },
  },
  {
    type: 'form',
    label: 'Form',
    category: 'enterprise',
    description: 'Collection-bound CRUD form OR composable form container.',
    isContainer: true,
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Record Form',
    defaultProps: {
      mode: 'auto',
      layout: 'vertical',
      submitLabel: 'Submit Form',
      showReset: true,
    },
  },
  {
    type: 'kanban',
    label: 'Kanban Board',
    category: 'enterprise',
    description: 'Enum-grouped drag/move workflow board bound to a collection.',
    defaultSpan24: 24,
    defaultColSpan: 4,
    defaultTitle: 'Workflow Board',
    defaultProps: {},
  },

  // ======================== GENERAL (4) ========================
  {
    type: 'button',
    label: 'Button',
    category: 'general',
    description: 'Triggers navigation, flow execution, toast, or record action.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Primary Action',
    defaultProps: {
      text: 'Execute Action',
      variant: 'primary',
      size: 'md',
      danger: false,
      disabled: false,
      block: false,
      iconName: 'Zap',
      actionType: 'show_message',
      actionPayload: 'Action triggered successfully!',
    },
  },
  {
    type: 'float_button',
    label: 'FloatButton',
    category: 'general',
    description: 'Floating action button pinned to viewport corner.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Quick Support Float',
    defaultProps: {
      tooltip: 'Quick Create / Help',
      badgeCount: 2,
      iconName: 'Plus',
      shape: 'circle',
      variant: 'primary',
      position: 'bottom-right',
      actionType: 'show_notification',
      actionPayload: 'Quick helper opened from FloatButton.',
    },
  },
  {
    type: 'icon',
    label: 'Icon',
    category: 'general',
    description: 'Semantic vector icon with customizable tone and size.',
    defaultSpan24: 4,
    defaultColSpan: 1,
    defaultTitle: 'Status Icon',
    defaultProps: {
      iconName: 'ShieldCheck',
      size: 28,
      color: '#2563eb',
      label: 'Verified Shield',
      spin: false,
      withFrame: true,
    },
  },
  {
    type: 'typography',
    label: 'Typography',
    category: 'general',
    description: 'Headings, body text, links, copyable, editable & ellipsis text.',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Section Heading',
    defaultProps: {
      variant: 'h3',
      text: 'Enterprise Workspace Overview',
      subText: 'Click the edit pencil or double-click text in Design Mode to edit inline.',
      copyable: false,
      editable: true,
      ellipsis: false,
      href: '',
      tone: 'default',
    },
  },

  // ======================== LAYOUT (7) ========================
  {
    type: 'divider',
    label: 'Divider',
    category: 'layout',
    description: 'Horizontal or vertical separator line with optional title.',
    defaultSpan24: 24,
    defaultColSpan: 4,
    defaultTitle: 'Section Divider',
    defaultProps: {
      orientation: 'horizontal',
      text: 'Section Break',
      textAlign: 'left',
      dashed: false,
    },
  },
  {
    type: 'flex',
    label: 'Flex',
    category: 'layout',
    description: 'Flexbox layout container with alignment, wrap, and gap.',
    isContainer: true,
    defaultSpan24: 24,
    defaultColSpan: 4,
    defaultTitle: 'Flex Container',
    defaultProps: {
      direction: 'row',
      justify: 'between',
      align: 'center',
      wrap: true,
      gap: 12,
    },
  },
  {
    type: 'grid',
    label: 'Grid (24-Col)',
    category: 'layout',
    description: '24-column responsive Row & Col system.',
    isContainer: true,
    defaultSpan24: 24,
    defaultColSpan: 4,
    defaultTitle: '24-Column Grid Row',
    defaultProps: {
      gutter: 16,
      align: 'stretch',
    },
  },
  {
    type: 'layout',
    label: 'Layout Shell',
    category: 'layout',
    description: 'Page shell structure (Header, Sider, Content, Footer).',
    isContainer: true,
    slotKeys: ['header', 'sider', 'content', 'footer'],
    defaultSpan24: 24,
    defaultColSpan: 4,
    defaultTitle: 'Application Shell',
    defaultProps: {
      showHeader: true,
      showSider: true,
      showFooter: true,
      siderWidth: 200,
    },
  },
  {
    type: 'masonry',
    label: 'Masonry',
    category: 'layout',
    description: 'Multi-column masonry container for variable-height cards.',
    isContainer: true,
    defaultSpan24: 24,
    defaultColSpan: 4,
    defaultTitle: 'Masonry Grid',
    defaultProps: {
      columns: 3,
      gap: 16,
    },
  },
  {
    type: 'space',
    label: 'Space',
    category: 'layout',
    description: 'Consistent spacing between sibling elements.',
    isContainer: true,
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Space Group',
    defaultProps: {
      direction: 'horizontal',
      size: 'md',
      wrap: true,
      splitDivider: false,
    },
  },
  {
    type: 'splitter',
    label: 'Splitter',
    category: 'layout',
    description: 'Interactive resizable split-pane container.',
    isContainer: true,
    slotKeys: ['pane1', 'pane2'],
    defaultSpan24: 24,
    defaultColSpan: 4,
    defaultTitle: 'Split View',
    defaultProps: {
      orientation: 'horizontal',
      initialSplitPct: 45,
      minHeight: 260,
    },
  },

  // ======================== NAVIGATION (7) ========================
  {
    type: 'anchor',
    label: 'Anchor',
    category: 'navigation',
    description: 'Jump links bound to page section scroll targets.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Page Anchor Links',
    defaultProps: {
      direction: 'vertical',
      items: [
        { key: 'sec1', title: 'Overview Metrics', href: '#top' },
        { key: 'sec2', title: 'Operational Data', href: '#middle' },
        { key: 'sec3', title: 'Audit & Timeline', href: '#bottom' },
      ],
    },
  },
  {
    type: 'breadcrumb',
    label: 'Breadcrumb',
    category: 'navigation',
    description: 'Hierarchical navigation trail.',
    defaultSpan24: 24,
    defaultColSpan: 4,
    defaultTitle: 'Breadcrumb Trail',
    defaultProps: {
      separator: '/',
      items: [
        { label: 'Workspace', targetPageId: '' },
        { label: 'Operations', targetPageId: '' },
        { label: 'Current View', targetPageId: '' },
      ],
    },
  },
  {
    type: 'dropdown',
    label: 'Dropdown',
    category: 'navigation',
    description: 'Contextual menu triggered by click or hover.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Action Menu',
    defaultProps: {
      buttonLabel: 'More Actions',
      trigger: 'click',
      items: [
        { key: 'export', label: 'Export Snapshot' },
        { key: 'duplicate', label: 'Clone Record' },
        { key: 'archive', label: 'Archive Entry', danger: true },
      ],
    },
  },
  {
    type: 'menu',
    label: 'Menu',
    category: 'navigation',
    description: 'Horizontal top bar, vertical, or inline navigation menu.',
    defaultSpan24: 24,
    defaultColSpan: 4,
    defaultTitle: 'Navigation Menu',
    defaultProps: {
      mode: 'horizontal',
      syncWithPages: false,
      items: [
        { key: 'home', label: 'Home', iconName: 'Home' },
        { key: 'analytics', label: 'Analytics', iconName: 'BarChart3' },
        { key: 'approvals', label: 'Approvals', iconName: 'CheckSquare' },
        { key: 'settings', label: 'Settings', iconName: 'Settings' },
      ],
    },
  },
  {
    type: 'pagination',
    label: 'Pagination',
    category: 'navigation',
    description: 'Interactive page switcher for large datasets.',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Dataset Pagination',
    defaultProps: {
      total: 128,
      pageSize: 10,
      showSizeChanger: true,
      showQuickJumper: true,
    },
  },
  {
    type: 'steps',
    label: 'Steps',
    category: 'navigation',
    description: 'Multi-step progress and wizard navigation.',
    defaultSpan24: 24,
    defaultColSpan: 4,
    defaultTitle: 'Workflow Progress',
    defaultProps: {
      direction: 'horizontal',
      current: 1,
      items: [
        { title: 'Draft Request', description: 'Fill line items' },
        { title: 'Manager Review', description: 'Org ACL check' },
        { title: 'Procurement Sync', description: 'ERP webhook' },
        { title: 'Completed', description: 'Goods received' },
      ],
    },
  },
  {
    type: 'tabs',
    label: 'Tabs',
    category: 'navigation',
    description: 'Switchable content panels supporting nested child blocks.',
    isContainer: true,
    slotKeys: ['tab_1', 'tab_2', 'tab_3'],
    defaultSpan24: 24,
    defaultColSpan: 4,
    defaultTitle: 'Tabbed Workspace',
    defaultProps: {
      variant: 'line',
      tabs: [
        { key: 'tab_1', label: 'General Details' },
        { key: 'tab_2', label: 'Metrics & Insights' },
        { key: 'tab_3', label: 'History Log' },
      ],
    },
  },

  // ======================== DATA ENTRY (18 — incl. Form) ========================
  {
    type: 'autocomplete',
    label: 'AutoComplete',
    category: 'data_entry',
    description: 'Input box with live filtered autocomplete suggestions.',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Vendor Lookup',
    defaultProps: {
      label: 'Search Vendor / SKU',
      placeholder: 'Type to search suggestions...',
      options: ['Apex Cloud Infrastructure', 'Global Logistics Corp', 'Nordic Hardware AB', 'Vertex Security Labs', 'Pacific Freight Partners'],
    },
  },
  {
    type: 'cascader',
    label: 'Cascader',
    category: 'data_entry',
    description: 'Hierarchical multi-level dropdown (static or Org Groups).',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Department Cascader',
    defaultProps: {
      label: 'Organization / Category Path',
      bindOrgGroups: true,
      placeholder: 'Select hierarchy...',
      options: [
        {
          value: 'ops',
          label: 'Operations',
          children: [
            { value: 'proc', label: 'Procurement', children: [{ value: 'capex', label: 'CapEx Sourcing' }, { value: 'opex', label: 'OpEx Indirect' }] },
            { value: 'log', label: 'Logistics' },
          ],
        },
        {
          value: 'eng',
          label: 'Engineering',
          children: [{ value: 'plat', label: 'Platform Infra' }, { value: 'sec', label: 'Security' }],
        },
      ],
    },
  },
  {
    type: 'checkbox',
    label: 'Checkbox',
    category: 'data_entry',
    description: 'Checkbox group with Select All indeterminate support.',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Compliance Checks',
    defaultProps: {
      label: 'Required Verifications',
      showSelectAll: true,
      direction: 'vertical',
      options: ['ISO-27001 Verified', 'Tax Clearance Attached', 'Budget Approved', 'SLA Signed'],
      defaultChecked: ['ISO-27001 Verified', 'Budget Approved'],
    },
  },
  {
    type: 'color_picker',
    label: 'ColorPicker',
    category: 'data_entry',
    description: 'Color swatch & hex picker with live preview.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Brand Color',
    defaultProps: {
      label: 'Highlight Color',
      defaultColor: '#2563eb',
      presets: ['#2563eb', '#0f766e', '#7c3aed', '#ea580c', '#dc2626', '#0f172a'],
    },
  },
  {
    type: 'date_picker',
    label: 'DatePicker',
    category: 'data_entry',
    description: 'Date, week, month, quarter, year & date-range picker.',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Schedule Date',
    defaultProps: {
      label: 'Target Delivery Date',
      pickerMode: 'date',
      placeholder: 'Select date...',
    },
  },
  {
    type: 'input',
    label: 'Input',
    category: 'data_entry',
    description: 'Text, password, search, OTP code, or textarea input.',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Text Input',
    defaultProps: {
      label: 'Reference Code',
      inputMode: 'text',
      placeholder: 'Enter value...',
      prefix: '',
      suffix: '',
      maxLength: 120,
      otpLength: 6,
    },
  },
  {
    type: 'input_number',
    label: 'InputNumber',
    category: 'data_entry',
    description: 'Numeric stepper with min/max/step & currency/unit prefix.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Quantity / Amount',
    defaultProps: {
      label: 'Order Quantity',
      min: 0,
      max: 10000,
      step: 5,
      defaultValue: 25,
      prefix: '',
      suffix: 'units',
    },
  },
  {
    type: 'mentions',
    label: 'Mentions',
    category: 'data_entry',
    description: '@-mention editor backed by Workspace Members or custom handles.',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Review Notes (@Mention)',
    defaultProps: {
      label: 'Approval Comment',
      placeholder: 'Type @ to mention a team member...',
      bindOrgMembers: true,
      suggestions: ['alex.chen', 'siti.rahma', 'finance.lead', 'procurement.ops'],
    },
  },
  {
    type: 'radio',
    label: 'Radio',
    category: 'data_entry',
    description: 'Single-choice Radio Group or segmented Radio Buttons.',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Priority Level',
    defaultProps: {
      label: 'Dispatch Priority',
      optionStyle: 'button',
      options: ['Standard', 'Expedited', 'Critical'],
      defaultValue: 'Expedited',
    },
  },
  {
    type: 'rate',
    label: 'Rate',
    category: 'data_entry',
    description: 'Interactive star/heart rating control.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Vendor Quality Rating',
    defaultProps: {
      label: 'SLA Score',
      count: 5,
      defaultValue: 4,
      allowHalf: true,
      iconKind: 'star',
    },
  },
  {
    type: 'select',
    label: 'Select',
    category: 'data_entry',
    description: 'Searchable single or multi-select dropdown (static or collection).',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Category Select',
    defaultProps: {
      label: 'Cost Center',
      multiple: false,
      searchable: true,
      placeholder: 'Choose option...',
      options: ['IT Infrastructure', 'Cloud Operations', 'Supply Chain', 'R&D Hardware', 'Facilities'],
    },
  },
  {
    type: 'slider',
    label: 'Slider',
    category: 'data_entry',
    description: 'Single value or dual-handle range slider.',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Threshold Slider',
    defaultProps: {
      label: 'Auto-Approve Cap (%)',
      min: 0,
      max: 100,
      step: 5,
      range: false,
      defaultValue: 65,
      defaultRange: [20, 75],
      unit: '%',
    },
  },
  {
    type: 'switch',
    label: 'Switch',
    category: 'data_entry',
    description: 'On/off toggle switch with status labels.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Feature Toggle',
    defaultProps: {
      label: 'Require Dual Approval',
      checkedLabel: 'ON',
      uncheckedLabel: 'OFF',
      defaultChecked: true,
    },
  },
  {
    type: 'time_picker',
    label: 'TimePicker',
    category: 'data_entry',
    description: 'Time or time-range input selector.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Cutoff Window',
    defaultProps: {
      label: 'Daily Cutoff Time',
      isRange: false,
      use12Hours: false,
      defaultTime: '17:30',
    },
  },
  {
    type: 'transfer',
    label: 'Transfer',
    category: 'data_entry',
    description: 'Dual-list transfer box with search and move controls.',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Role Permission Transfer',
    defaultProps: {
      sourceTitle: 'Available',
      targetTitle: 'Assigned',
      items: [
        { key: 'read', label: 'Read Records' },
        { key: 'create', label: 'Create Drafts' },
        { key: 'approve', label: 'Approve PO > $10k' },
        { key: 'export', label: 'Export CSV' },
        { key: 'audit', label: 'View Audit Trail' },
      ],
      initialTargetKeys: ['read', 'create'],
    },
  },
  {
    type: 'tree_select',
    label: 'TreeSelect',
    category: 'data_entry',
    description: 'Hierarchical dropdown tree selector (static or Org Groups).',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Org Unit Selector',
    defaultProps: {
      label: 'Target Department',
      bindOrgGroups: true,
      placeholder: 'Pick node from tree...',
    },
  },
  {
    type: 'upload',
    label: 'Upload',
    category: 'data_entry',
    description: 'Drag-and-drop & file picker with real local file preview list.',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Supporting Documents',
    defaultProps: {
      label: 'Attach Invoice / Quote (PDF, PNG, CSV)',
      multiple: true,
      accept: '.pdf,.png,.jpg,.csv,.xlsx',
      hint: 'Click or drag files here to stage attachments in browser memory.',
    },
  },

  // ======================== DATA DISPLAY (21 + CHART & GAUGE) ========================
  {
    type: 'avatar',
    label: 'Avatar',
    category: 'data_display',
    description: 'User/Entity avatar or overlapping avatar group.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Owner Avatar',
    defaultProps: {
      mode: 'single',
      name: 'Siti Rahma',
      role: 'Finance Approver',
      shape: 'circle',
      size: 'lg',
      status: 'online',
      groupMembers: ['Siti R.', 'Alex C.', 'Budi S.', 'Maya K.', 'Rizal P.'],
    },
  },
  {
    type: 'badge',
    label: 'Badge',
    category: 'data_display',
    description: 'Numeric counter badge, dot indicator, or status ribbon.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Queue Counter Badge',
    defaultProps: {
      label: 'Pending Approvals',
      count: 7,
      overflowCount: 99,
      dot: false,
      status: 'processing',
      statusText: 'Live Sync Active',
    },
  },
  {
    type: 'calendar',
    label: 'Calendar',
    category: 'data_display',
    description: 'Interactive monthly calendar grid with event markers.',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Delivery Calendar',
    defaultProps: {
      compact: false,
      events: [
        { day: 5, title: 'Vendor Audit', tone: 'blue' },
        { day: 12, title: 'PO Cutoff', tone: 'amber' },
        { day: 19, title: 'Board Review', tone: 'emerald' },
        { day: 25, title: 'Month Close', tone: 'rose' },
      ],
    },
  },
  {
    type: 'card',
    label: 'Card',
    category: 'data_display',
    description: 'Container card with header, extra action, and nested widgets.',
    isContainer: true,
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Composite Card',
    defaultProps: {
      subtitle: 'Container block — drop child widgets inside',
      extraLabel: 'Details',
      bordered: true,
      hoverable: true,
    },
  },
  {
    type: 'carousel',
    label: 'Carousel',
    category: 'data_display',
    description: 'Rotating slideshow banner with prev/next & dot controls.',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Highlights Carousel',
    defaultProps: {
      autoplay: false,
      intervalMs: 4500,
      slides: [
        { title: 'Q4 Spend Optimization', subtitle: 'Automated rules reduced approval cycle by 42%', accent: '#1d4ed8', metric: '-42% SLA' },
        { title: 'ISO Supplier Onboarding', subtitle: 'All tier-1 vendors verified with live audit trails', accent: '#0f766e', metric: '99.4% Compliant' },
        { title: 'Real-Time IoT Telemetry', subtitle: 'MQTT edge sensors linked directly to Flow Engine', accent: '#4338ca', metric: '18ms Latency' },
      ],
    },
  },
  {
    type: 'collapse',
    label: 'Collapse',
    category: 'data_display',
    description: 'Accordion collapsible panels with nested child slots.',
    isContainer: true,
    slotKeys: ['panel_1', 'panel_2'],
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'FAQ & Policy Accordion',
    defaultProps: {
      accordion: true,
      panels: [
        { key: 'panel_1', title: 'Procurement Threshold Policy', summary: 'Orders above $10,000 require Finance Manager + Department Head sign-off.' },
        { key: 'panel_2', title: 'Automated Wait & Escalation Rules', summary: 'Unresolved approvals after 72h automatically escalate via Telegram & Email.' },
      ],
    },
  },
  {
    type: 'descriptions',
    label: 'Descriptions',
    category: 'data_display',
    description: 'Key-value detail matrix (static or bound to latest Collection record).',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Record Specifications',
    defaultProps: {
      bordered: true,
      columns: 2,
      items: [
        { label: 'Order Reference', value: 'PO-2026-0842' },
        { label: 'Department', value: 'Cloud Infrastructure' },
        { label: 'Approval Gate', value: 'Finance Director' },
        { label: 'Payment Terms', value: 'Net 30 · USD' },
      ],
    },
  },
  {
    type: 'empty',
    label: 'Empty',
    category: 'data_display',
    description: 'Empty state illustration with optional CTA button.',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Empty Placeholder',
    defaultProps: {
      description: 'No matching items in the selected queue.',
      ctaLabel: 'Create New Item',
      showCta: true,
    },
  },
  {
    type: 'image',
    label: 'Image',
    category: 'data_display',
    description: 'Visual asset preview with interactive Zoom Lightbox modal.',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Architecture Preview',
    defaultProps: {
      caption: 'Warehouse Telemetry Blueprint',
      src: '',
      aspectRatio: '16:9',
      previewable: true,
    },
  },
  {
    type: 'list',
    label: 'List',
    category: 'data_display',
    description: 'Structured list with avatars & actions (static or Collection-bound).',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Activity List',
    defaultProps: {
      items: [
        { title: 'PO-1042 Approved', description: 'Signed off by Finance Lead · $14,200', meta: '2m ago' },
        { title: 'Vendor Compliance Sync', description: 'Nordic Hardware certificates refreshed', meta: '18m ago' },
        { title: 'MQTT Sensor Alert', description: 'Cold-chain hub #3 temperature nominal', meta: '1h ago' },
      ],
    },
  },
  {
    type: 'popover',
    label: 'Popover',
    category: 'data_display',
    description: 'Click/hover floating card with rich details.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Info Popover',
    defaultProps: {
      triggerLabel: 'Inspect SLA Terms',
      popoverTitle: 'SLA Escalation Policy',
      popoverContent: 'Level 1 escalates in 24h; Level 2 notifies Division Lead automatically.',
      triggerMode: 'click',
    },
  },
  {
    type: 'qrcode',
    label: 'QRCode',
    category: 'data_display',
    description: 'Deterministic crisp SVG QR matrix generated from value.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Asset Check-in QR',
    defaultProps: {
      value: 'COREGRID://ASSET/PO-2026-0842',
      size: 132,
      fgColor: '#0f172a',
      status: 'active',
      caption: 'Scan to open asset record',
    },
  },
  {
    type: 'segmented',
    label: 'Segmented',
    category: 'data_display',
    description: 'Sliding segmented control switch.',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Period Switcher',
    defaultProps: {
      options: ['Daily', 'Weekly', 'Monthly', 'Quarterly'],
      defaultValue: 'Weekly',
      block: false,
    },
  },
  {
    type: 'statistic',
    label: 'Statistic',
    category: 'data_display',
    description: 'Metric readout with trend delta and optional Collection binding.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Monthly Throughput',
    defaultProps: {
      value: 94.8,
      prefix: '',
      suffix: '%',
      trend: '+4.2%',
      trendDirection: 'up',
      precision: 1,
    },
  },
  {
    type: 'tag',
    label: 'Tag',
    category: 'data_display',
    description: 'Interactive filter/label tags with add/remove support.',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Label Tags',
    defaultProps: {
      closable: true,
      editable: true,
      tags: [
        { text: 'Production', tone: 'blue' },
        { text: 'ISO Verified', tone: 'emerald' },
        { text: 'Priority SLA', tone: 'amber' },
      ],
    },
  },
  {
    type: 'timeline',
    label: 'Timeline',
    category: 'data_display',
    description: 'Chronological event feed (static or live Flow Execution Logs).',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Execution Timeline',
    defaultProps: {
      bindFlowLogs: false,
      items: [
        { time: '09:15', title: 'Request Created', detail: 'Submitted by Procurement Officer', tone: 'blue' },
        { time: '09:16', title: 'Rule Matrix Evaluated', detail: 'Matched High-Value CapEx policy', tone: 'indigo' },
        { time: '09:42', title: 'Finance Approved', detail: 'Approved via Telegram inline action', tone: 'emerald' },
      ],
    },
  },
  {
    type: 'tooltip',
    label: 'Tooltip',
    category: 'data_display',
    description: 'Contextual hover/focus tooltip indicator.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Tooltip Helper',
    defaultProps: {
      label: 'Hover for Calculation Formula',
      tooltipText: 'Computed as (Total Approved Value / Budget Cap) * 100 across active records.',
      placement: 'top',
    },
  },
  {
    type: 'tour',
    label: 'Tour',
    category: 'data_display',
    description: 'Interactive multi-step guided walkthrough overlay.',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'App Walkthrough Tour',
    defaultProps: {
      triggerLabel: 'Start Guided Tour',
      steps: [
        { title: '1. Monitor Live KPIs', description: 'Track real-time collection counts, SLA percentages, and gauges at the top of your workspace.' },
        { title: '2. Manage Records Safely', description: 'Every table and form respects your Role, Org Group, and Position ACL policies.' },
        { title: '3. Resolve Approvals', description: 'Use the Workflow Queue banner whenever a Flow Engine human gate awaits sign-off.' },
      ],
    },
  },
  {
    type: 'tree',
    label: 'Tree',
    category: 'data_display',
    description: 'Expandable, checkable hierarchy tree (static or Org Groups).',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Organization Hierarchy Tree',
    defaultProps: {
      bindOrgGroups: true,
      checkable: true,
      nodes: [
        {
          id: 'root',
          label: 'CoreGrid Corp',
          children: [
            { id: 'fin', label: 'Finance & Risk', children: [{ id: 'ap', label: 'Accounts Payable' }, { id: 'audit', label: 'Internal Audit' }] },
            { id: 'ops', label: 'Operations', children: [{ id: 'proc', label: 'Procurement' }, { id: 'wh', label: 'Warehousing' }] },
          ],
        },
      ],
    },
  },
  {
    type: 'treemap',
    label: 'TreeMap',
    category: 'data_display',
    description: 'Proportional SVG area map for budget/category breakdown.',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Budget Allocation TreeMap',
    defaultProps: {
      groupField: '',
      valueField: '',
      items: [
        { label: 'Cloud Infra', value: 420, color: '#2563eb' },
        { label: 'Supply Chain', value: 310, color: '#0f766e' },
        { label: 'Security', value: 185, color: '#4f46e5' },
        { label: 'Hardware', value: 140, color: '#d97706' },
        { label: 'Training', value: 75, color: '#64748b' },
      ],
    },
  },
  {
    type: 'chart',
    label: 'Chart (Bar / Line / Area / Pie)',
    category: 'data_display',
    description: 'SVG analytics chart with collection aggregation or custom series.',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Analytics Chart',
    defaultProps: {
      chartType: 'bar',
      groupField: '',
      valueField: '',
      unit: '',
      series: [
        { label: 'Mon', value: 42, color: '#2563eb' },
        { label: 'Tue', value: 68, color: '#2563eb' },
        { label: 'Wed', value: 54, color: '#2563eb' },
        { label: 'Thu', value: 89, color: '#0f766e' },
        { label: 'Fri', value: 76, color: '#2563eb' },
      ],
    },
  },
  {
    type: 'gauge',
    label: 'Gauge',
    category: 'data_display',
    description: 'Radial SVG meter gauge with threshold bands & live value.',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'SLA Health Gauge',
    defaultProps: {
      value: 78,
      min: 0,
      max: 100,
      unit: '%',
      label: 'On-Time Fulfillment',
      warningThreshold: 60,
      goodThreshold: 80,
    },
  },

  // ======================== FEEDBACK (11) ========================
  {
    type: 'alert',
    label: 'Alert',
    category: 'feedback',
    description: 'Contextual banner notice (info, success, warning, error).',
    defaultSpan24: 24,
    defaultColSpan: 4,
    defaultTitle: 'System Notice',
    defaultProps: {
      severity: 'info',
      message: 'All collection mutations run through idempotent Rule & Flow guards.',
      description: 'You can customize this alert banner or bind actions in UI Design Mode.',
      closable: true,
      showIcon: true,
    },
  },
  {
    type: 'drawer',
    label: 'Drawer',
    category: 'feedback',
    description: 'Slide-over panel trigger supporting nested child widgets.',
    isContainer: true,
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Detail Drawer',
    defaultProps: {
      triggerLabel: 'Open Drawer Panel',
      drawerTitle: 'Inspector Slide-Over',
      placement: 'right',
      bodyText: 'Drop widgets inside this Drawer or bind it to quick details.',
    },
  },
  {
    type: 'message',
    label: 'Message',
    category: 'feedback',
    description: 'Dispatches top-center lightweight toast messages.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Message Toast Trigger',
    defaultProps: {
      buttonLabel: 'Trigger Toast Message',
      severity: 'success',
      content: 'Operation synced cleanly with Flow Engine.',
    },
  },
  {
    type: 'modal',
    label: 'Modal',
    category: 'feedback',
    description: 'Dialog popup supporting nested child widgets & confirmation.',
    isContainer: true,
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Confirmation Dialog',
    defaultProps: {
      triggerLabel: 'Open Modal Dialog',
      modalTitle: 'Confirm Workflow Action',
      bodyText: 'Review details below before continuing.',
      okText: 'Confirm',
      cancelText: 'Cancel',
    },
  },
  {
    type: 'notification',
    label: 'Notification',
    category: 'feedback',
    description: 'Dispatches corner notification cards with title & description.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Notification Trigger',
    defaultProps: {
      buttonLabel: 'Push Notification',
      severity: 'info',
      notifTitle: 'Workflow Event Dispatched',
      description: 'Downstream webhook & email recipients were notified.',
    },
  },
  {
    type: 'popconfirm',
    label: 'Popconfirm',
    category: 'feedback',
    description: 'Inline confirmation popover before running a sensitive action.',
    defaultSpan24: 6,
    defaultColSpan: 1,
    defaultTitle: 'Protected Action',
    defaultProps: {
      buttonLabel: 'Reset Cache',
      confirmTitle: 'Proceed with this action?',
      okText: 'Yes, Proceed',
      cancelText: 'Cancel',
      danger: true,
    },
  },
  {
    type: 'progress',
    label: 'Progress',
    category: 'feedback',
    description: 'Line, circle, or dashboard progress bar with interactive adjust.',
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Completion Progress',
    defaultProps: {
      variant: 'line',
      percent: 72,
      status: 'active',
      showInfo: true,
      label: 'Quarterly Budget Utilization',
    },
  },
  {
    type: 'result',
    label: 'Result',
    category: 'feedback',
    description: 'Outcome feedback page/card (success, info, warning, 403, 404, 500).',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Submission Outcome',
    defaultProps: {
      status: 'success',
      heading: 'Purchase Request Submitted',
      subTitle: 'Transaction ID tx_88219 has entered the automated approval pipeline.',
      primaryAction: 'Return to Overview',
    },
  },
  {
    type: 'skeleton',
    label: 'Skeleton',
    category: 'feedback',
    description: 'Loading placeholder skeleton with live loading toggle.',
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Content Skeleton',
    defaultProps: {
      loading: true,
      avatar: true,
      rows: 3,
      loadedText: 'Live data loaded cleanly without skeleton shimmer.',
    },
  },
  {
    type: 'spin',
    label: 'Spin',
    category: 'feedback',
    description: 'Loading spinner wrapper around text or child blocks.',
    isContainer: true,
    defaultSpan24: 8,
    defaultColSpan: 1,
    defaultTitle: 'Sync Indicator',
    defaultProps: {
      spinning: true,
      tip: 'Syncing workspace rules...',
      size: 'md',
    },
  },
  {
    type: 'watermark',
    label: 'Watermark',
    category: 'feedback',
    description: 'Repeating confidentiality watermark wrapping child blocks.',
    isContainer: true,
    defaultSpan24: 12,
    defaultColSpan: 2,
    defaultTitle: 'Confidential Container',
    defaultProps: {
      text: 'INTERNAL ONLY',
      opacity: 0.08,
      rotate: -22,
      bodyText: 'Protected section — drop sensitive tables or descriptions inside.',
    },
  },
];

export function getWidgetMeta(widgetType?: RuntimeWidgetType): WidgetCatalogItem | undefined {
  if (!widgetType) return undefined;
  return WIDGET_CATALOG.find((w) => w.type === widgetType);
}

export function resolveBlockWidgetType(block: PageBlock): RuntimeWidgetType {
  if (block.widgetType) return block.widgetType;
  if (block.type === 'kpi') return 'kpi';
  if (block.type === 'table') return 'table';
  if (block.type === 'form') return 'form';
  if (block.type === 'kanban') return 'kanban';
  if (block.type === 'reusable') return 'reusable_instance';
  return 'card';
}

export function isContainerBlock(block: PageBlock): boolean {
  if (block.type === 'reusable') return false;
  const wt = resolveBlockWidgetType(block);
  return Boolean(getWidgetMeta(wt)?.isContainer);
}

let uidCounter = 100;
export function nextBlockId(prefix = 'blk'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

export function cloneBlockTreeWithNewIds(block: PageBlock): PageBlock {
  const clonedSlots: Record<string, PageBlock[]> | undefined = block.slots
    ? Object.fromEntries(
        Object.entries(block.slots).map(([k, list]) => [
          k,
          list.map((child) => cloneBlockTreeWithNewIds(child)),
        ])
      )
    : undefined;

  return {
    ...JSON.parse(JSON.stringify(block)),
    id: nextBlockId('blk'),
    children: block.children ? block.children.map((c) => cloneBlockTreeWithNewIds(c)) : undefined,
    slots: clonedSlots,
  };
}

export function createBlockFromWidget(
  widgetType: RuntimeWidgetType,
  collectionId = '',
  overrides?: Partial<PageBlock>
): PageBlock {
  const meta = getWidgetMeta(widgetType);
  const isLegacyDataBlock =
    widgetType === 'kpi' || widgetType === 'table' || widgetType === 'form' || widgetType === 'kanban';

  const slots: Record<string, PageBlock[]> | undefined = meta?.slotKeys
    ? Object.fromEntries(meta.slotKeys.map((k) => [k, []]))
    : undefined;

  const base: PageBlock = {
    id: nextBlockId('blk'),
    type: isLegacyDataBlock ? widgetType : widgetType === 'reusable_instance' ? 'reusable' : 'widget',
    widgetType,
    title: meta?.defaultTitle ?? 'Widget',
    collectionId,
    span24: meta?.defaultSpan24 ?? 12,
    colSpan: meta?.defaultColSpan ?? 2,
    showCreateButton: widgetType === 'table' ? true : undefined,
    kpiConfig:
      widgetType === 'kpi'
        ? { aggregation: 'count', format: 'number' }
        : undefined,
    props: meta ? JSON.parse(JSON.stringify(meta.defaultProps)) : {},
    children: meta?.isContainer && !meta.slotKeys ? [] : undefined,
    slots,
    styleConfig: {},
    ...overrides,
  };

  return base;
}

// ======================== RECURSIVE TREE MUTATION HELPERS ========================

export function findBlockInTree(blocks: PageBlock[], id: string): PageBlock | null {
  for (const b of blocks) {
    if (b.id === id) return b;
    if (b.children) {
      const found = findBlockInTree(b.children, id);
      if (found) return found;
    }
    if (b.slots) {
      for (const slotList of Object.values(b.slots)) {
        const found = findBlockInTree(slotList, id);
        if (found) return found;
      }
    }
  }
  return null;
}

export function updateBlockInTree(blocks: PageBlock[], updated: PageBlock): PageBlock[] {
  return blocks.map((b) => {
    if (b.id === updated.id) {
      return updated;
    }
    const nextChildren = b.children ? updateBlockInTree(b.children, updated) : undefined;
    const nextSlots = b.slots
      ? Object.fromEntries(
          Object.entries(b.slots).map(([k, list]) => [k, updateBlockInTree(list, updated)])
        )
      : undefined;
    return {
      ...b,
      ...(nextChildren !== undefined ? { children: nextChildren } : {}),
      ...(nextSlots !== undefined ? { slots: nextSlots } : {}),
    };
  });
}

export function deleteBlockFromTree(blocks: PageBlock[], targetId: string): PageBlock[] {
  return blocks
    .filter((b) => b.id !== targetId)
    .map((b) => ({
      ...b,
      ...(b.children ? { children: deleteBlockFromTree(b.children, targetId) } : {}),
      ...(b.slots
        ? {
            slots: Object.fromEntries(
              Object.entries(b.slots).map(([k, list]) => [k, deleteBlockFromTree(list, targetId)])
            ),
          }
        : {}),
    }));
}

export function insertBlockInTree(
  blocks: PageBlock[],
  newBlock: PageBlock,
  targetParentId?: string,
  targetSlot?: string,
  insertIndex?: number
): PageBlock[] {
  if (!targetParentId) {
    const copy = [...blocks];
    if (insertIndex !== undefined && insertIndex >= 0 && insertIndex <= copy.length) {
      copy.splice(insertIndex, 0, newBlock);
    } else {
      copy.push(newBlock);
    }
    return copy;
  }

  return blocks.map((b) => {
    if (b.id === targetParentId) {
      if (targetSlot) {
        const existingSlot = b.slots?.[targetSlot] ?? [];
        const nextSlot = [...existingSlot];
        if (insertIndex !== undefined && insertIndex >= 0 && insertIndex <= nextSlot.length) {
          nextSlot.splice(insertIndex, 0, newBlock);
        } else {
          nextSlot.push(newBlock);
        }
        return {
          ...b,
          slots: {
            ...(b.slots ?? {}),
            [targetSlot]: nextSlot,
          },
        };
      }
      const existingChildren = b.children ?? [];
      const nextChildren = [...existingChildren];
      if (insertIndex !== undefined && insertIndex >= 0 && insertIndex <= nextChildren.length) {
        nextChildren.splice(insertIndex, 0, newBlock);
      } else {
        nextChildren.push(newBlock);
      }
      return {
        ...b,
        children: nextChildren,
      };
    }

    return {
      ...b,
      ...(b.children
        ? {
            children: insertBlockInTree(
              b.children,
              newBlock,
              targetParentId,
              targetSlot,
              insertIndex
            ),
          }
        : {}),
      ...(b.slots
        ? {
            slots: Object.fromEntries(
              Object.entries(b.slots).map(([k, list]) => [
                k,
                insertBlockInTree(list, newBlock, targetParentId, targetSlot, insertIndex),
              ])
            ),
          }
        : {}),
    };
  });
}

export function isDescendantOf(
  blocks: PageBlock[],
  ancestorId: string,
  potentialDescendantId: string
): boolean {
  const ancestor = findBlockInTree(blocks, ancestorId);
  if (!ancestor) return false;
  return Boolean(findBlockInTree([...(ancestor.children ?? []), ...Object.values(ancestor.slots ?? {}).flat()], potentialDescendantId));
}

export function moveBlockToTarget(
  blocks: PageBlock[],
  sourceBlockId: string,
  targetParentId?: string,
  targetSlot?: string,
  targetIndex?: number
): PageBlock[] {
  if (sourceBlockId === targetParentId) return blocks;
  if (targetParentId && isDescendantOf(blocks, sourceBlockId, targetParentId)) {
    return blocks;
  }
  const sourceBlock = findBlockInTree(blocks, sourceBlockId);
  if (!sourceBlock) return blocks;
  const withoutSource = deleteBlockFromTree(blocks, sourceBlockId);
  return insertBlockInTree(withoutSource, sourceBlock, targetParentId, targetSlot, targetIndex);
}

export function moveSiblingBlock(
  blocks: PageBlock[],
  blockId: string,
  delta: -1 | 1
): PageBlock[] {
  const idx = blocks.findIndex((b) => b.id === blockId);
  if (idx !== -1) {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= blocks.length) return blocks;
    const copy = [...blocks];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    return copy;
  }
  return blocks.map((b) => ({
    ...b,
    ...(b.children ? { children: moveSiblingBlock(b.children, blockId, delta) } : {}),
    ...(b.slots
      ? {
          slots: Object.fromEntries(
            Object.entries(b.slots).map(([k, list]) => [k, moveSiblingBlock(list, blockId, delta)])
          ),
        }
      : {}),
  }));
}

// ======================== THEME PRESETS & SAFE CSS SANITIZER ========================

export const DEFAULT_APP_THEME: AppRuntimeTheme = {
  presetId: 'corporate_slate',
  name: 'Corporate Slate',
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
  customCss: `/* Scoped to App Runtime Canvas */\n.cg-card-elevated {\n  border-color: #cbd5e1;\n  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.05);\n}`,
};

export const APP_THEME_PRESETS: AppRuntimeTheme[] = [
  DEFAULT_APP_THEME,
  {
    presetId: 'precision_indigo',
    name: 'Precision Indigo',
    primaryColor: '#4f46e5',
    accentColor: '#0284c7',
    canvasBg: '#f5f7ff',
    surfaceBg: '#ffffff',
    borderColor: '#e0e7ff',
    textColor: '#1e1b4b',
    mutedTextColor: '#6366f1',
    borderRadiusPx: 12,
    density: 'comfortable',
    fontFamily: 'inter',
    customCss: '',
  },
  {
    presetId: 'emerald_ops',
    name: 'Emerald Operations',
    primaryColor: '#0f766e',
    accentColor: '#2563eb',
    canvasBg: '#f3faf8',
    surfaceBg: '#ffffff',
    borderColor: '#ccfbf1',
    textColor: '#042f2e',
    mutedTextColor: '#475569',
    borderRadiusPx: 8,
    density: 'compact',
    fontFamily: 'system',
    customCss: '',
  },
  {
    presetId: 'warm_editorial',
    name: 'Warm Editorial',
    primaryColor: '#c2410c',
    accentColor: '#0369a1',
    canvasBg: '#fafaf9',
    surfaceBg: '#ffffff',
    borderColor: '#e7e5e4',
    textColor: '#1c1917',
    mutedTextColor: '#78716c',
    borderRadiusPx: 6,
    density: 'spacious',
    fontFamily: 'serif',
    customCss: '',
  },
];

const SAFE_CSS_PROP_RE = /^[a-z-]{2,40}$/i;

export function sanitizeRuntimeCssText(rawCss: string): string {
  if (!rawCss || typeof rawCss !== 'string') return '';
  // Strip dangerous vectors: comments, @import, expression(), javascript:, html tags, url(...)
  const stripped = rawCss
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/@import[^;]*;?/gi, '')
    .replace(/@charset[^;]*;?/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/url\s*\([^)]*\)/gi, 'none')
    .replace(/behavior\s*:[^;]*;?/gi, '');

  return stripped;
}

export function parseInlineCssDeclarations(rawCss: string): Record<string, string> {
  const safe = sanitizeRuntimeCssText(rawCss);
  const out: Record<string, string> = {};
  safe.split(';').forEach((pair) => {
    const idx = pair.indexOf(':');
    if (idx <= 0) return;
    const prop = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (!SAFE_CSS_PROP_RE.test(prop) || !val) return;
    // Convert kebab-case to camelCase for React CSSProperties safely
    const camel = prop.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
    out[camel] = val;
  });
  return out;
}

export function buildScopedThemeCss(theme: AppRuntimeTheme, blocks: PageBlock[]): string {
  const parts: string[] = [];
  const safeThemeCss = sanitizeRuntimeCssText(theme.customCss || '');
  if (safeThemeCss.trim()) {
    // Prefix standalone selectors with [data-coregrid-runtime]
    const scopedRules = safeThemeCss.replace(
      /(^|\})\s*([^{}@]+)\{/g,
      (_, prefix: string, selector: string) => {
        const cleanSel = selector
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => (s.includes('[data-coregrid-runtime]') ? s : `[data-coregrid-runtime] ${s}`))
          .join(', ');
        return `${prefix}\n${cleanSel} {`;
      }
    );
    parts.push(scopedRules);
  }

  const collectBlockCss = (list: PageBlock[]) => {
    for (const b of list) {
      if (b.customCss && b.customCss.trim()) {
        const safe = sanitizeRuntimeCssText(b.customCss).trim();
        if (safe.includes('{')) {
          parts.push(
            safe.replace(/(^|\})\s*([^{}@]+)\{/g, (_, pre: string, sel: string) => {
              const scopedSel = sel
                .split(',')
                .map((s) => `[data-block-id="${b.id}"] ${s.trim()}`)
                .join(', ');
              return `${pre}\n${scopedSel} {`;
            })
          );
        } else {
          parts.push(`[data-block-id="${b.id}"] { ${safe} }`);
        }
      }
      if (b.children) collectBlockCss(b.children);
      if (b.slots) Object.values(b.slots).forEach(collectBlockCss);
    }
  };
  collectBlockCss(blocks);
  return parts.join('\n');
}

// ======================== OUTSYSTEMS SCREEN TEMPLATES & COMPOSITE BLOCKS ========================

export interface ScreenTemplateDefinition {
  id: string;
  name: string;
  description: string;
  category: string;
  buildBlocks: (workspace: CoreGridWorkspace) => PageBlock[];
}

export const SCREEN_TEMPLATES: ScreenTemplateDefinition[] = [
  {
    id: 'tpl_iot_fleet_telemetry',
    name: 'IoT Fleet Telemetry & Edge Monitor',
    description: 'Live MQTT broker alert, cluster filter, sensor latency/thermal gauges, 24h telemetry trend chart, device fleet table & provisioning QR.',
    category: 'IoT',
    buildBlocks: () => [
      createBlockFromWidget('alert', '', {
        title: 'MQTT Broker Status',
        span24: 24,
        props: {
          severity: 'success',
          message: 'MQTT Edge Stream Connected · Broker TLS 1.3 (14ms avg latency)',
          description: 'Telemetry payloads from 128 active edge gateways are routed into Flow Engine & Rule Matrix.',
          closable: true,
          showIcon: true,
        },
      }),
      createBlockFromWidget('flex', '', {
        title: 'IoT Fleet Header',
        span24: 24,
        props: { direction: 'row', justify: 'between', align: 'center', wrap: true, gap: 12 },
        children: [
          createBlockFromWidget('segmented', '', {
            title: 'Gateway Cluster',
            span24: 12,
            props: {
              options: ['All Gateways', 'Cold Chain', 'Factory Floor', 'Solar Grid'],
              defaultValue: 'All Gateways',
              block: false,
            },
          }),
          createBlockFromWidget('space', '', {
            title: 'Quick Commands',
            span24: 12,
            props: { direction: 'horizontal', size: 'sm', wrap: true },
            children: [
              createBlockFromWidget('badge', '', {
                title: 'Stream Heartbeat',
                span24: 6,
                props: { label: 'Live Nodes', count: 128, overflowCount: 999, dot: false, status: 'processing', statusText: 'Telemetry Stream' },
              }),
              createBlockFromWidget('button', '', {
                title: 'Ping Gateways',
                span24: 6,
                props: { text: 'Ping All Gateways', variant: 'primary', iconName: 'Activity', actionType: 'show_message', actionPayload: 'MQTT ping broadcast sent to 128 gateways.' },
              }),
            ],
          }),
        ],
      }),
      createBlockFromWidget('grid', '', {
        title: 'IoT Telemetry KPIs & Gauges',
        span24: 24,
        props: { gutter: 14, align: 'stretch' },
        children: [
          createBlockFromWidget('statistic', '', {
            title: 'Messages / Min',
            span24: 6,
            props: { value: 4820, prefix: '', suffix: ' msg/m', trend: '+12.4%', trendDirection: 'up', precision: 0 },
          }),
          createBlockFromWidget('statistic', '', {
            title: 'Packet Delivery SLA',
            span24: 6,
            props: { value: 99.8, prefix: '', suffix: '%', trend: '+0.3%', trendDirection: 'up', precision: 1 },
          }),
          createBlockFromWidget('gauge', '', {
            title: 'Core Hub Thermal (°C)',
            span24: 6,
            props: { value: 64, min: 0, max: 110, unit: '°C', label: 'Nominal < 75°C', warningThreshold: 70, goodThreshold: 85 },
          }),
          createBlockFromWidget('gauge', '', {
            title: 'Edge Humidity (%)',
            span24: 6,
            props: { value: 46, min: 0, max: 100, unit: '%', label: 'Optimal Range 35–60%', warningThreshold: 40, goodThreshold: 70 },
          }),
        ],
      }),
      createBlockFromWidget('chart', '', {
        title: '24h Sensor Payload & Thermal Trend',
        span24: 15,
        props: {
          chartType: 'area',
          series: [
            { label: '00:00', value: 42, color: '#2563eb' },
            { label: '04:00', value: 39, color: '#2563eb' },
            { label: '08:00', value: 58, color: '#2563eb' },
            { label: '12:00', value: 74, color: '#0f766e' },
            { label: '16:00', value: 69, color: '#0f766e' },
            { label: '20:00', value: 54, color: '#2563eb' },
          ],
        },
      }),
      createBlockFromWidget('timeline', '', {
        title: 'Live Edge Alerts & MQTT Events',
        span24: 9,
        props: {
          bindFlowLogs: false,
          items: [
            { time: '14:22', title: 'GW-JKT-04 Heartbeat OK', detail: 'RSSI -58 dBm · Battery 94%', tone: 'emerald' },
            { time: '14:18', title: 'Cold-Room #2 Temp Spike', detail: 'Auto-trigger cooling relay via MQTT', tone: 'amber' },
            { time: '14:05', title: 'Firmware v3.4.2 Verified', detail: '18 edge nodes updated cleanly', tone: 'blue' },
          ],
        },
      }),
      createBlockFromWidget('table', '', {
        title: 'Connected IoT Devices & Edge Gateways',
        span24: 18,
        props: {
          mode: 'static',
          columns: ['Device ID', 'Zone', 'Temp', 'Battery', 'Firmware', 'Status'],
          rows: [
            { id: 'd1', 'Device ID': 'GW-JKT-01', Zone: 'Cold Storage A', Temp: '-18.2°C', Battery: '96%', Firmware: 'v3.4.2', Status: 'Online' },
            { id: 'd2', 'Device ID': 'GW-SBY-04', Zone: 'Assembly Line 2', Temp: '42.6°C', Battery: 'AC Power', Firmware: 'v3.4.2', Status: 'Online' },
            { id: 'd3', 'Device ID': 'SN-BDG-19', Zone: 'Solar Roof B', Temp: '36.1°C', Battery: '78%', Firmware: 'v3.4.1', Status: 'Warning' },
            { id: 'd4', 'Device ID': 'GW-MDN-07', Zone: 'Warehouse Gate', Temp: '26.4°C', Battery: '88%', Firmware: 'v3.4.2', Status: 'Online' },
          ],
        },
      }),
      createBlockFromWidget('qrcode', '', {
        title: 'Mobile Edge Provisioning',
        span24: 6,
        props: {
          value: 'mqtts://edge.coregrid.io:8883/provision/fleet-01',
          size: 132,
          fgColor: '#0f172a',
          status: 'active',
          caption: 'Scan to pair new field sensor',
        },
      }),
    ],
  },
  {
    id: 'tpl_iot_cold_chain',
    name: 'IoT Cold-Chain & Warehouse Sensors',
    description: 'Layout Shell with Facility Zone Tree, thermal/humidity gauges, excursion table, emergency relay control & calibration calendar.',
    category: 'IoT',
    buildBlocks: () => [
      createBlockFromWidget('layout', '', {
        title: 'Cold-Chain Command Shell',
        span24: 24,
        props: { showHeader: true, showSider: true, showFooter: false, siderWidth: 220 },
        slots: {
          header: [
            createBlockFromWidget('typography', '', {
              title: 'Header',
              span24: 16,
              props: { variant: 'h3', text: 'Cold-Chain Telemetry & Excursion Monitor', subText: '' },
            }),
            createBlockFromWidget('popconfirm', '', {
              title: 'Defrost Cycle',
              span24: 8,
              props: { buttonLabel: 'Trigger Defrost Relay', confirmTitle: 'Dispatch MQTT defrost command to Zone A?', okText: 'Dispatch', cancelText: 'Cancel', danger: true },
            }),
          ],
          sider: [
            createBlockFromWidget('tree', '', {
              title: 'Facility Zones',
              span24: 24,
              props: {
                bindOrgGroups: false,
                checkable: true,
                nodes: [
                  {
                    id: 'hub1',
                    label: 'Jakarta Cold Hub',
                    children: [
                      { id: 'cr1', label: 'Chiller Room -20°C' },
                      { id: 'cr2', label: 'Pharma Vault 2–8°C' },
                    ],
                  },
                  {
                    id: 'hub2',
                    label: 'Surabaya Depot',
                    children: [
                      { id: 'cr3', label: 'Blast Freezer -30°C' },
                      { id: 'cr4', label: 'Loading Dock Bay' },
                    ],
                  },
                ],
              },
            }),
          ],
          content: [
            createBlockFromWidget('grid', '', {
              title: 'Zone Telemetry',
              span24: 24,
              children: [
                createBlockFromWidget('gauge', '', {
                  title: 'Chiller Core Temp',
                  span24: 8,
                  props: { value: 19, min: 0, max: 40, unit: '°C Δ', label: 'Target < 22°C delta', warningThreshold: 25, goodThreshold: 15 },
                }),
                createBlockFromWidget('progress', '', {
                  title: 'Compressor Duty Cycle',
                  span24: 8,
                  props: { variant: 'circle', percent: 68, status: 'active', showInfo: true, label: 'Compressor Load' },
                }),
                createBlockFromWidget('statistic', '', {
                  title: 'Door Open Events (Today)',
                  span24: 8,
                  props: { value: 14, suffix: ' events', trend: '-18%', trendDirection: 'up', precision: 0 },
                }),
              ],
            }),
            createBlockFromWidget('chart', '', {
              title: 'Power Load by Cooling Zone',
              span24: 12,
              props: {
                chartType: 'donut',
                series: [
                  { label: 'Chiller -20°C', value: 44, color: '#2563eb' },
                  { label: 'Pharma 4°C', value: 28, color: '#0f766e' },
                  { label: 'Blast Freezer', value: 28, color: '#4f46e5' },
                ],
              },
            }),
            createBlockFromWidget('calendar', '', {
              title: 'Sensor Calibration Schedule',
              span24: 12,
              props: {
                events: [
                  { day: 4, title: 'Probe Calib #1', tone: 'blue' },
                  { day: 15, title: 'ISO Audit', tone: 'emerald' },
                  { day: 22, title: 'Battery Swap', tone: 'amber' },
                ],
              },
            }),
          ],
          footer: [],
        },
      }),
    ],
  },
  {
    id: 'tpl_iot_smart_factory',
    name: 'IoT Smart Factory & PLC Control Room',
    description: 'Industrial OEE gauges, live actuator switches & speed sliders, line shift carousel, predictive maintenance chart & fault accordion.',
    category: 'IoT',
    buildBlocks: () => [
      createBlockFromWidget('breadcrumb', '', {
        title: 'Plant Location',
        span24: 24,
        props: {
          separator: '/',
          items: [
            { label: 'Plant Alpha', targetPageId: '' },
            { label: 'Assembly Line 3', targetPageId: '' },
            { label: 'PLC Telemetry & Actuators', targetPageId: '' },
          ],
        },
      }),
      createBlockFromWidget('carousel', '', {
        title: 'Shift Production Highlights',
        span24: 24,
        props: {
          autoplay: false,
          slides: [
            { title: 'Line 3 — Overall Equipment Effectiveness (OEE)', subtitle: 'Zero unplanned stops across 14 hours continuous run', accent: '#0f766e', metric: '91.4% OEE' },
            { title: 'CNC Spindle Vibration Telemetry', subtitle: 'Harmonic variance remains inside ISO-10816 Zone A', accent: '#1d4ed8', metric: '0.8 mm/s' },
            { title: 'Predictive Bearing Wear Model', subtitle: 'Next scheduled lubrication due in 118 operating hours', accent: '#4338ca', metric: 'MTBF 412h' },
          ],
        },
      }),
      createBlockFromWidget('grid', '', {
        title: 'PLC Machine Gauges',
        span24: 24,
        children: [
          createBlockFromWidget('gauge', '', {
            title: 'Line OEE (%)',
            span24: 8,
            props: { value: 91, min: 0, max: 100, unit: '%', label: 'Target ≥ 85%', warningThreshold: 70, goodThreshold: 85 },
          }),
          createBlockFromWidget('gauge', '', {
            title: 'Hydraulic Pressure (bar)',
            span24: 8,
            props: { value: 148, min: 0, max: 220, unit: ' bar', label: 'Safe Band 120–180', warningThreshold: 110, goodThreshold: 130 },
          }),
          createBlockFromWidget('gauge', '', {
            title: 'Motor Load (%)',
            span24: 8,
            props: { value: 73, min: 0, max: 100, unit: '%', label: '3-Phase Inverter Draw', warningThreshold: 60, goodThreshold: 70 },
          }),
        ],
      }),
      createBlockFromWidget('card', '', {
        title: 'Remote PLC Actuator Controls',
        span24: 10,
        props: { subtitle: 'Publishes retained command topics via MQTT Out', extraLabel: 'PLC-03', bordered: true, hoverable: false },
        children: [
          createBlockFromWidget('switch', '', {
            title: 'Main Conveyor Relay',
            span24: 24,
            props: { label: 'Conveyor Drive Enable', checkedLabel: 'RUN', uncheckedLabel: 'STOP', defaultChecked: true },
          }),
          createBlockFromWidget('switch', '', {
            title: 'Auto-Coolant Valve',
            span24: 24,
            props: { label: 'Automated Coolant Loop', checkedLabel: 'AUTO', uncheckedLabel: 'MAN', defaultChecked: true },
          }),
          createBlockFromWidget('slider', '', {
            title: 'Target Line Speed',
            span24: 24,
            props: { label: 'Conveyor Speed Setpoint (%)', min: 0, max: 100, step: 5, defaultValue: 80, unit: '%' },
          }),
          createBlockFromWidget('popconfirm', '', {
            title: 'Commit Setpoint',
            span24: 24,
            props: { buttonLabel: 'Write Setpoint to PLC', confirmTitle: 'Send updated setpoint to Line 3 PLC?', okText: 'Write PLC', cancelText: 'Cancel', danger: false },
          }),
        ],
      }),
      createBlockFromWidget('chart', '', {
        title: 'Vibration & Bearing Health (mm/s)',
        span24: 14,
        props: {
          chartType: 'line',
          series: [
            { label: '08h', value: 12, color: '#2563eb' },
            { label: '10h', value: 15, color: '#2563eb' },
            { label: '12h', value: 14, color: '#2563eb' },
            { label: '14h', value: 19, color: '#d97706' },
            { label: '16h', value: 16, color: '#0f766e' },
          ],
        },
      }),
      createBlockFromWidget('collapse', '', {
        title: 'PLC Runbooks & Fault Diagnostics',
        span24: 24,
        props: {
          accordion: true,
          panels: [
            { key: 'panel_1', title: 'Error E-402: Thermal Interlock Procedure', summary: 'Flow Engine pauses Line 3 batch, opens coolant bypass, and notifies Plant Engineer via Telegram.' },
            { key: 'panel_2', title: 'Scheduled Maintenance & Calibration Checklist', summary: 'Verify proximity encoders and hydraulic pressure transducers every 500 run-hours.' },
          ],
        },
      }),
    ],
  },
  {
    id: 'tpl_iot_smart_energy',
    name: 'IoT Smart Energy & Solar Microgrid',
    description: 'Solar generation KPIs, Battery SoC Gauge, Zone Consumption TreeMap, Grid Feed-in Area Chart & Inverter Health List.',
    category: 'IoT',
    buildBlocks: () => [
      createBlockFromWidget('flex', '', {
        title: 'Microgrid Top Bar',
        span24: 24,
        props: { direction: 'row', justify: 'between', align: 'center', wrap: true, gap: 12 },
        children: [
          createBlockFromWidget('typography', '', {
            title: 'Microgrid Title',
            span24: 14,
            props: { variant: 'h2', text: 'Solar Microgrid & ESS Telemetry', subText: 'Real-time inverter metrics, battery state-of-charge, and facility load balancing.', editable: true },
          }),
          createBlockFromWidget('dropdown', '', {
            title: 'Grid Actions',
            span24: 6,
            props: {
              buttonLabel: 'Grid Mode: Hybrid',
              trigger: 'click',
              items: [
                { key: 'hybrid', label: 'Switch to Hybrid Mode' },
                { key: 'island', label: 'Island / Off-Grid Mode' },
                { key: 'export', label: 'Download kWh Telemetry CSV' },
              ],
            },
          }),
        ],
      }),
      createBlockFromWidget('grid', '', {
        title: 'Power Metrics',
        span24: 24,
        children: [
          createBlockFromWidget('statistic', '', {
            title: 'PV Solar Output',
            span24: 6,
            props: { value: 428.6, suffix: ' kW', trend: '+9.2%', trendDirection: 'up', precision: 1 },
          }),
          createBlockFromWidget('statistic', '', {
            title: 'Facility Load',
            span24: 6,
            props: { value: 312.4, suffix: ' kW', trend: '-4.1%', trendDirection: 'down', precision: 1 },
          }),
          createBlockFromWidget('gauge', '', {
            title: 'Battery Bank SoC',
            span24: 6,
            props: { value: 86, min: 0, max: 100, unit: '%', label: '2.4 MWh LiFePO4 Reserve', warningThreshold: 30, goodThreshold: 70 },
          }),
          createBlockFromWidget('progress', '', {
            title: 'Renewable Mix Today',
            span24: 6,
            props: { variant: 'dashboard', percent: 79, status: 'success', showInfo: true, label: 'Clean Energy Share' },
          }),
        ],
      }),
      createBlockFromWidget('treemap', '', {
        title: 'Energy Consumption by Facility Zone (kWh)',
        span24: 12,
        props: {
          items: [
            { label: 'Chiller Plant', value: 480, color: '#2563eb' },
            { label: 'Production Hall', value: 360, color: '#0f766e' },
            { label: 'EV Fleet Chargers', value: 210, color: '#4f46e5' },
            { label: 'Data Center', value: 165, color: '#d97706' },
            { label: 'Admin Offices', value: 85, color: '#64748b' },
          ],
        },
      }),
      createBlockFromWidget('chart', '', {
        title: 'PV Generation Curve (kW)',
        span24: 12,
        props: {
          chartType: 'bar',
          series: [
            { label: '08h', value: 140, color: '#0284c7' },
            { label: '10h', value: 310, color: '#0f766e' },
            { label: '12h', value: 445, color: '#0f766e' },
            { label: '14h', value: 428, color: '#0f766e' },
            { label: '16h', value: 250, color: '#2563eb' },
          ],
        },
      }),
      createBlockFromWidget('list', '', {
        title: 'Smart Inverters & Meter Nodes',
        span24: 24,
        props: {
          items: [
            { title: 'INV-SOLAR-01 · Main Array', description: 'Output 218.4 kW · DC Bus 740V · Efficiency 98.4%', meta: 'ONLINE' },
            { title: 'INV-SOLAR-02 · Roof East', description: 'Output 210.2 kW · DC Bus 738V · Efficiency 98.1%', meta: 'ONLINE' },
            { title: 'ESS-BATT-01 · Container A', description: 'Charging +116.2 kW · Cell Temp 28.4°C', meta: 'CHARGING' },
          ],
        },
      }),
    ],
  },
  {
    id: 'tpl_iot_device_provisioning',
    name: 'IoT Device Onboarding & OTA Rollout',
    description: 'Guided provisioning steps, Splitter with onboarding form + firmware upload, hardware specs, OTA progress & QR badge.',
    category: 'IoT',
    buildBlocks: () => [
      createBlockFromWidget('steps', '', {
        title: 'Provisioning Pipeline',
        span24: 24,
        props: {
          direction: 'horizontal',
          current: 2,
          items: [
            { title: 'Claim Device EUI', description: 'Verify X.509 cert' },
            { title: 'Bind Site & Topic', description: 'Assign MQTT namespace' },
            { title: 'Push OTA Image', description: 'Signed firmware v3.4' },
            { title: 'Live Telemetry', description: 'Confirm heartbeat' },
          ],
        },
      }),
      createBlockFromWidget('splitter', '', {
        title: 'Provisioning Workbench',
        span24: 24,
        props: { orientation: 'horizontal', initialSplitPct: 55 },
        slots: {
          pane1: [
            createBlockFromWidget('card', '', {
              title: 'Register & Configure Edge Node',
              span24: 24,
              props: { subtitle: 'Push MQTT credentials and firmware target', bordered: true },
              children: [
                createBlockFromWidget('input', '', { title: 'Device EUI', span24: 24, props: { label: 'Hardware DevEUI / Serial', inputMode: 'text', placeholder: 'e.g. A84041-00018B92' } }),
                createBlockFromWidget('cascader', '', { title: 'Site Hierarchy', span24: 24 }),
                createBlockFromWidget('select', '', {
                  title: 'Broker Profile',
                  span24: 24,
                  props: { label: 'Target MQTT Broker', multiple: false, searchable: true, options: ['EMQX Production TLS', 'AWS IoT Core Asia', 'Local Mosquitto Edge'] },
                }),
                createBlockFromWidget('upload', '', {
                  title: 'OTA Firmware Binary',
                  span24: 24,
                  props: { label: 'Firmware Package (.bin / .uf2)', multiple: false, accept: '.bin,.uf2,.hex', hint: 'Drop signed OTA firmware bundle here' },
                }),
              ],
            }),
          ],
          pane2: [
            createBlockFromWidget('descriptions', '', {
              title: 'Hardware Profile',
              span24: 24,
              props: {
                bordered: true,
                columns: 2,
                items: [
                  { label: 'Chipset', value: 'ESP32-S3 / Industrial' },
                  { label: 'Protocol', value: 'MQTT 5.0 over TLS' },
                  { label: 'Heartbeat Interval', value: '15 seconds' },
                  { label: 'Secure Enclave', value: 'ATECC608B Verified' },
                ],
              },
            }),
            createBlockFromWidget('progress', '', {
              title: 'OTA Rollout Verification',
              span24: 24,
              props: { variant: 'line', percent: 85, status: 'active', showInfo: true, label: 'Chunk Flash Progress' },
            }),
            createBlockFromWidget('qrcode', '', {
              title: 'Claim Token QR',
              span24: 24,
              props: { value: 'COREGRID://IOT/CLAIM/A84041-00018B92', size: 120, fgColor: '#0f172a', status: 'active', caption: 'Technician QR Pairing Tag' },
            }),
          ],
        },
      }),
    ],
  },
  {
    id: 'tpl_ops_tower',
    name: 'Executive Operations Tower',
    description: 'Header Alert banner, 24-col KPI/Gauge/Progress row, Breakdown Chart, Flow Timeline & ACL-enforced Collection Table.',
    category: 'Dashboard',
    buildBlocks: (ws) => {
      const colId = ws.collections[0]?.id ?? '';
      return [
        createBlockFromWidget('alert', '', {
          title: 'Operations Status',
          span24: 24,
          props: {
            severity: 'info',
            message: 'Live Operations Tower synchronized with Rule Engine & Flow Engine.',
            description: 'Click UI Design Mode to customize layout, bind metrics, or save reusable blocks.',
            closable: true,
            showIcon: true,
          },
        }),
        createBlockFromWidget('grid', '', {
          title: 'KPI & Health Metrics Row',
          span24: 24,
          props: { gutter: 16, align: 'stretch' },
          children: [
            colId
              ? createBlockFromWidget('kpi', colId, {
                  title: `${ws.collections[0]?.name ?? 'Primary'} Total`,
                  span24: 6,
                })
              : createBlockFromWidget('statistic', '', { title: 'Active Requests', span24: 6 }),
            createBlockFromWidget('statistic', '', {
              title: 'Approval SLA',
              span24: 6,
              props: { value: 96.4, suffix: '%', trend: '+3.1%', trendDirection: 'up', precision: 1 },
            }),
            createBlockFromWidget('gauge', '', {
              title: 'Automation Coverage',
              span24: 6,
              props: { value: 84, min: 0, max: 100, unit: '%', label: 'Rule & Flow Hit Rate', warningThreshold: 50, goodThreshold: 75 },
            }),
            createBlockFromWidget('progress', '', {
              title: 'Cycle Progress',
              span24: 6,
              props: { variant: 'dashboard', percent: 78, status: 'active', showInfo: true, label: 'Sprint Target' },
            }),
          ],
        }),
        createBlockFromWidget('chart', colId, {
          title: 'Volume Breakdown',
          span24: 14,
          props: {
            chartType: 'bar',
            series: [
              { label: 'Ops', value: 64, color: '#2563eb' },
              { label: 'IT', value: 92, color: '#0f766e' },
              { label: 'Finance', value: 48, color: '#4f46e5' },
              { label: 'Logistics', value: 77, color: '#0284c7' },
            ],
          },
        }),
        createBlockFromWidget('timeline', '', {
          title: 'Recent Workflow Events',
          span24: 10,
          props: { bindFlowLogs: true },
        }),
        createBlockFromWidget('table', colId, {
          title: colId ? `${ws.collections[0]?.name} Records` : 'Operational Ledger',
          span24: 24,
        }),
      ];
    },
  },
  {
    id: 'tpl_soc_command',
    name: 'SOC Security & ACL Audit Center',
    description: 'Zero-trust posture gauge, auth anomaly chart, live audit timeline, incident modal & compliance descriptions.',
    category: 'Operations',
    buildBlocks: () => [
      createBlockFromWidget('alert', '', {
        title: 'Security Posture',
        span24: 24,
        props: {
          severity: 'warning',
          message: '2 elevated privilege requests pending Division Lead sign-off.',
          description: 'All API endpoints enforce Bearer/API-Key validation and Row-Level ACL predicates.',
          closable: true,
          showIcon: true,
        },
      }),
      createBlockFromWidget('grid', '', {
        title: 'Security Metrics',
        span24: 24,
        children: [
          createBlockFromWidget('statistic', '', { title: 'Verified Logins (24h)', span24: 6, props: { value: 1842, trend: '+6.8%', trendDirection: 'up' } }),
          createBlockFromWidget('statistic', '', { title: 'Blocked Requests', span24: 6, props: { value: 23, trend: '-14%', trendDirection: 'up' } }),
          createBlockFromWidget('gauge', '', { title: 'Security Score', span24: 6, props: { value: 94, min: 0, max: 100, unit: '/100', label: 'Zero-Trust Index', warningThreshold: 70, goodThreshold: 88 } }),
          createBlockFromWidget('progress', '', { title: 'MFA Adoption', span24: 6, props: { variant: 'circle', percent: 98, status: 'success', showInfo: true, label: 'Org Coverage' } }),
        ],
      }),
      createBlockFromWidget('chart', '', {
        title: 'Auth & ACL Evaluations by Hour',
        span24: 14,
        props: {
          chartType: 'bar',
          series: [
            { label: '08h', value: 210, color: '#2563eb' },
            { label: '10h', value: 380, color: '#2563eb' },
            { label: '12h', value: 295, color: '#2563eb' },
            { label: '14h', value: 440, color: '#0f766e' },
            { label: '16h', value: 310, color: '#2563eb' },
          ],
        },
      }),
      createBlockFromWidget('timeline', '', {
        title: 'Security Incident Stream',
        span24: 10,
        props: {
          items: [
            { time: '11:42', title: 'AES-256 Vault Key Rotated', detail: 'SMTP & Telegram secrets re-encrypted', tone: 'emerald' },
            { time: '10:15', title: 'Rate Limit Triggered', detail: 'Blocked unauthenticated webhook burst', tone: 'rose' },
            { time: '09:00', title: 'ACL Policy Snapshot Committed', detail: 'Finance & Ops hierarchy aligned', tone: 'blue' },
          ],
        },
      }),
    ],
  },
  {
    id: 'tpl_crm_customer_360',
    name: 'Customer & Vendor 360 Profile',
    description: 'Avatar header card, Tabbed profile with Descriptions, @Mentions review box, Attachments & Collection records.',
    category: 'Operations',
    buildBlocks: (ws) => {
      const colId = ws.collections[0]?.id ?? '';
      return [
        createBlockFromWidget('card', '', {
          title: 'Account Summary',
          span24: 24,
          props: { subtitle: 'Enterprise Strategic Partner', extraLabel: 'Verified SLA', bordered: true },
          children: [
            createBlockFromWidget('flex', '', {
              title: 'Profile Header',
              span24: 24,
              props: { direction: 'row', justify: 'between', align: 'center', wrap: true, gap: 12 },
              children: [
                createBlockFromWidget('avatar', '', { title: 'Account Owner', span24: 10, props: { mode: 'single', name: 'Siti Rahma', role: 'Account Director · Enterprise', status: 'online' } }),
                createBlockFromWidget('rate', '', { title: 'Partner Tier Rating', span24: 7, props: { label: 'SLA Performance', count: 5, defaultValue: 5 } }),
                createBlockFromWidget('tag', '', { title: 'Account Tags', span24: 7 }),
              ],
            }),
          ],
        }),
        createBlockFromWidget('tabs', '', {
          title: '360° Workspace Tabs',
          span24: 24,
          slots: {
            tab_1: [
              createBlockFromWidget('descriptions', colId, { title: 'Profile Specifications', span24: 14 }),
              createBlockFromWidget('mentions', '', { title: 'Internal Notes', span24: 10 }),
            ],
            tab_2: [
              createBlockFromWidget('table', colId, { title: 'Related Transactions', span24: 24 }),
            ],
            tab_3: [
              createBlockFromWidget('upload', '', { title: 'Contracts & Compliance Docs', span24: 24 }),
            ],
          },
        }),
      ];
    },
  },
  {
    id: 'tpl_master_detail',
    name: 'Master-Detail Split Workspace',
    description: 'OutSystems Layout Shell with Breadcrumb, resizable Splitter, List, Descriptions, and Tabbed Panels.',
    category: 'Workspace',
    buildBlocks: (ws) => {
      const colId = ws.collections[0]?.id ?? '';
      return [
        createBlockFromWidget('breadcrumb', '', {
          title: 'Path',
          span24: 24,
        }),
        createBlockFromWidget('splitter', '', {
          title: 'Master-Detail Split',
          span24: 24,
          slots: {
            pane1: [
              createBlockFromWidget('list', colId, {
                title: 'Directory Queue',
                span24: 24,
              }),
            ],
            pane2: [
              createBlockFromWidget('tabs', '', {
                title: 'Inspector Tabs',
                span24: 24,
                slots: {
                  tab_1: [createBlockFromWidget('descriptions', colId, { title: 'Entity Overview', span24: 24 })],
                  tab_2: [createBlockFromWidget('form', colId, { title: 'Edit / Create Entry', span24: 24 })],
                  tab_3: [createBlockFromWidget('timeline', '', { title: 'Audit Log', span24: 24 })],
                },
              }),
            ],
          },
        }),
      ];
    },
  },
  {
    id: 'tpl_wizard_intake',
    name: 'Multi-Step Intake Wizard',
    description: 'Steps header + Card containing 24-col Data Entry widgets (Select, Cascader, DatePicker, Slider, Upload, Submit).',
    category: 'Forms',
    buildBlocks: () => [
      createBlockFromWidget('steps', '', {
        title: 'Intake Steps',
        span24: 24,
      }),
      createBlockFromWidget('card', '', {
        title: 'Request Submission Form',
        span24: 24,
        children: [
          createBlockFromWidget('grid', '', {
            title: 'Form Fields Grid',
            span24: 24,
            props: { gutter: 16, align: 'top' },
            children: [
              createBlockFromWidget('input', '', { title: 'Title', span24: 12, props: { label: 'Request Subject', inputMode: 'text', placeholder: 'e.g. Q4 Cloud Expansion' } }),
              createBlockFromWidget('select', '', { title: 'Department', span24: 12 }),
              createBlockFromWidget('cascader', '', { title: 'Org Unit', span24: 12 }),
              createBlockFromWidget('date_picker', '', { title: 'Target Date', span24: 12 }),
              createBlockFromWidget('slider', '', { title: 'Confidence', span24: 12 }),
              createBlockFromWidget('rate', '', { title: 'Priority Score', span24: 12 }),
              createBlockFromWidget('upload', '', { title: 'Attachments', span24: 24 }),
            ],
          }),
          createBlockFromWidget('flex', '', {
            title: 'Form Actions',
            span24: 24,
            props: { direction: 'row', justify: 'end', align: 'center', wrap: true, gap: 10 },
            children: [
              createBlockFromWidget('popconfirm', '', { title: 'Reset Action', span24: 6, props: { buttonLabel: 'Reset Draft', confirmTitle: 'Discard current inputs?', okText: 'Reset', cancelText: 'Keep', danger: false } }),
              createBlockFromWidget('button', '', { title: 'Submit Button', span24: 6, props: { text: 'Submit Request', variant: 'primary', actionType: 'show_notification', actionPayload: 'Intake request validated and queued.' } }),
            ],
          }),
        ],
      }),
    ],
  },
  {
    id: 'tpl_analytics_showcase',
    name: 'Analytics, TreeMap & Gauge Hub',
    description: 'Segmented control, Carousel highlights, Area Chart, TreeMap, Gauge, Calendar, and QRCode.',
    category: 'Analytics',
    buildBlocks: (ws) => {
      const colId = ws.collections[0]?.id ?? '';
      return [
        createBlockFromWidget('flex', '', {
          title: 'Analytics Toolbar',
          span24: 24,
          props: { direction: 'row', justify: 'between', align: 'center', wrap: true, gap: 12 },
          children: [
            createBlockFromWidget('typography', '', { title: 'Header', span24: 12, props: { variant: 'h2', text: 'Operational Analytics Hub', subText: 'Real-time charts, gauges, and spatial allocation breakdowns.' } }),
            createBlockFromWidget('segmented', '', { title: 'Timeframe', span24: 8 }),
          ],
        }),
        createBlockFromWidget('chart', colId, {
          title: 'Category Distribution',
          span24: 14,
          props: { chartType: 'area', series: [{ label: 'W1', value: 32, color: '#2563eb' }, { label: 'W2', value: 55, color: '#2563eb' }, { label: 'W3', value: 49, color: '#2563eb' }, { label: 'W4', value: 84, color: '#0f766e' }, { label: 'W5', value: 93, color: '#0f766e' }] },
        }),
        createBlockFromWidget('gauge', '', { title: 'Throughput Meter', span24: 10 }),
        createBlockFromWidget('treemap', colId, { title: 'Resource Allocation TreeMap', span24: 12 }),
        createBlockFromWidget('calendar', '', { title: 'Milestone Calendar', span24: 12 }),
        createBlockFromWidget('carousel', '', { title: 'Executive Briefings', span24: 16 }),
        createBlockFromWidget('qrcode', '', { title: 'Mobile Companion QR', span24: 8 }),
      ];
    },
  },
  {
    id: 'tpl_recruitment_pipeline',
    name: 'Recruitment Management & Hiring Pipeline',
    description: 'Talent KPIs, hiring funnel progress, interview calendar, candidate pipeline table & interview schedule timeline.',
    category: 'Operations',
    buildBlocks: (ws) => {
      const colId = ws.collections[0]?.id ?? '';
      return [
        createBlockFromWidget('grid', '', {
          title: 'Hiring KPIs',
          span24: 24,
          props: { gutter: 14, align: 'stretch' },
          children: [
            createBlockFromWidget('statistic', '', { title: 'Open Requisitions', span24: 6, props: { value: 12, suffix: ' roles', trend: '+3', trendDirection: 'up', precision: 0 } }),
            createBlockFromWidget('statistic', '', { title: 'Active Candidates', span24: 6, props: { value: 84, suffix: '', trend: '+18%', trendDirection: 'up', precision: 0 } }),
            createBlockFromWidget('progress', '', { title: 'Offer Acceptance Rate', span24: 6, props: { variant: 'circle', percent: 89, status: 'success', showInfo: true, label: 'Offer Yield' } }),
            createBlockFromWidget('gauge', '', { title: 'Avg Candidate Fit', span24: 6, props: { value: 82, min: 0, max: 100, unit: '%', label: 'Screening Score', warningThreshold: 60, goodThreshold: 75 } }),
          ],
        }),
        createBlockFromWidget('chart', colId, {
          title: 'Hiring Funnel Conversion',
          span24: 14,
          props: {
            chartType: 'bar',
            series: [
              { label: 'Applied', value: 84, color: '#64748b' },
              { label: 'Screening', value: 46, color: '#0284c7' },
              { label: 'Technical', value: 22, color: '#4f46e5' },
              { label: 'Offer', value: 9, color: '#0f766e' },
            ],
          },
        }),
        createBlockFromWidget('calendar', '', {
          title: 'Interview Calendar',
          span24: 10,
          props: {
            events: [
              { day: 8, title: 'Backend Panel', tone: 'blue' },
              { day: 12, title: 'Final Offer Sync', tone: 'emerald' },
              { day: 18, title: 'Campus Hiring', tone: 'amber' },
            ],
          },
        }),
        createBlockFromWidget('table', colId, {
          title: 'Candidate Pipeline',
          span24: 24,
          props: {
            mode: 'static',
            columns: ['Candidate', 'Role', 'Fit Score', 'Stage', 'Interviewer'],
            rows: [
              { id: 'r1', Candidate: 'Nadia Kusuma', Role: 'Senior Platform Engineer', 'Fit Score': '92/100', Stage: 'Final Offer', Interviewer: 'Elena Vance' },
              { id: 'r2', Candidate: 'Rizky Pratama', Role: 'Senior Platform Engineer', 'Fit Score': '84/100', Stage: 'Technical Interview', Interviewer: 'Marcus Chen' },
              { id: 'r3', Candidate: 'Dimas Saputra', Role: 'IoT Field Lead', 'Fit Score': '76/100', Stage: 'Screening', Interviewer: 'HR Lead' },
            ],
          },
        }),
      ];
    },
  },
  {
    id: 'tpl_asset_opname_audit',
    name: 'Asset Opname & Physical Audit Center',
    description: 'Asset count KPIs, audit completion gauge, category allocation TreeMap, QR tag scanner & fixed asset verification table.',
    category: 'Dashboard',
    buildBlocks: (ws) => {
      const colId = ws.collections[0]?.id ?? '';
      return [
        createBlockFromWidget('grid', '', {
          title: 'Asset Opname KPIs',
          span24: 24,
          props: { gutter: 14, align: 'stretch' },
          children: [
            createBlockFromWidget('statistic', '', { title: 'Total Assets Counted', span24: 6, props: { value: 418, suffix: ' units', trend: '+94%', trendDirection: 'up', precision: 0 } }),
            createBlockFromWidget('statistic', '', { title: 'Variances Flagged', span24: 6, props: { value: 6, suffix: ' items', trend: '-40%', trendDirection: 'up', precision: 0 } }),
            createBlockFromWidget('gauge', '', { title: 'Audit Completion', span24: 6, props: { value: 88, min: 0, max: 100, unit: '%', label: 'Physical Count Progress', warningThreshold: 60, goodThreshold: 80 } }),
            createBlockFromWidget('qrcode', '', { title: 'Asset Tag Scanner', span24: 6, props: { value: 'COREGRID://OPNAME/BATCH-Q4', size: 112, fgColor: '#0f172a', status: 'active', caption: 'Scan QR tag to verify' } }),
          ],
        }),
        createBlockFromWidget('treemap', colId, {
          title: 'Asset Value by Category ($k)',
          span24: 12,
          props: {
            items: [
              { label: 'Industrial Machinery', value: 485, color: '#0284c7' },
              { label: 'Fleet Vehicles', value: 310, color: '#0f766e' },
              { label: 'IT Hardware', value: 196, color: '#2563eb' },
              { label: 'Lab Instruments', value: 89, color: '#d97706' },
            ],
          },
        }),
        createBlockFromWidget('timeline', '', {
          title: 'Opname Audit Feed',
          span24: 12,
          props: {
            items: [
              { time: '11:20', title: 'AST-IT-0101 Verified', detail: 'HQ Jakarta · Scanned by Clara Vance', tone: 'emerald' },
              { time: '10:45', title: 'AST-LAB-0302 Discrepancy', detail: 'Condition degraded — RMA ticket opened', tone: 'rose' },
              { time: '09:15', title: 'Batch OPN-2026-Q4-BDG Started', detail: 'Warehouse Bandung · 64 items queued', tone: 'blue' },
            ],
          },
        }),
        createBlockFromWidget('table', colId, {
          title: 'Asset Opname Ledger',
          span24: 24,
          props: {
            mode: 'static',
            columns: ['Asset Tag', 'Asset Name', 'Location', 'Condition', 'Opname Status'],
            rows: [
              { id: 'a1', 'Asset Tag': 'AST-IT-0101', 'Asset Name': 'MacBook Pro 16 M4', Location: 'HQ Jakarta', Condition: 'Good', 'Opname Status': 'Verified' },
              { id: 'a2', 'Asset Tag': 'AST-MCH-0204', 'Asset Name': 'CNC 5-Axis Milling Unit', Location: 'Plant Surabaya', Condition: 'Good', 'Opname Status': 'Verified' },
              { id: 'a3', 'Asset Tag': 'AST-LAB-0302', 'Asset Name': 'Thermal Calibration Probe', Location: 'Warehouse Bandung', Condition: 'Damaged', 'Opname Status': 'Discrepancy' },
            ],
          },
        }),
      ];
    },
  },
  {
    id: 'tpl_clinic_triage_splitter',
    name: 'Clinic Triage Splitter & Vitals Inspector',
    description: 'Breadcrumb + Alert banner + Resizable Splitter pairing patient queue List & Calendar with tabbed Descriptions, Gauge, Radio, Slider & Popconfirm.',
    category: 'Operations',
    buildBlocks: () => [
      createBlockFromWidget('breadcrumb', '', {
        title: 'Clinical Breadcrumb',
        span24: 24,
        props: {
          separator: '/',
          items: [
            { label: 'Hospital Ops', targetPageId: '' },
            { label: 'Outpatient Triage', targetPageId: '' },
            { label: 'Shift Command', targetPageId: '' },
          ],
        },
      }),
      createBlockFromWidget('alert', '', {
        title: 'Triage Alert',
        span24: 24,
        props: {
          severity: 'warning',
          message: '1 Emergency Cardiology case awaiting STAT Troponin lab verification.',
          description: 'Use the right-hand Triage Escalation tab to page on-call specialists.',
          closable: true,
          showIcon: true,
        },
      }),
      createBlockFromWidget('splitter', '', {
        title: 'Triage Queue & Vitals Workspace',
        span24: 24,
        props: { orientation: 'horizontal', initialSplitPct: 46, minHeight: 340 },
        slots: {
          pane1: [
            createBlockFromWidget('list', '', {
              title: 'Outpatient Queue',
              span24: 24,
              props: {
                items: [
                  { title: 'Hendra Wijaya · MRN-081', description: 'Cardiology · Acuity 8/10 · Bay 02', meta: 'STAT' },
                  { title: 'Kevin Tanoto · MRN-083', description: 'Pediatrics · CBC Lab Pending', meta: 'Urgent' },
                  { title: 'Sari Wulandari · MRN-082', description: 'General Practice · Poli-A 104', meta: 'Checked In' },
                ],
              },
            }),
          ],
          pane2: [
            createBlockFromWidget('tabs', '', {
              title: 'Patient Chart',
              span24: 24,
              props: {
                variant: 'card',
                tabs: [
                  { key: 'tab_1', label: 'Clinical Vitals' },
                  { key: 'tab_2', label: 'Escalation Controls' },
                ],
              },
              slots: {
                tab_1: [
                  createBlockFromWidget('descriptions', '', {
                    title: 'Live Vitals Snapshot',
                    span24: 24,
                    props: {
                      bordered: true,
                      columns: 2,
                      items: [
                        { label: 'Blood Pressure', value: '148 / 94 mmHg' },
                        { label: 'Heart Rate', value: '108 bpm' },
                        { label: 'SpO2', value: '96%' },
                        { label: 'Temp', value: '37.4 °C' },
                      ],
                    },
                  }),
                  createBlockFromWidget('gauge', '', {
                    title: 'ER Bed Occupancy',
                    span24: 24,
                    props: { value: 74, min: 0, max: 100, unit: '%', label: '18 / 24 Acute Beds', warningThreshold: 75, goodThreshold: 55 },
                  }),
                ],
                tab_2: [
                  createBlockFromWidget('radio', '', {
                    title: 'Triage Lane',
                    span24: 24,
                    props: { label: 'Assign Triage Level', optionStyle: 'button', options: ['Routine', 'Urgent', 'Emergency'], defaultValue: 'Emergency' },
                  }),
                  createBlockFromWidget('slider', '', {
                    title: 'Acuity Index',
                    span24: 24,
                    props: { label: 'Pain Score (0-10)', min: 0, max: 10, step: 1, defaultValue: 8, unit: ' pts' },
                  }),
                  createBlockFromWidget('popconfirm', '', {
                    title: 'Escalate Case',
                    span24: 24,
                    props: { buttonLabel: 'Page Cardiology On-Call', confirmTitle: 'Dispatch STAT pager alert?', okText: 'Send Page', cancelText: 'Cancel', danger: true },
                  }),
                ],
              },
            }),
          ],
        },
      }),
    ],
  },
  {
    id: 'tpl_ecommerce_carousel_masonry',
    name: 'E-Commerce Storefront Pulse (Carousel + Masonry)',
    description: 'Campaign Carousel banner, Segmented channel toggle, Statistic Grid, 3-column Masonry Cards (TreeMap, Rate, Tag, Collapse) & Area Chart.',
    category: 'Analytics',
    buildBlocks: () => [
      createBlockFromWidget('carousel', '', {
        title: 'Storefront Campaigns',
        span24: 24,
        props: {
          autoplay: false,
          slides: [
            { title: '12.12 Omnichannel Peak Campaign', subtitle: 'Synced across Webstore, Shopee Mall & Tokopedia', accent: '#ea580c', metric: '+38% GMV' },
            { title: 'Same-Day Express Dispatch', subtitle: 'Orders verified before 15:00 ship same day', accent: '#0f766e', metric: '98.4% SLA' },
          ],
        },
      }),
      createBlockFromWidget('segmented', '', {
        title: 'Channel Filter',
        span24: 12,
        props: { options: ['All Channels', 'Webstore', 'Marketplace', 'B2B'], defaultValue: 'All Channels' },
      }),
      createBlockFromWidget('masonry', '', {
        title: 'Omnichannel Masonry',
        span24: 24,
        props: { columns: 3, gap: 16 },
        children: [
          createBlockFromWidget('card', '', {
            title: 'Channel GMV Split',
            span24: 24,
            props: { subtitle: 'Revenue share ($k)', extraLabel: 'Live', bordered: true, hoverable: true },
            children: [
              createBlockFromWidget('treemap', '', {
                title: 'Revenue TreeMap',
                span24: 24,
                props: {
                  items: [
                    { label: 'Webstore', value: 520, color: '#ea580c' },
                    { label: 'Shopee', value: 410, color: '#f97316' },
                    { label: 'Tokopedia', value: 290, color: '#0f766e' },
                    { label: 'B2B', value: 195, color: '#2563eb' },
                  ],
                },
              }),
            ],
          }),
          createBlockFromWidget('card', '', {
            title: 'CSAT & Active Promos',
            span24: 24,
            props: { subtitle: 'Customer Pulse', extraLabel: '4.8/5', bordered: true, hoverable: true },
            children: [
              createBlockFromWidget('rate', '', { title: 'Buyer Rating', span24: 24, props: { label: 'Verified Delivery Rating', count: 5, defaultValue: 4.5, allowHalf: true } }),
              createBlockFromWidget('tag', '', {
                title: 'Promo Tags',
                span24: 24,
                props: { closable: true, editable: true, tags: [{ text: '12.12 Sale', tone: 'amber' }, { text: 'Free Express', tone: 'emerald' }] },
              }),
            ],
          }),
          createBlockFromWidget('card', '', {
            title: 'Fulfillment Rules',
            span24: 24,
            props: { subtitle: 'Policy Accordion', extraLabel: 'SOP', bordered: true, hoverable: false },
            children: [
              createBlockFromWidget('collapse', '', {
                title: 'OMS Guards',
                span24: 24,
                props: {
                  accordion: true,
                  panels: [
                    { key: 'panel_1', title: 'High-Value Guard', summary: 'Orders >= $1,000 require payment clearance.' },
                    { key: 'panel_2', title: 'Express Cutoff', summary: '15:00 WIB daily courier handover.' },
                  ],
                },
              }),
            ],
          }),
        ],
      }),
    ],
  },
  {
    id: 'tpl_project_pmo_command',
    name: 'Project PMO Portfolio & Watermark Brief',
    description: 'Flex hero banner with Typography + Tour walkthrough + Button, Strategic Workstream Tree, Velocity Line Chart & Confidential Watermark.',
    category: 'Workspace',
    buildBlocks: () => [
      createBlockFromWidget('card', '', {
        title: 'PMO Executive Header',
        span24: 24,
        props: { subtitle: 'Sprint 24 Governance', extraLabel: 'Live', bordered: true, hoverable: false },
        children: [
          createBlockFromWidget('flex', '', {
            title: 'Header Toolbar',
            span24: 24,
            props: { direction: 'row', justify: 'between', align: 'center', wrap: true, gap: 12 },
            children: [
              createBlockFromWidget('typography', '', {
                title: 'Portfolio Title',
                span24: 14,
                props: { variant: 'h2', text: 'Q4 Engineering & PMO Portfolio', subText: 'Strategic workstreams, sprint velocity & CAB release gates.', editable: true },
              }),
              createBlockFromWidget('tour', '', {
                title: 'Guided Tour',
                span24: 5,
                props: {
                  triggerLabel: 'PMO Walkthrough',
                  steps: [
                    { title: '1. Program Tree', description: 'Inspect pillars and active initiatives.' },
                    { title: '2. Velocity Trend', description: 'Compare sprint point delivery.' },
                  ],
                },
              }),
              createBlockFromWidget('button', '', {
                title: 'Release Check',
                span24: 5,
                props: { text: 'Run Release Check', variant: 'primary', iconName: 'Rocket', actionType: 'show_message', actionPayload: 'Release Readiness check complete!' },
              }),
            ],
          }),
        ],
      }),
      createBlockFromWidget('tree', '', {
        title: 'Program Hierarchy Tree',
        span24: 10,
        props: {
          bindOrgGroups: false,
          checkable: true,
          nodes: [
            {
              id: 'root',
              label: '2026 Portfolio',
              children: [
                { id: 'sec', label: 'Security & SOC2', children: [{ id: 'sso', label: 'PMO-101 · Zero-Trust SSO' }] },
                { id: 'core', label: 'Core Platform', children: [{ id: 'rep', label: 'PMO-102 · Multi-Region Failover' }] },
              ],
            },
          ],
        },
      }),
      createBlockFromWidget('chart', '', {
        title: 'Sprint Velocity (Story Points)',
        span24: 14,
        props: {
          chartType: 'line',
          unit: ' pts',
          series: [
            { label: 'S21', value: 41, color: '#7c3aed' },
            { label: 'S22', value: 52, color: '#2563eb' },
            { label: 'S23', value: 56, color: '#7c3aed' },
            { label: 'S24', value: 61, color: '#0f766e' },
          ],
        },
      }),
      createBlockFromWidget('watermark', '', {
        title: 'Board Release Commitments',
        span24: 24,
        props: { text: 'BOARD CONFIDENTIAL', opacity: 0.08, rotate: -18, bodyText: 'Protected Q4 CapEx & CAB sign-off gates.' },
        children: [
          createBlockFromWidget('descriptions', '', {
            title: 'Release Guardrails',
            span24: 24,
            props: {
              bordered: true,
              columns: 3,
              items: [
                { label: 'Q4 CapEx Pool', value: '$283,000 USD' },
                { label: 'Code Freeze', value: 'Dec 20, 2026' },
                { label: 'CAB Quorum', value: 'CTO + CISO + PMO' },
              ],
            },
          }),
        ],
      }),
    ],
  },
  {
    id: 'tpl_hotel_app_shell',
    name: 'Hospitality Layout Shell & Keycard Desk',
    description: 'Full Layout shell (Header/Sider/Content/Footer) with Badge, Dropdown, Anchor, Zoom Image, Pie Chart, Result, Modal OTP + TimePicker & Pagination.',
    category: 'Workspace',
    buildBlocks: () => [
      createBlockFromWidget('layout', '', {
        title: 'Meridian Hotel Ops Shell',
        span24: 24,
        props: { showHeader: true, showSider: true, showFooter: true, siderWidth: 220 },
        slots: {
          header: [
            createBlockFromWidget('space', '', {
              title: 'Front Desk Strip',
              span24: 24,
              props: { direction: 'horizontal', size: 'md', wrap: true, splitDivider: true },
              children: [
                createBlockFromWidget('icon', '', {
                  title: 'Property Crest',
                  span24: 4,
                  props: { iconName: 'Crown', size: 22, color: '#b45309', label: 'Grand Meridian' },
                }),
                createBlockFromWidget('badge', '', {
                  title: 'VIP Arrivals',
                  span24: 10,
                  props: { label: 'Check-Ins Due', count: 14, overflowCount: 99, dot: false, status: 'processing', statusText: 'Shift A' },
                }),
                createBlockFromWidget('dropdown', '', {
                  title: 'Desk Quick Actions',
                  span24: 10,
                  props: {
                    buttonLabel: 'Property Actions',
                    trigger: 'click',
                    items: [
                      { key: 'act_audit', label: 'Run Night Audit', iconName: 'ClipboardCheck' },
                      { key: 'act_hk', label: 'Ping Housekeeping', iconName: 'Bell' },
                    ],
                  },
                }),
              ],
            }),
          ],
          sider: [
            createBlockFromWidget('anchor', '', {
              title: 'Property Sections',
              span24: 24,
              props: {
                direction: 'vertical',
                items: [
                  { key: 'sec_suite', title: 'Suite Preview', href: '#top' },
                  { key: 'sec_pie', title: 'Room Mix Pie', href: '#middle' },
                  { key: 'sec_audit', title: 'Keycard Override', href: '#bottom' },
                ],
              },
            }),
          ],
          content: [
            createBlockFromWidget('image', '', {
              title: 'Suite Preview',
              span24: 12,
              props: { caption: 'Presidential Penthouse · Floor 12', src: '', aspectRatio: '16:9', previewable: true },
            }),
            createBlockFromWidget('chart', '', {
              title: 'Room Inventory Pie',
              span24: 12,
              props: {
                chartType: 'pie',
                unit: ' rooms',
                series: [
                  { label: 'Occupied', value: 64, color: '#b45309' },
                  { label: 'Clean Ready', value: 32, color: '#0f766e' },
                  { label: 'Housekeeping', value: 18, color: '#d97706' },
                ],
              },
            }),
            createBlockFromWidget('result', '', {
              title: 'Night Audit Verification',
              span24: 14,
              props: { status: 'success', heading: 'Night Audit Reconciled', subTitle: 'All 120 room folios balanced cleanly.', primaryAction: 'Export Summary' },
            }),
            createBlockFromWidget('modal', '', {
              title: 'Keycard & Late Checkout Modal',
              span24: 10,
              props: { triggerLabel: 'Issue RFID Keycard', modalTitle: 'Encode Guest Keycard', bodyText: 'Enter supervisor PIN and checkout time.', okText: 'Encode', cancelText: 'Cancel' },
              children: [
                createBlockFromWidget('input', '', {
                  title: 'Supervisor PIN',
                  span24: 24,
                  props: { label: 'Authorization PIN', inputMode: 'otp', otpLength: 6 },
                }),
                createBlockFromWidget('time_picker', '', {
                  title: 'Late Checkout',
                  span24: 24,
                  props: { label: 'Approved Checkout Time', isRange: false, use12Hours: false, defaultTime: '15:00' },
                }),
              ],
            }),
          ],
          footer: [
            createBlockFromWidget('pagination', '', {
              title: 'Room Directory Pager',
              span24: 16,
              props: { total: 120, pageSize: 10, showSizeChanger: true, showQuickJumper: true },
            }),
            createBlockFromWidget('message', '', {
              title: 'Housekeeping Ping',
              span24: 8,
              props: { buttonLabel: 'Ping Housekeeping', severity: 'success', content: 'Housekeeping turnover alert dispatched.' },
            }),
          ],
        },
      }),
    ],
  },
  {
    id: 'tpl_edu_academic_workbench',
    name: 'University LMS Dean & Curriculum Workbench',
    description: 'Combines Cascader program picker, TreeSelect department unit, Tooltip/Popover policy cards, Bar chart & Spin-wrapped Skeleton.',
    category: 'Forms',
    buildBlocks: () => [
      createBlockFromWidget('grid', '', {
        title: 'Curriculum Scope Controls',
        span24: 24,
        props: { gutter: 16, align: 'stretch' },
        children: [
          createBlockFromWidget('cascader', '', {
            title: 'Degree / Faculty / Term',
            span24: 12,
            props: {
              label: 'Program Cascader',
              bindOrgGroups: false,
              placeholder: 'Select study track...',
              options: [
                {
                  value: 's1',
                  label: 'Undergraduate (S1)',
                  children: [
                    { value: 'cs', label: 'Computer Science', children: [{ value: 'fall', label: 'Fall 2026' }] },
                    { value: 'biz', label: 'Business & Finance', children: [{ value: 'fall', label: 'Fall 2026' }] },
                  ],
                },
              ],
            },
          }),
          createBlockFromWidget('tree_select', '', {
            title: 'Academic Department',
            span24: 12,
            props: { label: 'Department Unit Picker', bindOrgGroups: true, placeholder: 'Pick department unit...' },
          }),
        ],
      }),
      createBlockFromWidget('card', '', {
        title: 'Academic Policy Helpers',
        span24: 10,
        props: { subtitle: 'Interactive handbook rules', extraLabel: '2026–2027', bordered: true, hoverable: true },
        children: [
          createBlockFromWidget('tooltip', '', {
            title: 'Honors Standing Formula',
            span24: 24,
            props: { label: 'Hover: GPA Honors Criteria', tooltipText: "Dean's List requires GPA >= 3.75 with 15+ credits.", placement: 'top' },
          }),
          createBlockFromWidget('popover', '', {
            title: 'Credit Transfer Rules',
            span24: 24,
            props: { triggerLabel: 'Inspect Credit Transfer Policy', popoverTitle: 'Transfer Guardrails', popoverContent: 'Up to 24 SKS from partner ABET universities eligible.', triggerMode: 'click' },
          }),
        ],
      }),
      createBlockFromWidget('chart', '', {
        title: 'Enrollment by Faculty',
        span24: 14,
        props: {
          chartType: 'bar',
          unit: ' students',
          series: [
            { label: 'CompSci', value: 640, color: '#1d4ed8' },
            { label: 'Business', value: 520, color: '#d97706' },
            { label: 'Biomed', value: 280, color: '#0f766e' },
          ],
        },
      }),
      createBlockFromWidget('spin', '', {
        title: 'SIS Accreditation Snapshot',
        span24: 24,
        props: { spinning: false, tip: 'Syncing National SIS Ledger...', size: 'md' },
        children: [
          createBlockFromWidget('skeleton', '', {
            title: 'Compliance Report',
            span24: 24,
            props: { loading: false, avatar: true, rows: 3, loadedText: 'Ban-PT & ABET 2026 Compliance Snapshot Verified — 94.2% graduation index.' },
          }),
        ],
      }),
    ],
  },
  {
    id: 'tpl_insurance_underwriting_studio',
    name: 'Insurance Claims & SIU Triage Studio',
    description: 'Features Actuarial Alert banner, ColorPicker risk band, InputNumber reserve, TimePicker, Warning Result, SIU Dual-Signoff Modal & Donut Chart.',
    category: 'Dashboard',
    buildBlocks: () => [
      createBlockFromWidget('alert', '', {
        title: 'Actuarial Guard Notice',
        span24: 24,
        props: {
          severity: 'info',
          message: 'Auto-settlement enabled for claims <= $5,000 with SIU Fraud Score < 25.',
          description: 'High fraud-score dossiers automatically escalate to Special Investigations Unit.',
          closable: true,
          showIcon: true,
        },
      }),
      createBlockFromWidget('grid', '', {
        title: 'Claims Triage Workbench',
        span24: 24,
        props: { gutter: 14, align: 'stretch' },
        children: [
          createBlockFromWidget('card', '', {
            title: 'Loss Assessment Controls',
            span24: 12,
            props: { subtitle: 'Actuarial triage parameters', extraLabel: 'CLM-9042', bordered: true, hoverable: true },
            children: [
              createBlockFromWidget('color_picker', '', {
                title: 'Risk Band Marker',
                span24: 12,
                props: { label: 'SIU Risk Color', defaultColor: '#dc2626', presets: ['#16a34a', '#d97706', '#dc2626', '#1e3a8a'] },
              }),
              createBlockFromWidget('input_number', '', {
                title: 'Loss Reserve ($)',
                span24: 12,
                props: { label: 'Reserve Estimate', min: 500, max: 500000, step: 500, defaultValue: 64000, prefix: '$', suffix: 'USD' },
              }),
              createBlockFromWidget('time_picker', '', {
                title: 'Reported Loss Time',
                span24: 24,
                props: { label: 'Incident Timestamp', isRange: false, use12Hours: false, defaultTime: '02:15' },
              }),
            ],
          }),
          createBlockFromWidget('card', '', {
            title: 'SIU Decision & Override',
            span24: 12,
            props: { subtitle: 'Automated payout screening', extraLabel: 'Rule Hit', bordered: true, hoverable: true },
            children: [
              createBlockFromWidget('result', '', {
                title: 'SIU Escalation Decision',
                span24: 24,
                props: { status: 'warning', heading: 'CLM-9042 Escalated to SIU', subTitle: 'SIU Fraud Score (79/100) exceeded automated limit.', primaryAction: 'Open Checklist' },
              }),
              createBlockFromWidget('modal', '', {
                title: 'Senior Adjuster Dual Release',
                span24: 24,
                props: { triggerLabel: 'Authorize Dual-Signoff Release', modalTitle: 'Senior Underwriter Override', bodyText: 'Confirm forensic checks before release.', okText: 'Authorize', cancelText: 'Cancel' },
                children: [
                  createBlockFromWidget('checkbox', '', {
                    title: 'Evidence Checklist',
                    span24: 24,
                    props: { label: 'Verified Artifacts', showSelectAll: true, direction: 'vertical', options: ['Police Report Attached', 'Adjuster Photos'], defaultChecked: ['Police Report Attached'] },
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      createBlockFromWidget('chart', '', {
        title: 'Claims Reserve by Coverage Line',
        span24: 24,
        props: {
          chartType: 'donut',
          unit: ' $k',
          series: [
            { label: 'Commercial Property', value: 64, color: '#1e3a8a' },
            { label: 'Fleet Auto', value: 28, color: '#0284c7' },
            { label: 'Marine Cargo', value: 14, color: '#dc2626' },
          ],
        },
      }),
    ],
  },
];

export const STARTER_REUSABLE_BLOCKS: ReusableBlockDefinition[] = [
  {
    id: 'rb_iot_sensor_card',
    name: 'IoT Sensor Telemetry Card',
    description: 'Reusable sensor monitor pairing live heartbeats badge, reading Statistic, and safe threshold bar.',
    category: 'IoT',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    rootBlock: createBlockFromWidget('card', '', {
      title: 'Edge Sensor Node #01',
      span24: 8,
      props: { subtitle: 'topic: sensors/zone-a/temp', extraLabel: 'MQTT Live', bordered: true, hoverable: true },
      children: [
        createBlockFromWidget('badge', '', {
          title: 'Heartbeat',
          span24: 24,
          props: { label: 'RSSI -56dBm', count: 1, overflowCount: 99, dot: true, status: 'processing', statusText: 'Streaming 15s' },
        }),
        createBlockFromWidget('statistic', '', {
          title: 'Ambient Temperature',
          span24: 24,
          props: { value: 23.4, suffix: ' °C', trend: '-0.6°C', trendDirection: 'up', precision: 1 },
        }),
        createBlockFromWidget('progress', '', {
          title: 'Battery Reserve',
          span24: 24,
          props: { variant: 'line', percent: 88, status: 'success', showInfo: true, label: 'Li-SOCl2 Battery' },
        }),
      ],
    }),
  },
  {
    id: 'rb_iot_actuator_panel',
    name: 'IoT Actuator Control Widget',
    description: 'Reusable PLC/Relay control card with toggle Switch, setpoint Slider, and confirmation Popconfirm.',
    category: 'IoT',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    rootBlock: createBlockFromWidget('card', '', {
      title: 'Remote Relay & Setpoint',
      span24: 12,
      props: { subtitle: 'MQTT Command Publisher', extraLabel: 'QoS 1', bordered: true, hoverable: false },
      children: [
        createBlockFromWidget('switch', '', {
          title: 'Relay Power',
          span24: 24,
          props: { label: 'Actuator Power Relay', checkedLabel: 'ON', uncheckedLabel: 'OFF', defaultChecked: true },
        }),
        createBlockFromWidget('slider', '', {
          title: 'Fan Speed',
          span24: 24,
          props: { label: 'Target Duty Cycle (%)', min: 0, max: 100, step: 5, defaultValue: 65, unit: '%' },
        }),
        createBlockFromWidget('popconfirm', '', {
          title: 'Dispatch Command',
          span24: 24,
          props: { buttonLabel: 'Publish MQTT Command', confirmTitle: 'Send command to edge actuator?', okText: 'Publish', cancelText: 'Cancel', danger: false },
        }),
      ],
    }),
  },
  {
    id: 'rb_hero_header',
    name: 'Hero Header Banner + CTA',
    description: 'Reusable Flexbox header with Typography heading and primary action button.',
    category: 'Headers',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    rootBlock: createBlockFromWidget('card', '', {
      title: 'Workspace Banner',
      span24: 24,
      props: { subtitle: 'Reusable composite header block', extraLabel: '', bordered: true, hoverable: false },
      children: [
        createBlockFromWidget('flex', '', {
          title: 'Header Row',
          span24: 24,
          props: { direction: 'row', justify: 'between', align: 'center', wrap: true, gap: 12 },
          children: [
            createBlockFromWidget('typography', '', {
              title: 'Hero Title',
              span24: 16,
              props: {
                variant: 'h2',
                text: 'Department Operations Console',
                subText: 'Monitor approvals, inspect records, and trigger real-time workflows.',
                editable: true,
              },
            }),
            createBlockFromWidget('button', '', {
              title: 'Hero CTA',
              span24: 8,
              props: {
                text: 'Trigger Health Check',
                variant: 'primary',
                iconName: 'Activity',
                actionType: 'show_message',
                actionPayload: 'Workspace health check passed!',
              },
            }),
          ],
        }),
      ],
    }),
  },
  {
    id: 'rb_status_card_pair',
    name: 'KPI + Progress Status Card',
    description: 'Reusable Card pairing a Statistic KPI with a Progress bar.',
    category: 'Metrics',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    rootBlock: createBlockFromWidget('card', '', {
      title: 'SLA Target Summary',
      span24: 12,
      props: { subtitle: 'Live SLA compliance snapshot', extraLabel: 'Live', bordered: true, hoverable: true },
      children: [
        createBlockFromWidget('statistic', '', {
          title: 'Completion Rate',
          span24: 24,
          props: { value: 92.5, suffix: '%', trend: '+5.4%', trendDirection: 'up', precision: 1 },
        }),
        createBlockFromWidget('progress', '', {
          title: 'Target Bar',
          span24: 24,
          props: { variant: 'line', percent: 92, status: 'success', showInfo: true, label: 'Target 90%' },
        }),
      ],
    }),
  },
];
