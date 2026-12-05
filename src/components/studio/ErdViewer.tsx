import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Database,
  KeyRound,
  LayoutGrid,
  Link2,
  Maximize2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CollectionSchema, CoreGridWorkspace } from '../../types/coregrid';

interface ErdViewerProps {
  workspace: CoreGridWorkspace;
  selectedCollectionId: string;
  onSelectCollection: (collectionId: string) => void;
  onOpenSchema: (collectionId: string) => void;
}

const CARD_WIDTH = 276;
const HEADER_HEIGHT = 52;
const PK_ROW_HEIGHT = 28;
const FIELD_ROW_HEIGHT = 28;

interface RelationEdge {
  id: string;
  sourceColId: string;
  sourceFieldName: string;
  sourceFieldIndex: number;
  targetColId: string;
  targetDisplayField: string;
}

function computeInitialPositions(collections: CollectionSchema[]): Record<string, { x: number; y: number }> {
  const map: Record<string, { x: number; y: number }> = {};
  const cols = Math.max(1, Math.min(3, Math.ceil(Math.sqrt(collections.length))));
  collections.forEach((c, idx) => {
    const colIdx = idx % cols;
    const rowIdx = Math.floor(idx / cols);
    map[c.id] = {
      x: 48 + colIdx * 360,
      y: 44 + rowIdx * 280,
    };
  });
  return map;
}

