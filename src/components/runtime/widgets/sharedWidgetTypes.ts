import React from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Bell,
  Bookmark,
  Box,
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Cloud,
  Database,
  FileText,
  Filter,
  Folder,
  Globe,
  Heart,
  Home,
  Layers,
  Lock,
  Mail,
  MessageSquare,
  Package,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  User,
  Users,
  Zap,
} from 'lucide-react';
import {
  ActorContext,
  CoreGridWorkspace,
  PageBlock,
  RoleId,
  RuntimeWidgetType,
} from '../../../types/coregrid';

export type ToastSeverity = 'info' | 'success' | 'warning' | 'error';

export interface WidgetActionHandlers {
  onShowMessage: (severity: ToastSeverity, content: string) => void;
  onShowNotification: (severity: ToastSeverity, title: string, description: string) => void;
  onNavigatePage: (pageId: string) => void;
  onTriggerFlow?: (flowId: string, label?: string) => void;
  onOpenQuickAdd?: (targetParentId: string, targetSlot?: string) => void;
}

export interface WidgetRuntimeContext {
  workspace: CoreGridWorkspace;
  role: RoleId;
  actor: ActorContext;
  uiDesignMode: boolean;
  selectedBlockId: string | null;
  onUpdateWorkspace: (next: CoreGridWorkspace) => void;
  onUpdateBlock: (updated: PageBlock) => void;
  onSelectBlock: (blockId: string) => void;
  onDropIntoSlot: (
    targetParentId: string,
    targetSlot: string | undefined,
    payload: { kind: 'new_widget'; widgetType: RuntimeWidgetType } | { kind: 'move_block'; blockId: string } | { kind: 'reusable'; reusableId: string }
  ) => void;
  renderSlotBlocks: (
    blocks: PageBlock[],
    parentId: string,
    slotKey?: string,
    layoutHint?: 'grid24' | 'flex' | 'masonry' | 'vertical' | 'horizontal'
  ) => React.ReactNode;
  actions: WidgetActionHandlers;
}

export const ICON_MAP: Record<string, React.FC<{ className?: string; style?: React.CSSProperties }>> = {
  Activity,
  AlertCircle,
  ArrowRight,
  Bell,
  Bookmark,
  Box,
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Cloud,
  Database,
  FileText,
  Filter,
  Folder,
  Globe,
  Heart,
  Home,
  Layers,
  Lock,
  Mail,
  MessageSquare,
  Package,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  User,
  Users,
  Zap,
};

export const AVAILABLE_ICON_NAMES = Object.keys(ICON_MAP);

export function getLucideIcon(name?: string) {
  if (!name) return Zap;
  return ICON_MAP[name] ?? Box;
}

export function triggerWidgetAction(
  props: Record<string, unknown> | undefined,
  ctx: WidgetRuntimeContext
) {
  const actionType = String(props?.actionType ?? 'show_message');
  const actionPayload = String(props?.actionPayload ?? 'Action executed');
  if (actionType === 'navigate_page' && actionPayload) {
    ctx.actions.onNavigatePage(actionPayload);
  } else if (actionType === 'show_notification') {
    ctx.actions.onShowNotification('info', String(props?.text ?? props?.title ?? 'Notification'), actionPayload);
  } else if (actionType === 'trigger_flow' && actionPayload && ctx.actions.onTriggerFlow) {
    ctx.actions.onTriggerFlow(actionPayload, String(props?.text ?? 'Button'));
  } else {
    ctx.actions.onShowMessage('success', actionPayload);
  }
}
