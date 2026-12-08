import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Copy,
  GripVertical,
  Layers,
  Settings,
  Trash2,
} from 'lucide-react';
import { PageBlock } from '../../types/coregrid';
import { DynamicForm } from './DynamicForm';
import { DynamicKPI } from './DynamicKPI';
import { DynamicKanban } from './DynamicKanban';
import { DynamicTable } from './DynamicTable';
import {
  parseInlineCssDeclarations,
  resolveBlockWidgetType,
} from './widgetCatalog';
import {
  AnchorWidget,
  BreadcrumbWidget,
  ButtonWidget,
  DividerWidget,
  DropdownWidget,
  FlexWidget,
  FloatButtonWidget,
  GridWidget,
  IconWidget,
  LayoutShellWidget,
  MasonryWidget,
  MenuWidget,
  PaginationWidget,
  SpaceWidget,
  SplitterWidget,
  StepsWidget,
  TabsWidget,
  TypographyWidget,
} from './widgets/GeneralLayoutNavWidgets';
import {
  AutoCompleteWidget,
  CascaderWidget,
  CheckboxWidget,
  ColorPickerWidget,
  CustomContainerFormWidget,
  DatePickerWidget,
  InputNumberWidget,
  InputWidget,
  MentionsWidget,
  RadioWidget,
  RateWidget,
  SelectWidget,
  SliderWidget,
  SwitchWidget,
  TimePickerWidget,
  TransferWidget,
  TreeSelectWidget,
  UploadWidget,
} from './widgets/DataEntryWidgets';
import {
  AlertWidget,
  AvatarWidget,
  BadgeWidget,
  CalendarWidget,
  CardWidget,
  CarouselWidget,
  ChartWidget,
  CollapseWidget,
  DescriptionsWidget,
  DrawerWidget,
  EmptyWidget,
  GaugeWidget,
  ImageWidget,
  ListWidget,
  MessageWidget,
  ModalWidget,
  NotificationWidget,
  PopconfirmWidget,
  PopoverWidget,
  ProgressWidget,
  QRCodeWidget,
  ResultWidget,
  SegmentedWidget,
  SkeletonWidget,
  SpinWidget,
  StaticTableWidget,
  StatisticWidget,
  TagWidget,
  TimelineWidget,
  TooltipWidget,
  TourWidget,
  TreeMapWidget,
  TreeWidget,
  WatermarkWidget,
} from './widgets/DataDisplayFeedbackWidgets';
import { WidgetRuntimeContext } from './widgets/sharedWidgetTypes';

export function resolveBlockSpan24(block: PageBlock): number {
  if (typeof block.span24 === 'number' && block.span24 >= 1 && block.span24 <= 24) {
    return Math.round(block.span24);
  }
  switch (block.colSpan) {
    case 1:
      return 6;
    case 2:
      return 12;
    case 3:
      return 18;
    default:
      return 24;
  }
}

interface RuntimeWidgetRendererProps {
  block: PageBlock;
  index: number;
  siblingCount: number;
  ctx: WidgetRuntimeContext;
  onMoveSibling: (blockId: string, delta: -1 | 1) => void;
  onConfigure: (block: PageBlock) => void;
  onDuplicate: (block: PageBlock) => void;
  onSaveAsReusable: (block: PageBlock) => void;
  onDelete: (blockId: string) => void;
  insideMasonry?: boolean;
  insideFlexOrSpace?: boolean;
}