export const ErdViewer: React.FC<ErdViewerProps> = ({
  workspace,
  selectedCollectionId,
  onSelectCollection,
  onOpenSchema,
}) => {
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>(() =>
    computeInitialPositions(workspace.collections)
  );
  const [zoom, setZoom] = useState(0.95);
  const [pan, setPan] = useState({ x: 24, y: 20 });
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  zoomRef.current = zoom;
  panRef.current = pan;

  const viewportRef = useRef<HTMLDivElement>(null);
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ mx: number; my: number; px: number; py: number } | null>(null);
  const draggingCardRef = useRef<{
    colId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const [hoveredRelId, setHoveredRelId] = useState<string | null>(null);

  // Sync newly added collections into positions
  useEffect(() => {
    setPositions((prev) => {
      const next = { ...prev };
      let changed = false;
      const fallback = computeInitialPositions(workspace.collections);
      workspace.collections.forEach((c) => {
        if (!next[c.id]) {
          next[c.id] = fallback[c.id];
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [workspace.collections]);

  const relations = useMemo<RelationEdge[]>(() => {
    const list: RelationEdge[] = [];
    workspace.collections.forEach((col) => {
      col.fields.forEach((f, idx) => {
        if (
          f.type === 'relation' &&
          f.relationCollectionId &&
          workspace.collections.some((t) => t.id === f.relationCollectionId)
        ) {
          list.push({
            id: `rel_${col.id}_${f.name}_${f.relationCollectionId}`,
            sourceColId: col.id,
            sourceFieldName: f.name,
            sourceFieldIndex: idx,
            targetColId: f.relationCollectionId,
            targetDisplayField: f.relationDisplayField ?? 'name',
          });
        }
      });
    });
    return list;
  }, [workspace.collections]);

  const fitView = useCallback(() => {
    if (!viewportRef.current || workspace.collections.length === 0) return;
    const rect = viewportRef.current.getBoundingClientRect();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    workspace.collections.forEach((col) => {
      const pos = positions[col.id] ?? { x: 40, y: 40 };
      const h = HEADER_HEIGHT + PK_ROW_HEIGHT + col.fields.length * FIELD_ROW_HEIGHT + 16;
      minX = Math.min(minX, pos.x);
      minY = Math.min(minY, pos.y);
      maxX = Math.max(maxX, pos.x + CARD_WIDTH);
      maxY = Math.max(maxY, pos.y + h);
    });
    const contentW = Math.max(240, maxX - minX);
    const contentH = Math.max(180, maxY - minY);
    const pad = 48;
    const nextZoom = Math.min(
      1.15,
      Math.max(0.45, Math.min((rect.width - pad * 2) / contentW, (rect.height - pad * 2) / contentH))
    );
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({
      x: Math.round((rect.width - contentW * nextZoom) / 2 - minX * nextZoom),
      y: Math.round((rect.height - contentH * nextZoom) / 2 - minY * nextZoom),
    });
  }, [workspace.collections, positions]);

  useEffect(() => {
    const timer = setTimeout(() => fitView(), 40);
    return () => clearTimeout(timer);
  }, [workspace.collections.length]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const curZ = zoomRef.current;
      const curP = panRef.current;
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const nextZ = Math.min(1.8, Math.max(0.35, Number((curZ * factor).toFixed(2))));
      const wx = (mx - curP.x) / curZ;
      const wy = (my - curP.y) / curZ;
      setPan({ x: Math.round(mx - wx * nextZ), y: Math.round(my - wy * nextZ) });
      setZoom(nextZ);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const handleAutoArrange = () => {
    const next = computeInitialPositions(workspace.collections);
    setPositions(next);
    setTimeout(() => {
      setZoom(0.95);
      setPan({ x: 24, y: 20 });
    }, 20);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50">
      {/* ERD Toolbar */}
      <div className="bg-white border-b border-slate-200 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-slate-800 flex items-center gap-1.5">
            <Link2 className="w-4 h-4 text-blue-600" />
            Entity Relationship Diagram (ERD)
          </span>
          <span className="font-mono text-[11px] bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-slate-600">
            {workspace.collections.length} Entities · {relations.length} Foreign Keys
          </span>
          <span className="text-[11px] text-slate-400">
            Drag table cards to arrange · Scroll to zoom · Double-click header to open schema
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}
            title="Zoom out"
            className="p-1.5 text-slate-600 bg-white border border-slate-200 rounded hover:bg-slate-50"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 text-xs font-mono tabular-nums text-slate-600">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.1).toFixed(2))))}
            title="Zoom in"
            className="p-1.5 text-slate-600 bg-white border border-slate-200 rounded hover:bg-slate-50"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={fitView}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Fit
          </button>
          <button
            type="button"
            onClick={handleAutoArrange}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Auto Arrange
          </button>
        </div>
      </div>

      {/* Interactive ERD Canvas */}
      <div
        ref={viewportRef}
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          setIsPanning(true);
          panStartRef.current = {
            mx: e.clientX,
            my: e.clientY,
            px: pan.x,
            py: pan.y,
          };
        }}
        onMouseMove={(e) => {
          if (draggingCardRef.current) {
            const d = draggingCardRef.current;
            const dx = (e.clientX - d.startX) / zoom;
            const dy = (e.clientY - d.startY) / zoom;
            setPositions((prev) => ({
              ...prev,
              [d.colId]: { x: Math.round(d.origX + dx), y: Math.round(d.origY + dy) },
            }));
            return;
          }
          if (isPanning && panStartRef.current) {
            const p = panStartRef.current;
            setPan({
              x: p.px + (e.clientX - p.mx),
              y: p.py + (e.clientY - p.my),
            });
          }
        }}
        onMouseUp={() => {
          draggingCardRef.current = null;
          setIsPanning(false);
          panStartRef.current = null;
        }}
        onMouseLeave={() => {
          draggingCardRef.current = null;
          setIsPanning(false);
          panStartRef.current = null;
        }}
        className={`relative flex-1 overflow-hidden select-none ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
          backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      >
        {workspace.collections.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-slate-400">
            No collections in workspace yet. Create collections to visualize relationships in ERD.
          </div>
        ) : (
          <div
            className="absolute top-0 left-0 origin-top-left"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            }}
          >
            {/* Relationship Lines Layer */}
            <svg
              className="absolute top-0 left-0 pointer-events-none overflow-visible"
              width={4000}
              height={3000}
            >
              <defs>
                <marker
                  id="erd-arrow-one"
                  markerWidth="8"
                  markerHeight="8"
                  refX="6"
                  refY="4"
                  orient="auto"
                >
                  <path d="M 0 1 L 6 4 L 0 7 Z" fill="#2563eb" />
                </marker>
                <marker
                  id="erd-arrow-active"
                  markerWidth="8"
                  markerHeight="8"
                  refX="6"
                  refY="4"
                  orient="auto"
                >
                  <path d="M 0 1 L 6 4 L 0 7 Z" fill="#0f766e" />
                </marker>
              </defs>

              {relations.map((rel) => {
                const srcPos = positions[rel.sourceColId] ?? { x: 40, y: 40 };
                const dstPos = positions[rel.targetColId] ?? { x: 400, y: 40 };

                const sy =
                  srcPos.y +
                  HEADER_HEIGHT +
                  PK_ROW_HEIGHT +
                  rel.sourceFieldIndex * FIELD_ROW_HEIGHT +
                  FIELD_ROW_HEIGHT / 2;
                const dy = dstPos.y + HEADER_HEIGHT + PK_ROW_HEIGHT / 2;

                const goRight = dstPos.x >= srcPos.x;
                const sx = goRight ? srcPos.x + CARD_WIDTH : srcPos.x;
                const dx = goRight ? dstPos.x : dstPos.x + CARD_WIDTH;
                const ctrl = Math.max(70, Math.abs(dx - sx) * 0.48);
                const c1x = goRight ? sx + ctrl : sx - ctrl;
                const c2x = goRight ? dx - ctrl : dx + ctrl;
                const dPath = `M ${sx} ${sy} C ${c1x} ${sy}, ${c2x} ${dy}, ${dx} ${dy}`;
                const isHighlighted =
                  hoveredRelId === rel.id ||
                  selectedCollectionId === rel.sourceColId ||
                  selectedCollectionId === rel.targetColId;
                const midX = (sx + dx) / 2;
                const midY = (sy + dy) / 2;

                return (
                  <g
                    key={rel.id}
                    className="pointer-events-auto cursor-pointer"
                    onMouseEnter={() => setHoveredRelId(rel.id)}
                    onMouseLeave={() => setHoveredRelId(null)}
                  >
                    <path d={dPath} fill="none" stroke="transparent" strokeWidth={14} />
                    <path
                      d={dPath}
                      fill="none"
                      stroke={isHighlighted ? '#0f766e' : '#3b82f6'}
                      strokeWidth={isHighlighted ? 2.5 : 1.75}
                      strokeDasharray={isHighlighted ? undefined : '5 3'}
                      markerEnd={
                        isHighlighted ? 'url(#erd-arrow-active)' : 'url(#erd-arrow-one)'
                      }
                    />
                    <circle cx={sx} cy={sy} r={3.5} fill={isHighlighted ? '#0f766e' : '#3b82f6'} />
                    <g transform={`translate(${midX}, ${midY})`}>
                      <rect
                        x={-54}
                        y={-10}
                        width={108}
                        height={20}
                        rx={4}
                        fill="#ffffff"
                        stroke={isHighlighted ? '#0f766e' : '#cbd5e1'}
                      />
                      <text
                        textAnchor="middle"
                        y={4}
                        fontSize={10}
                        fontFamily="ui-monospace, SFMono-Regular, monospace"
                        fill={isHighlighted ? '#0f766e' : '#475569'}
                      >
                        N:{rel.sourceFieldName} → 1
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>

            {/* Entity Table Cards */}
            {workspace.collections.map((col) => {
              const pos = positions[col.id] ?? { x: 40, y: 40 };
              const isSelected = selectedCollectionId === col.id;
              const recCount = (workspace.records[col.id] ?? []).length;

              return (
                <div
                  key={col.id}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    onSelectCollection(col.id);
                    draggingCardRef.current = {
                      colId: col.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: pos.x,
                      origY: pos.y,
                    };
                  }}
                  onDoubleClick={() => onOpenSchema(col.id)}
                  style={{
                    left: pos.x,
                    top: pos.y,
                    width: CARD_WIDTH,
                  }}
                  className={`absolute bg-white rounded-lg border shadow-sm transition-shadow cursor-move ${
                    isSelected
                      ? 'border-blue-500 ring-2 ring-blue-100 shadow-md'
                      : 'border-slate-300 hover:border-slate-400'
                  }`}
                >
                  {/* Entity Header */}
                  <div
                    style={{ height: HEADER_HEIGHT }}
                    className="px-3.5 border-b border-slate-200 bg-slate-50 rounded-t-lg flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Database className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {col.name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          {col.id} · {recCount} rows
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={() => onOpenSchema(col.id)}
                      className="px-2 py-0.5 text-[10px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 shrink-0"
                    >
                      Schema
                    </button>
                  </div>

                  {/* Primary Key Row */}
                  <div
                    style={{ height: PK_ROW_HEIGHT }}
                    className="px-3 border-b border-slate-100 flex items-center justify-between text-[11px] bg-amber-50/40"
                  >
                    <div className="flex items-center gap-1.5 font-mono font-semibold text-slate-800">
                      <KeyRound className="w-3 h-3 text-amber-600" />
                      <span>id</span>
                    </div>
                    <span className="text-[10px] font-mono text-amber-700 bg-amber-100 px-1.5 rounded">
                      PK · string
                    </span>
                  </div>

                  {/* Field Rows */}
                  <div className="divide-y divide-slate-100">
                    {col.fields.map((f) => {
                      const isRel = f.type === 'relation';
                      return (
                        <div
                          key={f.name}
                          style={{ height: FIELD_ROW_HEIGHT }}
                          className={`px-3 flex items-center justify-between gap-2 text-[11px] ${
                            isRel ? 'bg-blue-50/40' : 'bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            {isRel ? (
                              <Link2 className="w-3 h-3 text-blue-600 shrink-0" />
                            ) : (
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0 ml-0.5 mr-0.5" />
                            )}
                            <span className="font-mono text-slate-800 truncate">{f.name}</span>
                            {f.required && (
                              <span className="text-rose-500 font-bold text-[10px]">*</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {isRel && f.relationCollectionId ? (
                              <span className="text-[10px] font-mono text-blue-700 bg-blue-50 border border-blue-200 px-1.5 rounded">
                                FK → {f.relationCollectionId}
                              </span>
                            ) : (
                              <span className="text-[10px] font-mono text-slate-400">
                                {f.type}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