export const RuntimeWidgetRenderer: React.FC<RuntimeWidgetRendererProps> = ({
  block,
  index,
  siblingCount,
  ctx,
  onMoveSibling,
  onConfigure,
  onDuplicate,
  onSaveAsReusable,
  onDelete,
  insideMasonry,
  insideFlexOrSpace,
}) => {
  const widgetType = resolveBlockWidgetType(block);
  const isSelected = ctx.selectedBlockId === block.id;
  const span24 = resolveBlockSpan24(block);

  // Merge element styleConfig + inline CSS declarations cleanly
  const sc = block.styleConfig ?? {};
  const inlineParsed =
    block.customCss && !block.customCss.includes('{')
      ? parseInlineCssDeclarations(block.customCss)
      : {};

  const elementStyle: React.CSSProperties & Record<string, string | number | undefined> = {
    ...(sc.backgroundColor ? { backgroundColor: sc.backgroundColor } : {}),
    ...(sc.textColor ? { color: sc.textColor } : {}),
    ...(sc.borderColor ? { borderColor: sc.borderColor, borderWidth: '1px', borderStyle: 'solid' } : {}),
    ...(sc.borderRadius ? { borderRadius: sc.borderRadius } : {}),
    ...(sc.padding ? { padding: sc.padding } : {}),
    ...(sc.margin ? { margin: sc.margin } : {}),
    ...(sc.textAlign ? { textAlign: sc.textAlign } : {}),
    ...(sc.fontSize ? { fontSize: sc.fontSize } : {}),
    ...(sc.fontWeight ? { fontWeight: sc.fontWeight } : {}),
    ...(sc.minHeight ? { minHeight: sc.minHeight } : {}),
    ...inlineParsed,
  };

  if (!insideMasonry && !insideFlexOrSpace) {
    elementStyle['--cg-span'] = span24;
  }

  const shadowCls =
    sc.shadow === 'sm'
      ? 'shadow-xs'
      : sc.shadow === 'md'
      ? 'shadow-md'
      : sc.shadow === 'lg'
      ? 'shadow-lg'
      : '';

  const renderInner = (): React.ReactNode => {
    // Reusable block instance lookup
    if (block.type === 'reusable' || widgetType === 'reusable_instance') {
      const def = (ctx.workspace.reusableBlocks ?? []).find((r) => r.id === block.reusableBlockId);
      if (!def) {
        return (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-xs text-amber-800">
            Reusable block reference <span className="font-mono">{block.reusableBlockId}</span> not
            found.
          </div>
        );
      }
      const hydrated: PageBlock = {
        ...def.rootBlock,
        id: `${block.id}_root`,
        title: block.title || def.rootBlock.title,
        collectionId: block.collectionId || def.rootBlock.collectionId,
      };
      return (
        <div className="relative">
          {ctx.uiDesignMode && (
            <div className="mb-1.5 inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
              <Layers className="w-3 h-3" />
              Reusable: {def.name}
            </div>
          )}
          <RuntimeWidgetRenderer
            block={hydrated}
            index={0}
            siblingCount={1}
            ctx={{ ...ctx, uiDesignMode: false }}
            onMoveSibling={() => {}}
            onConfigure={() => onConfigure(block)}
            onDuplicate={() => {}}
            onSaveAsReusable={() => {}}
            onDelete={() => {}}
            insideFlexOrSpace
          />
        </div>
      );
    }

    switch (widgetType) {
      // Enterprise Data Blocks
      case 'kpi':
        return (
          <DynamicKPI
            block={block}
            workspace={ctx.workspace}
            role={ctx.role}
            actor={ctx.actor}
          />
        );
      case 'table':
        if (block.collectionId && block.props?.mode !== 'static') {
          return (
            <DynamicTable
              block={block}
              workspace={ctx.workspace}
              role={ctx.role}
              actor={ctx.actor}
              onUpdateWorkspace={ctx.onUpdateWorkspace}
            />
          );
        }
        return <StaticTableWidget block={block} />;
      case 'form':
        if (block.collectionId && block.props?.mode !== 'container') {
          return (
            <DynamicForm
              block={block}
              collectionId={block.collectionId}
              workspace={ctx.workspace}
              role={ctx.role}
              actor={ctx.actor}
              onUpdateWorkspace={ctx.onUpdateWorkspace}
            />
          );
        }
        return <CustomContainerFormWidget block={block} ctx={ctx} />;
      case 'kanban':
        return (
          <DynamicKanban
            block={block}
            workspace={ctx.workspace}
            role={ctx.role}
            actor={ctx.actor}
            onUpdateWorkspace={ctx.onUpdateWorkspace}
          />
        );

      // General (4)
      case 'button':
        return <ButtonWidget block={block} ctx={ctx} />;
      case 'float_button':
        return <FloatButtonWidget block={block} ctx={ctx} />;
      case 'icon':
        return <IconWidget block={block} ctx={ctx} />;
      case 'typography':
        return <TypographyWidget block={block} ctx={ctx} />;

      // Layout (7)
      case 'divider':
        return <DividerWidget block={block} />;
      case 'flex':
        return <FlexWidget block={block} ctx={ctx} />;
      case 'grid':
        return <GridWidget block={block} ctx={ctx} />;
      case 'layout':
        return <LayoutShellWidget block={block} ctx={ctx} />;
      case 'masonry':
        return <MasonryWidget block={block} ctx={ctx} />;
      case 'space':
        return <SpaceWidget block={block} ctx={ctx} />;
      case 'splitter':
        return <SplitterWidget block={block} ctx={ctx} />;

      // Navigation (7)
      case 'anchor':
        return <AnchorWidget block={block} ctx={ctx} />;
      case 'breadcrumb':
        return <BreadcrumbWidget block={block} ctx={ctx} />;
      case 'dropdown':
        return <DropdownWidget block={block} ctx={ctx} />;
      case 'menu':
        return <MenuWidget block={block} ctx={ctx} />;
      case 'pagination':
        return <PaginationWidget block={block} />;
      case 'steps':
        return <StepsWidget block={block} />;
      case 'tabs':
        return <TabsWidget block={block} ctx={ctx} />;

      // Data Entry (17 + Form above)
      case 'autocomplete':
        return <AutoCompleteWidget block={block} ctx={ctx} />;
      case 'cascader':
        return <CascaderWidget block={block} ctx={ctx} />;
      case 'checkbox':
        return <CheckboxWidget block={block} />;
      case 'color_picker':
        return <ColorPickerWidget block={block} />;
      case 'date_picker':
        return <DatePickerWidget block={block} />;
      case 'input':
        return <InputWidget block={block} ctx={ctx} />;
      case 'input_number':
        return <InputNumberWidget block={block} />;
      case 'mentions':
        return <MentionsWidget block={block} ctx={ctx} />;
      case 'radio':
        return <RadioWidget block={block} />;
      case 'rate':
        return <RateWidget block={block} />;
      case 'select':
        return <SelectWidget block={block} ctx={ctx} />;
      case 'slider':
        return <SliderWidget block={block} />;
      case 'switch':
        return <SwitchWidget block={block} />;
      case 'time_picker':
        return <TimePickerWidget block={block} />;
      case 'transfer':
        return <TransferWidget block={block} />;
      case 'tree_select':
        return <TreeSelectWidget block={block} ctx={ctx} />;
      case 'upload':
        return <UploadWidget block={block} ctx={ctx} />;

      // Data Display (22 + Table above)
      case 'avatar':
        return <AvatarWidget block={block} />;
      case 'badge':
        return <BadgeWidget block={block} />;
      case 'calendar':
        return <CalendarWidget block={block} />;
      case 'card':
        return <CardWidget block={block} ctx={ctx} />;
      case 'carousel':
        return <CarouselWidget block={block} />;
      case 'collapse':
        return <CollapseWidget block={block} ctx={ctx} />;
      case 'descriptions':
        return <DescriptionsWidget block={block} ctx={ctx} />;
      case 'empty':
        return <EmptyWidget block={block} ctx={ctx} />;
      case 'image':
        return <ImageWidget block={block} />;
      case 'list':
        return <ListWidget block={block} ctx={ctx} />;
      case 'popover':
        return <PopoverWidget block={block} />;
      case 'qrcode':
        return <QRCodeWidget block={block} />;
      case 'segmented':
        return <SegmentedWidget block={block} />;
      case 'statistic':
        return <StatisticWidget block={block} ctx={ctx} />;
      case 'tag':
        return <TagWidget block={block} ctx={ctx} />;
      case 'timeline':
        return <TimelineWidget block={block} ctx={ctx} />;
      case 'tooltip':
        return <TooltipWidget block={block} />;
      case 'tour':
        return <TourWidget block={block} />;
      case 'tree':
        return <TreeWidget block={block} ctx={ctx} />;
      case 'treemap':
        return <TreeMapWidget block={block} />;
      case 'chart':
        return <ChartWidget block={block} ctx={ctx} />;
      case 'gauge':
        return <GaugeWidget block={block} ctx={ctx} />;

      // Feedback (11)
      case 'alert':
        return <AlertWidget block={block} />;
      case 'drawer':
        return <DrawerWidget block={block} ctx={ctx} />;
      case 'message':
        return <MessageWidget block={block} ctx={ctx} />;
      case 'modal':
        return <ModalWidget block={block} ctx={ctx} />;
      case 'notification':
        return <NotificationWidget block={block} ctx={ctx} />;
      case 'popconfirm':
        return <PopconfirmWidget block={block} ctx={ctx} />;
      case 'progress':
        return <ProgressWidget block={block} />;
      case 'result':
        return <ResultWidget block={block} ctx={ctx} />;
      case 'skeleton':
        return <SkeletonWidget block={block} />;
      case 'spin':
        return <SpinWidget block={block} ctx={ctx} />;
      case 'watermark':
        return <WatermarkWidget block={block} ctx={ctx} />;
      default:
        return <CardWidget block={block} ctx={ctx} />;
    }
  };

  return (
    <div
      data-block-id={block.id}
      style={elementStyle}
      draggable={ctx.uiDesignMode}
      onDragStart={(e) => {
        if (!ctx.uiDesignMode) return;
        e.stopPropagation();
        e.dataTransfer.setData(
          'application/coregrid-widget',
          JSON.stringify({ kind: 'move_block', blockId: block.id })
        );
      }}
      onClick={(e) => {
        if (!ctx.uiDesignMode) return;
        e.stopPropagation();
        ctx.onSelectBlock(block.id);
      }}
      className={`${!insideMasonry && !insideFlexOrSpace ? 'cg-grid-item min-w-0' : ''} ${
        insideMasonry ? 'break-inside-avoid mb-4' : ''
      } ${sc.className ?? ''} ${shadowCls} ${
        ctx.uiDesignMode
          ? `relative rounded-lg transition-all ${
              isSelected
                ? 'ring-2 ring-blue-600 bg-blue-50/20 p-1.5 pt-8'
                : 'border border-dashed border-slate-300 hover:border-blue-400 p-1.5 pt-7'
            }`
          : ''
      }`}
    >
      {ctx.uiDesignMode && (
        <div className="absolute top-1 left-1.5 right-1.5 flex items-center justify-between gap-1.5 z-20">
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono font-medium rounded truncate cursor-grab active:cursor-grabbing ${
              isSelected ? 'bg-blue-600 text-white' : 'bg-slate-800 text-white'
            }`}
          >
            <GripVertical className="w-3 h-3 shrink-0" />
            <span className="truncate">
              {widgetType}
              {!insideMasonry && !insideFlexOrSpace ? ` · ${span24}/24` : ''}
            </span>
          </span>

          <div className="inline-flex items-center gap-0.5 bg-white border border-slate-200 rounded px-1 py-0.5 shadow-xs shrink-0">
            <button
              type="button"
              disabled={index === 0}
              onClick={(e) => {
                e.stopPropagation();
                onMoveSibling(block.id, -1);
              }}
              title="Move earlier"
              className="p-0.5 text-slate-500 hover:text-slate-900 disabled:opacity-30"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              disabled={index >= siblingCount - 1}
              onClick={(e) => {
                e.stopPropagation();
                onMoveSibling(block.id, 1);
              }}
              title="Move later"
              className="p-0.5 text-slate-500 hover:text-slate-900 disabled:opacity-30"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDuplicate(block);
              }}
              title="Duplicate element"
              className="p-0.5 text-slate-500 hover:text-blue-600"
            >
              <Copy className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSaveAsReusable(block);
              }}
              title="Save as Reusable Block"
              className="p-0.5 text-slate-500 hover:text-indigo-600"
            >
              <BookmarkPlus className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onConfigure(block);
              }}
              title="Inspect & Edit Element"
              className="p-0.5 text-slate-500 hover:text-blue-600"
            >
              <Settings className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(block.id);
              }}
              title="Delete element"
              className="p-0.5 text-slate-500 hover:text-rose-600"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {renderInner()}
    </div>
  );
};
