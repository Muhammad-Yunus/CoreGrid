import {
  CollectionSchema,
  CoreGridWorkspace,
  DebugMessageEntry,
  EncryptedSecretEnvelope,
  FlowBranchLabel,
  FlowControlAction,
  FlowNode,
  FlowSchema,
  IntegrationConfig,
  NodeRedMessage,
  RoleId,
  SwitchCaseRule,
} from '../types/coregrid';
import { getCachedDecryptedSecret } from './cryptoVault';

export interface ScriptLintDiagnostic {
  line: number;
  severity: 'error' | 'warning';
  rule: string;
  message: string;
}

export interface FlowControlCommand {
  action: FlowControlAction;
  targetId: string;
  targetMode: 'auto' | 'process_id' | 'node_transaction_id' | 'record_id';
  reason?: string;
}

export interface FlowValidationIssue {
  id: string;
  severity: 'error' | 'warning';
  code:
    | 'CYCLE_DETECTED'
    | 'CROSS_FLOW_CYCLE'
    | 'ORPHAN_NODE'
    | 'MISSING_BRANCH'
    | 'INVALID_CONFIG'
    | 'NO_TRIGGER'
    | 'SCRIPT_SYNTAX';
  message: string;
  nodeId?: string;
  edgeId?: string;
}

export function validateScriptSyntax(script: string): string | null {
  let parens = 0;
  let braces = 0;
  let brackets = 0;
  let inSingle = false;
  let inDouble = false;
  let inTick = false;
  let escaped = false;

  for (let i = 0; i < script.length; i++) {
    const ch = script[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (!inDouble && !inTick && ch === "'") {
      inSingle = !inSingle;
      continue;
    }
    if (!inSingle && !inTick && ch === '"') {
      inDouble = !inDouble;
      continue;
    }
    if (!inSingle && !inDouble && ch === '`') {
      inTick = !inTick;
      continue;
    }
    if (inSingle || inDouble || inTick) continue;

    if (ch === '/' && script[i + 1] === '/') {
      while (i < script.length && script[i] !== '\n') i++;
      continue;
    }

    if (ch === '(') parens++;
    else if (ch === ')') parens--;
    else if (ch === '{') braces++;
    else if (ch === '}') braces--;
    else if (ch === '[') brackets++;
    else if (ch === ']') brackets--;

    if (parens < 0) return 'Unexpected closing parenthesis ")".';
    if (braces < 0) return 'Unexpected closing brace "}".';
    if (brackets < 0) return 'Unexpected closing bracket "]".';
  }

  if (inSingle || inDouble || inTick) return 'Unterminated string literal.';
  if (parens !== 0) return 'Unclosed parenthesis "(".';
  if (braces !== 0) return 'Unclosed block brace "{".';
  if (brackets !== 0) return 'Unclosed bracket "[".';
  return null;
}

export function lintNodeRedScript(script: string): ScriptLintDiagnostic[] {
  const diagnostics: ScriptLintDiagnostic[] = [];
  const lines = script.split('\n');

  // 1. Track bracket/quote balance per line
  let parens = 0;
  let braces = 0;
  let brackets = 0;
  let inSingle = false;
  let inDouble = false;
  let inTick = false;

  lines.forEach((lineText, idx) => {
    const lineNo = idx + 1;
    let escaped = false;
    for (let i = 0; i < lineText.length; i++) {
      const ch = lineText[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        continue;
      }
      if (!inDouble && !inTick && ch === "'") {
        inSingle = !inSingle;
        continue;
      }
      if (!inSingle && !inTick && ch === '"') {
        inDouble = !inDouble;
        continue;
      }
      if (!inSingle && !inDouble && ch === '`') {
        inTick = !inTick;
        continue;
      }
      if (inSingle || inDouble || inTick) continue;
      if (ch === '/' && lineText[i + 1] === '/') break;

      if (ch === '(') parens++;
      else if (ch === ')') parens--;
      else if (ch === '{') braces++;
      else if (ch === '}') braces--;
      else if (ch === '[') brackets++;
      else if (ch === ']') brackets--;

      if (parens < 0) {
        diagnostics.push({
          line: lineNo,
          severity: 'error',
          rule: 'syntax/unexpected-paren',
          message: 'Unexpected closing parenthesis ")".',
        });
        parens = 0;
      }
      if (braces < 0) {
        diagnostics.push({
          line: lineNo,
          severity: 'error',
          rule: 'syntax/unexpected-brace',
          message: 'Unexpected closing brace "}".',
        });
        braces = 0;
      }
      if (brackets < 0) {
        diagnostics.push({
          line: lineNo,
          severity: 'error',
          rule: 'syntax/unexpected-bracket',
          message: 'Unexpected closing bracket "]".',
        });
        brackets = 0;
      }
    }

    const stripped = lineText.replace(/\/\/.*$/, '').trim();
    if (!stripped) return;

    if (/\beval\s*\(|\bnew\s+Function\b/.test(stripped)) {
      diagnostics.push({
        line: lineNo,
        severity: 'error',
        rule: 'security/no-eval',
        message: 'Dynamic code execution (eval / new Function) is blocked in sandbox.',
      });
    }
    if (/\b(?:window|document|localStorage)\b/.test(stripped)) {
      diagnostics.push({
        line: lineNo,
        severity: 'error',
        rule: 'sandbox/no-dom-globals',
        message: 'DOM globals (window/document/localStorage) are unavailable inside flow runtime.',
      });
    }
    if (/^if\s*\([^=<>!]+[^=!<>]=[^=][^)]*\)/.test(stripped)) {
      diagnostics.push({
        line: lineNo,
        severity: 'warning',
        rule: 'logic/assignment-in-condition',
        message: 'Possible assignment "=" inside if() condition; did you mean "==" or "==="?',
      });
    }
  });

  if (inSingle || inDouble || inTick) {
    diagnostics.push({
      line: lines.length,
      severity: 'error',
      rule: 'syntax/unterminated-string',
      message: 'Unterminated string literal before end of script.',
    });
  }
  if (parens > 0) {
    diagnostics.push({
      line: lines.length,
      severity: 'error',
      rule: 'syntax/unclosed-paren',
      message: 'Missing closing parenthesis ")".',
    });
  }
  if (braces > 0) {
    diagnostics.push({
      line: lines.length,
      severity: 'error',
      rule: 'syntax/unclosed-brace',
      message: 'Missing closing brace "}".',
    });
  }
  if (brackets > 0) {
    diagnostics.push({
      line: lines.length,
      severity: 'error',
      rule: 'syntax/unclosed-bracket',
      message: 'Missing closing bracket "]".',
    });
  }

  if (script.trim().length > 0 && !/\b(?:return|throw)\b/.test(script)) {
    diagnostics.push({
      line: lines.length,
      severity: 'warning',
      rule: 'nodered/missing-return',
      message: 'Node-RED Function should explicitly end with "return msg;" (or "return null;" / "throw new Error(...)").',
    });
  }

  return diagnostics;
}

export function validateFlowIntegrity(
  flow: FlowSchema,
  workspace: CoreGridWorkspace
): FlowValidationIssue[] {
  const issues: FlowValidationIssue[] = [];
  const nodeMap = new Map<string, FlowNode>(flow.nodes.map((n) => [n.id, n]));

  // 1. Must have a Trigger / Input entry node (trigger, http_request, or mqtt_in)
  const entryNodes = flow.nodes.filter(
    (n) => n.type === 'trigger' || n.type === 'http_request' || n.type === 'mqtt_in'
  );
  if (entryNodes.length === 0) {
    issues.push({
      id: `val_no_trigger_${flow.id}`,
      severity: 'error',
      code: 'NO_TRIGGER',
      message:
        'Flow has no entry node (Trigger, HTTP Request, or MQTT Subscribe). Execution entry point is undefined.',
    });
  }

  // 2. Intra-flow Cycle Detection via 3-color DFS
  const color = new Map<string, 0 | 1 | 2>(); // 0=white, 1=gray, 2=black
  const stack: string[] = [];

  const dfsCycle = (nodeId: string) => {
    color.set(nodeId, 1);
    stack.push(nodeId);
    const outgoing = flow.edges.filter((e) => e.source === nodeId);
    for (const edge of outgoing) {
      if (!nodeMap.has(edge.target)) continue;
      const targetColor = color.get(edge.target) ?? 0;
      if (targetColor === 1) {
        const cycleStart = stack.indexOf(edge.target);
        const cycleLabels = [...stack.slice(cycleStart), edge.target]
          .map((id) => nodeMap.get(id)?.label ?? id)
          .join(' → ');
        issues.push({
          id: `val_cycle_${edge.id}`,
          severity: 'error',
          code: 'CYCLE_DETECTED',
          nodeId: edge.target,
          edgeId: edge.id,
          message: `Cyclic loop detected: ${cycleLabels}. Remove or break this feedback edge.`,
        });
      } else if (targetColor === 0) {
        dfsCycle(edge.target);
      }
    }
    stack.pop();
    color.set(nodeId, 2);
  };

  flow.nodes.forEach((n) => {
    if ((color.get(n.id) ?? 0) === 0) {
      dfsCycle(n.id);
    }
  });

  // 3. Cross-flow Subflow Recursion Detection
  const detectCrossFlowCycle = (
    currentFlowId: string,
    path: string[]
  ): string[] | null => {
    const f = workspace.flows.find((x) => x.id === currentFlowId);
    if (!f) return null;
    for (const n of f.nodes) {
      if (n.type === 'subflow') {
        const targetId = String(n.config.targetFlowId ?? '');
        if (!targetId) continue;
        if (path.includes(targetId)) {
          return [...path, targetId];
        }
        const deeper = detectCrossFlowCycle(targetId, [...path, targetId]);
        if (deeper) return deeper;
      }
    }
    return null;
  };

  const crossCycle = detectCrossFlowCycle(flow.id, [flow.id]);
  if (crossCycle) {
    const names = crossCycle
      .map((id) => workspace.flows.find((f) => f.id === id)?.name ?? id)
      .join(' → ');
    issues.push({
      id: `val_cross_cycle_${flow.id}`,
      severity: 'error',
      code: 'CROSS_FLOW_CYCLE',
      message: `Cross-flow subflow cycle detected: ${names}.`,
    });
  }

  // 4. Reachability / Orphan nodes (entry nodes + catch_error exception roots)
  const catchNodes = flow.nodes.filter((n) => n.type === 'catch_error');
  const reachRoots = [...entryNodes, ...catchNodes];
  if (reachRoots.length > 0) {
    const reachable = new Set<string>();
    const queue = reachRoots.map((t) => t.id);
    reachRoots.forEach((t) => reachable.add(t.id));
    while (queue.length > 0) {
      const curr = queue.shift()!;
      flow.edges
        .filter((e) => e.source === curr)
        .forEach((e) => {
          if (nodeMap.has(e.target) && !reachable.has(e.target)) {
            reachable.add(e.target);
            queue.push(e.target);
          }
        });
    }
    flow.nodes.forEach((n) => {
      if (!reachable.has(n.id)) {
        issues.push({
          id: `val_orphan_${n.id}`,
          severity: 'warning',
          code: 'ORPHAN_NODE',
          nodeId: n.id,
          message: `Node "${n.label}" is unreachable from any entry or catch node.`,
        });
      }
    });
  }

  // 5. Node Configuration & Branch Checks
  flow.nodes.forEach((n) => {
    const outgoing = flow.edges.filter((e) => e.source === n.id);
    if (n.type === 'condition') {
      const boundCol = workspace.collections.find((c) => c.id === flow.collectionId);
      const condMode = n.config.mode === 'switch' ? 'switch' : 'expression';
      if (condMode === 'switch') {
        const prop = String(n.config.switchProperty ?? '').trim();
        if (!prop) {
          issues.push({
            id: `val_switch_prop_${n.id}`,
            severity: 'error',
            code: 'INVALID_CONFIG',
            nodeId: n.id,
            message: `Switch node "${n.label}" must specify a target property or expression.`,
          });
        } else {
          const propSyntax = validateScriptSyntax(prop);
          if (propSyntax) {
            issues.push({
              id: `val_switch_prop_syn_${n.id}`,
              severity: 'error',
              code: 'SCRIPT_SYNTAX',
              nodeId: n.id,
              message: `Switch target expression error in "${n.label}": ${propSyntax}`,
            });
          }
        }

        const cases = Array.isArray(n.config.switchCases)
          ? (n.config.switchCases as SwitchCaseRule[])
          : [];
        if (cases.length === 0) {
          issues.push({
            id: `val_switch_cases_${n.id}`,
            severity: 'error',
            code: 'INVALID_CONFIG',
            nodeId: n.id,
            message: `Switch node "${n.label}" must define at least one Case rule.`,
          });
        }

        const seenLabels = new Set<string>();
        cases.forEach((c, idx) => {
          const lbl = String(c.label ?? '').trim();
          if (!lbl) {
            issues.push({
              id: `val_case_lbl_${n.id}_${idx}`,
              severity: 'error',
              code: 'INVALID_CONFIG',
              nodeId: n.id,
              message: `Switch node "${n.label}" has Case #${idx + 1} with an empty branch label.`,
            });
          } else if (seenLabels.has(lbl)) {
            issues.push({
              id: `val_case_dup_${n.id}_${idx}`,
              severity: 'error',
              code: 'INVALID_CONFIG',
              nodeId: n.id,
              message: `Switch node "${n.label}" has duplicate case label "${lbl}".`,
            });
          } else {
            seenLabels.add(lbl);
          }

          if (!String(c.value ?? '').trim()) {
            issues.push({
              id: `val_case_val_${n.id}_${idx}`,
              severity: 'error',
              code: 'INVALID_CONFIG',
              nodeId: n.id,
              message: `Switch node "${n.label}" case "${lbl || `#${idx + 1}`}" is missing a match value/expression.`,
            });
          } else if (c.operator === 'expr') {
            const exprCheck = validateConditionExpression(String(c.value), boundCol);
            if (!exprCheck.valid) {
              issues.push({
                id: `val_case_expr_${n.id}_${idx}`,
                severity: exprCheck.severity === 'error' ? 'error' : 'warning',
                code: exprCheck.code ?? 'INVALID_CONFIG',
                nodeId: n.id,
                message: `Switch "${n.label}" case "${lbl || `#${idx + 1}`}": ${exprCheck.error}`,
              });
            }
          }

          if (lbl && !outgoing.some((e) => e.branchLabel === lbl)) {
            issues.push({
              id: `val_switch_wire_${n.id}_${idx}`,
              severity: 'warning',
              code: 'MISSING_BRANCH',
              nodeId: n.id,
              message: `Switch "${n.label}" case "${lbl}" is not wired to any downstream node.`,
            });
          }
        });

        const includeDefault = n.config.includeDefaultBranch !== false;
        if (includeDefault && !outgoing.some((e) => e.branchLabel === 'Default')) {
          issues.push({
            id: `val_switch_def_${n.id}`,
            severity: 'warning',
            code: 'MISSING_BRANCH',
            nodeId: n.id,
            message: `Switch "${n.label}" is missing a "Default" fallback branch wire.`,
          });
        }
      } else {
        const expr = deriveConditionExpression(n.config);
        const exprCheck = validateConditionExpression(expr, boundCol);
        if (!exprCheck.valid) {
          issues.push({
            id: `val_cond_expr_${n.id}`,
            severity: exprCheck.severity === 'error' ? 'error' : 'warning',
            code: exprCheck.code ?? 'INVALID_CONFIG',
            nodeId: n.id,
            message: `Condition "${n.label}": ${exprCheck.error}`,
          });
        }

        const hasTrue = outgoing.some((e) => e.branchLabel === 'True');
        const hasFalse = outgoing.some((e) => e.branchLabel === 'False');
        if (!hasTrue || !hasFalse) {
          issues.push({
            id: `val_branch_${n.id}`,
            severity: 'warning',
            code: 'MISSING_BRANCH',
            nodeId: n.id,
            message: `Condition "${n.label}" is missing a ${
              !hasTrue && !hasFalse ? 'True & False' : !hasTrue ? 'True' : 'False'
            } branch wire.`,
          });
        }
      }
    }

    if (n.type === 'approval_wait') {
      const hasApp = outgoing.some((e) => e.branchLabel === 'Approved');
      const hasRej = outgoing.some((e) => e.branchLabel === 'Rejected');
      if (!hasApp) {
        issues.push({
          id: `val_app_branch_${n.id}`,
          severity: 'warning',
          code: 'MISSING_BRANCH',
          nodeId: n.id,
          message: `Approval Gate "${n.label}" has no "Approved" downstream path connected.${
            !hasRej ? ' ("Rejected" branch is also unconnected.)' : ''
          }`,
        });
      }
    }

    if (n.type === 'rule_eval') {
      const dtId = String(n.config.decisionTableId ?? '');
      if (!dtId || !workspace.decisionTables.some((dt) => dt.id === dtId)) {
        issues.push({
          id: `val_rule_cfg_${n.id}`,
          severity: 'error',
          code: 'INVALID_CONFIG',
          nodeId: n.id,
          message: `Rule Eval "${n.label}" references a missing or unselected Decision Table.`,
        });
      }
    }

    if (n.type === 'subflow') {
      const targetFlowId = String(n.config.targetFlowId ?? '');
      if (!targetFlowId || !workspace.flows.some((f) => f.id === targetFlowId)) {
        issues.push({
          id: `val_subflow_${n.id}`,
          severity: 'error',
          code: 'INVALID_CONFIG',
          nodeId: n.id,
          message: `Subflow Call "${n.label}" must target an existing flow.`,
        });
      } else if (targetFlowId === flow.id) {
        issues.push({
          id: `val_self_subflow_${n.id}`,
          severity: 'error',
          code: 'CROSS_FLOW_CYCLE',
          nodeId: n.id,
          message: `Subflow Call "${n.label}" cannot invoke itself recursively.`,
        });
      }
    }

    if (n.type === 'function') {
      const lintDiags = lintNodeRedScript(String(n.config.script ?? ''));
      const firstErr = lintDiags.find((d) => d.severity === 'error');
      if (firstErr) {
        issues.push({
          id: `val_script_${n.id}`,
          severity: 'error',
          code: 'SCRIPT_SYNTAX',
          nodeId: n.id,
          message: `Script error in "${n.label}" (Line ${firstErr.line}): ${firstErr.message}`,
        });
      }
    }

    if (n.type === 'wait') {
      const waitExpr = String(n.config.waitUntilExpr ?? '').trim();
      const dtCheck = validateDateTimeExpression(waitExpr);
      if (!dtCheck.valid) {
        issues.push({
          id: `val_wait_${n.id}`,
          severity: 'error',
          code: dtCheck.code ?? 'INVALID_CONFIG',
          nodeId: n.id,
          message: `Wait node "${n.label}": ${dtCheck.error}`,
        });
      }
    }

    if (n.type === 'approval_wait') {
      const grpId = String(n.config.assigneeGroupId ?? '').trim();
      if (grpId && !(workspace.orgGroups ?? []).some((g) => g.id === grpId)) {
        issues.push({
          id: `val_app_grp_${n.id}`,
          severity: 'warning',
          code: 'INVALID_CONFIG',
          nodeId: n.id,
          message: `Approval Gate "${n.label}" references Org Group "${grpId}" which does not exist.`,
        });
      }
    }

    if (
      n.type === 'webhook' ||
      n.type === 'telegram' ||
      n.type === 'email' ||
      n.type === 'mqtt_out' ||
      n.type === 'notification'
    ) {
      const cfgId = String(n.config.integrationConfigId ?? '').trim();
      const boundCfg = cfgId
        ? (workspace.integrationConfigs ?? []).find((c) => c.id === cfgId && c.kind === n.type)
        : undefined;
      if (cfgId && !boundCfg) {
        issues.push({
          id: `val_int_missing_${n.id}`,
          severity: 'error',
          code: 'INVALID_CONFIG',
          nodeId: n.id,
          message: `Integration "${n.label}" references config profile "${cfgId}" which was deleted or not found.`,
        });
      } else if (boundCfg && !boundCfg.enabled) {
        issues.push({
          id: `val_int_disabled_${n.id}`,
          severity: 'warning',
          code: 'INVALID_CONFIG',
          nodeId: n.id,
          message: `Integration "${n.label}" is bound to disabled profile "${boundCfg.name}".`,
        });
      }

      if (
        n.type === 'webhook' &&
        !String(n.config.url ?? '').trim() &&
        !String(boundCfg?.settings?.baseUrl ?? '').trim()
      ) {
        issues.push({
          id: `val_webhook_${n.id}`,
          severity: 'error',
          code: 'INVALID_CONFIG',
          nodeId: n.id,
          message: `HTTP Webhook "${n.label}" is missing a target URL or bound config Base URL.`,
        });
      }

      if (n.type === 'mqtt_out' && !String(n.config.topic ?? '').trim()) {
        issues.push({
          id: `val_mqtt_${n.id}`,
          severity: 'warning',
          code: 'INVALID_CONFIG',
          nodeId: n.id,
          message: `MQTT Publish "${n.label}" has an empty topic (will fallback to msg.topic).`,
        });
      }

      if (
        n.type === 'telegram' &&
        !String(n.config.chatId ?? '').trim() &&
        !String(boundCfg?.settings?.defaultChatId ?? '').trim()
      ) {
        issues.push({
          id: `val_tg_${n.id}`,
          severity: 'warning',
          code: 'INVALID_CONFIG',
          nodeId: n.id,
          message: `Telegram node "${n.label}" has no Chat ID configured.`,
        });
      }

      if (n.type === 'email' && !String(n.config.to ?? '').trim()) {
        issues.push({
          id: `val_email_${n.id}`,
          severity: 'warning',
          code: 'INVALID_CONFIG',
          nodeId: n.id,
          message: `Email node "${n.label}" has no recipient ("To") configured.`,
        });
      }
    }

    if (n.type === 'http_request') {
      const boundCol = workspace.collections.find((c) => c.id === flow.collectionId);
      const pathStr = String(n.config.path ?? '').trim();
      if (!pathStr || !pathStr.startsWith('/')) {
        issues.push({
          id: `val_httpreq_path_${n.id}`,
          severity: 'error',
          code: 'INVALID_CONFIG',
          nodeId: n.id,
          message: `HTTP Request "${n.label}" endpoint path must start with "/" (e.g. /api/v1/ingest).`,
        });
      }

      const cfgId = String(n.config.integrationConfigId ?? '').trim();
      const boundCfg = cfgId
        ? (workspace.integrationConfigs ?? []).find((c) => c.id === cfgId && c.kind === 'webhook')
        : undefined;
      if (cfgId && !boundCfg) {
        issues.push({
          id: `val_httpreq_cfg_${n.id}`,
          severity: 'error',
          code: 'INVALID_CONFIG',
          nodeId: n.id,
          message: `HTTP Request "${n.label}" references missing HTTP Integration profile "${cfgId}".`,
        });
      }

      const scheme = normalizeAuthScheme(
        boundCfg && n.config.authType === 'inherit'
          ? String(boundCfg.settings?.authType ?? 'none')
          : String(n.config.authType ?? (boundCfg ? boundCfg.settings?.authType : 'none'))
      );
      if (scheme !== 'none') {
        const hasSecret =
          Boolean(boundCfg?.encryptedSecrets?.authSecret) ||
          Boolean(n.config.authSecretEnv);
        if (!hasSecret) {
          issues.push({
            id: `val_httpreq_secret_${n.id}`,
            severity: 'warning',
            code: 'INVALID_CONFIG',
            nodeId: n.id,
            message: `HTTP Request "${n.label}" requires ${scheme.toUpperCase()} auth, but no encrypted secret is saved yet.`,
          });
        }
      }

      const schemaRaw = String(n.config.requestSchemaJson ?? '').trim();
      if (schemaRaw) {
        try {
          const parsed = JSON.parse(schemaRaw);
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            issues.push({
              id: `val_httpreq_schema_${n.id}`,
              severity: 'error',
              code: 'SCRIPT_SYNTAX',
              nodeId: n.id,
              message: `HTTP Request "${n.label}" JSON Schema must be a JSON object.`,
            });
          }
        } catch {
          issues.push({
            id: `val_httpreq_schema_${n.id}`,
            severity: 'error',
            code: 'SCRIPT_SYNTAX',
            nodeId: n.id,
            message: `HTTP Request "${n.label}" contains invalid Request JSON Schema syntax.`,
          });
        }
      }

      const valExpr = String(n.config.validationExpression ?? '').trim();
      if (valExpr) {
        const exprCheck = validateConditionExpression(valExpr, boundCol);
        if (!exprCheck.valid) {
          issues.push({
            id: `val_httpreq_expr_${n.id}`,
            severity: 'error',
            code: exprCheck.code ?? 'INVALID_CONFIG',
            nodeId: n.id,
            message: `HTTP Request "${n.label}" Validation Expression: ${exprCheck.error}`,
          });
        }
      }
    }

    if (n.type === 'http_response') {
      const codeRaw = String(n.config.statusCode ?? '200').trim();
      if (!codeRaw.includes('{{')) {
        const codeNum = Number(codeRaw);
        if (!Number.isInteger(codeNum) || codeNum < 100 || codeNum > 599) {
          issues.push({
            id: `val_httpres_code_${n.id}`,
            severity: 'error',
            code: 'INVALID_CONFIG',
            nodeId: n.id,
            message: `HTTP Response "${n.label}" status code must be an integer between 100 and 599.`,
          });
        }
      }
      const headersRaw = String(n.config.headersJson ?? '').trim();
      if (headersRaw) {
        try {
          const sanitized = headersRaw.replace(/\{\{[^}]+\}\}/g, 'tpl');
          const parsed = JSON.parse(sanitized);
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            issues.push({
              id: `val_httpres_hdr_${n.id}`,
              severity: 'error',
              code: 'SCRIPT_SYNTAX',
              nodeId: n.id,
              message: `HTTP Response "${n.label}" headers must be a JSON object.`,
            });
          }
        } catch {
          issues.push({
            id: `val_httpres_hdr_${n.id}`,
            severity: 'error',
            code: 'SCRIPT_SYNTAX',
            nodeId: n.id,
            message: `HTTP Response "${n.label}" Headers JSON has invalid syntax.`,
          });
        }
      }
      if (n.config.bodyMode === 'json') {
        const bodyRaw = String(n.config.bodyTemplate ?? '').trim();
        if (bodyRaw) {
          try {
            const sanitized = bodyRaw
              .replace(/"\{\{[^}]+\}\}"/g, '"__tpl__"')
              .replace(/\{\{[^}]+\}\}/g, '"__tpl__"');
            JSON.parse(sanitized);
          } catch {
            issues.push({
              id: `val_httpres_body_${n.id}`,
              severity: 'error',
              code: 'SCRIPT_SYNTAX',
              nodeId: n.id,
              message: `HTTP Response "${n.label}" JSON Body template has invalid JSON syntax.`,
            });
          }
        }
      }
    }

    if (n.type === 'mqtt_in') {
      const topicPattern = String(n.config.topicPattern ?? '').trim();
      if (!topicPattern) {
        issues.push({
          id: `val_mqtt_in_topic_${n.id}`,
          severity: 'error',
          code: 'INVALID_CONFIG',
          nodeId: n.id,
          message: `MQTT Subscribe "${n.label}" must specify a topic pattern (e.g. devices/+/telemetry).`,
        });
      }
      const cfgId = String(n.config.integrationConfigId ?? '').trim();
      const boundCfg = cfgId
        ? (workspace.integrationConfigs ?? []).find(
            (c) => c.id === cfgId && (c.kind === 'mqtt_in' || c.kind === 'mqtt_out')
          )
        : undefined;
      if (cfgId && !boundCfg) {
        issues.push({
          id: `val_mqtt_in_cfg_${n.id}`,
          severity: 'error',
          code: 'INVALID_CONFIG',
          nodeId: n.id,
          message: `MQTT Subscribe "${n.label}" references missing MQTT profile "${cfgId}".`,
        });
      } else if (boundCfg && !boundCfg.enabled) {
        issues.push({
          id: `val_mqtt_in_dis_${n.id}`,
          severity: 'warning',
          code: 'INVALID_CONFIG',
          nodeId: n.id,
          message: `MQTT Subscribe "${n.label}" is bound to disabled profile "${boundCfg.name}".`,
        });
      }
    }

    if (n.type === 'catch_error') {
      if (n.config.scope === 'selected') {
        const targets = Array.isArray(n.config.targetNodeIds) ? n.config.targetNodeIds : [];
        if (targets.length === 0) {
          issues.push({
            id: `val_catch_sel_${n.id}`,
            severity: 'warning',
            code: 'INVALID_CONFIG',
            nodeId: n.id,
            message: `Catch Error "${n.label}" is set to "Selected nodes" but has no target nodes checked.`,
          });
        }
      }
      if (outgoing.length === 0) {
        issues.push({
          id: `val_catch_wire_${n.id}`,
          severity: 'warning',
          code: 'MISSING_BRANCH',
          nodeId: n.id,
          message: `Catch Error "${n.label}" has no downstream recovery/logging node wired.`,
        });
      }
    }
  });

  return issues;
}

// ============================================================================
// Node-RED Message Path Resolution & Interpolation
// ============================================================================

export function getMsgPathValue(msg: NodeRedMessage, rawPath: string): unknown {
  const clean = rawPath.trim().replace(/^msg\./, '');
  if (!clean || clean === 'msg') return msg;
  const parts = clean.split('.');
  let curr: unknown = msg;
  for (const part of parts) {
    if (curr === null || curr === undefined) return undefined;
    if (part === 'length' && (typeof curr === 'string' || Array.isArray(curr))) {
      curr = curr.length;
    } else if (typeof curr === 'object') {
      curr = (curr as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return curr;
}

export function setMsgPathValue(msg: NodeRedMessage, rawPath: string, value: unknown): NodeRedMessage {
  const clean = rawPath.trim().replace(/^msg\./, '');
  if (!clean) return msg;
  const clone: NodeRedMessage = {
    ...msg,
    payload:
      msg.payload && typeof msg.payload === 'object' && !Array.isArray(msg.payload)
        ? { ...(msg.payload as Record<string, unknown>) }
        : Array.isArray(msg.payload)
        ? [...msg.payload]
        : msg.payload,
  };
  const parts = clean.split('.');
  let curr: Record<string, unknown> = clone;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (!curr[p] || typeof curr[p] !== 'object' || Array.isArray(curr[p])) {
      curr[p] = {};
    } else {
      curr[p] = { ...(curr[p] as Record<string, unknown>) };
    }
    curr = curr[p] as Record<string, unknown>;
  }
  curr[parts[parts.length - 1]] = value;
  return clone;
}

export function interpolateNodeRedTemplate(template: string, msg: NodeRedMessage): string {
  if (!template) return '';
  return template.replace(/\{\{([^}]+)\}\}/g, (_, exprRaw) => {
    const expr = String(exprRaw).trim();
    if (expr.startsWith('msg.') || expr === 'msg') {
      const val = getMsgPathValue(msg, expr);
      if (val === undefined || val === null) return '';
      return typeof val === 'object' ? JSON.stringify(val) : String(val);
    }
    // Fallback: check msg.payload[expr] first, then msg[expr]
    const payloadObj =
      msg.payload && typeof msg.payload === 'object' && !Array.isArray(msg.payload)
        ? (msg.payload as Record<string, unknown>)
        : undefined;
    if (payloadObj && payloadObj[expr] !== undefined && payloadObj[expr] !== null) {
      return String(payloadObj[expr]);
    }
    const topVal = msg[expr];
    if (topVal !== undefined && topVal !== null) {
      return typeof topVal === 'object' ? JSON.stringify(topVal) : String(topVal);
    }
    return '';
  });
}

// ============================================================================
// CSP-Safe Node-RED Function Script Runner (No eval / new Function)
// ============================================================================

interface ScriptRuntimeScope {
  msg: NodeRedMessage;
  env: Record<string, unknown>;
  vars: Record<string, unknown>;
  logs: Array<{ level: 'info' | 'warn' | 'error'; data: unknown }>;
  flowControlCommands: FlowControlCommand[];
}

function splitTopLevelArgs(input: string, sep = ','): string[] {
  const parts: string[] = [];
  let buf = '';
  let parens = 0;
  let braces = 0;
  let brackets = 0;
  let quote: string | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      buf += ch;
      if (ch === '\\') {
        i++;
        if (i < input.length) buf += input[i];
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      buf += ch;
      continue;
    }
    if (ch === '(') parens++;
    else if (ch === ')') parens--;
    else if (ch === '{') braces++;
    else if (ch === '}') braces--;
    else if (ch === '[') brackets++;
    else if (ch === ']') brackets--;

    if (ch === sep && parens === 0 && braces === 0 && brackets === 0) {
      parts.push(buf.trim());
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) parts.push(buf.trim());
  return parts;
}

function evalScriptExpr(rawExpr: string, scope: ScriptRuntimeScope): unknown {
  const expr = rawExpr.trim();
  if (!expr) return undefined;

  // Strip wrapping parentheses if balanced
  if (expr.startsWith('(') && expr.endsWith(')')) {
    let depth = 0;
    let wrapped = true;
    let q: string | null = null;
    for (let i = 0; i < expr.length - 1; i++) {
      const ch = expr[i];
      if (q) {
        if (ch === '\\') i++;
        else if (ch === q) q = null;
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') q = ch;
      else if (ch === '(') depth++;
      else if (ch === ')') {
        depth--;
        if (depth === 0) {
          wrapped = false;
          break;
        }
      }
    }
    if (wrapped) return evalScriptExpr(expr.slice(1, -1), scope);
  }

  // String literal
  if (
    (expr.startsWith("'") && expr.endsWith("'")) ||
    (expr.startsWith('"') && expr.endsWith('"'))
  ) {
    return expr.slice(1, -1);
  }
  if (expr.startsWith('`') && expr.endsWith('`')) {
    return expr.slice(1, -1).replace(/\$\{([^}]+)\}/g, (_, inner) => {
      const v = evalScriptExpr(inner, scope);
      return v === undefined || v === null ? '' : String(v);
    });
  }

  // Booleans / null / undefined / numbers
  if (expr === 'true') return true;
  if (expr === 'false') return false;
  if (expr === 'null') return null;
  if (expr === 'undefined') return undefined;
  if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);

  // Array literal
  if (expr.startsWith('[') && expr.endsWith(']')) {
    const inner = expr.slice(1, -1).trim();
    if (!inner) return [];
    return splitTopLevelArgs(inner, ',').map((item) => evalScriptExpr(item, scope));
  }

  // Object literal
  if (expr.startsWith('{') && expr.endsWith('}')) {
    const inner = expr.slice(1, -1).trim();
    if (!inner) return {};
    const out: Record<string, unknown> = {};
    for (const pair of splitTopLevelArgs(inner, ',')) {
      const colonIdx = pair.indexOf(':');
      if (colonIdx === -1) {
        const key = pair.trim();
        out[key] = evalScriptExpr(key, scope);
      } else {
        const key = pair.slice(0, colonIdx).trim().replace(/^["']|["']$/g, '');
        const val = evalScriptExpr(pair.slice(colonIdx + 1), scope);
        out[key] = val;
      }
    }
    return out;
  }

  // Find top-level operator without substring collision (e.g. '==' inside '===')
  const KNOWN_OPS = [
    '===',
    '!==',
    '==',
    '!=',
    '>=',
    '<=',
    '&&',
    '||',
    '??',
    '>',
    '<',
    '+',
    '-',
    '*',
    '/',
    '%',
  ];

  const findTopLevelOp = (ops: string[], rightToLeft = false): { idx: number; op: string } | null => {
    let parens = 0;
    let braces = 0;
    let brackets = 0;
    let quote: string | null = null;
    const opSet = new Set(ops);
    const hits: Array<{ idx: number; op: string }> = [];

    for (let i = 0; i < expr.length; i++) {
      const ch = expr[i];
      if (quote) {
        if (ch === '\\') {
          i++;
          continue;
        }
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        quote = ch;
        continue;
      }
      if (ch === '(') parens++;
      else if (ch === ')') parens--;
      else if (ch === '{') braces++;
      else if (ch === '}') braces--;
      else if (ch === '[') brackets++;
      else if (ch === ']') brackets--;

      const matchedKnown = KNOWN_OPS.find((k) => expr.slice(i, i + k.length) === k);
      if (matchedKnown) {
        if (parens === 0 && braces === 0 && brackets === 0 && opSet.has(matchedKnown)) {
          if (!((matchedKnown === '-' || matchedKnown === '+') && i === 0)) {
            hits.push({ idx: i, op: matchedKnown });
          }
        }
        i += matchedKnown.length - 1;
      }
    }

    if (hits.length === 0) return null;
    return rightToLeft ? hits[hits.length - 1] : hits[0];
  };

  // Logical OR / AND
  const orHit = findTopLevelOp(['||', '??'], true);
  if (orHit) {
    const left = evalScriptExpr(expr.slice(0, orHit.idx), scope);
    if (orHit.op === '??') {
      return left !== null && left !== undefined
        ? left
        : evalScriptExpr(expr.slice(orHit.idx + 2), scope);
    }
    return left ? left : evalScriptExpr(expr.slice(orHit.idx + 2), scope);
  }

  const andHit = findTopLevelOp(['&&'], true);
  if (andHit) {
    const left = evalScriptExpr(expr.slice(0, andHit.idx), scope);
    return left ? evalScriptExpr(expr.slice(andHit.idx + 2), scope) : left;
  }

  // Equality / Comparison
  const cmpHit = findTopLevelOp(['===', '!==', '==', '!=', '>=', '<=', '>', '<'], true);
  if (cmpHit) {
    const l = evalScriptExpr(expr.slice(0, cmpHit.idx), scope);
    const r = evalScriptExpr(expr.slice(cmpHit.idx + cmpHit.op.length), scope);
    const cmpOrder = (a: unknown, b: unknown, op: '>' | '<' | '>=' | '<='): boolean => {
      const na = typeof a === 'number' ? a : a !== '' && a !== null && a !== undefined ? Number(a) : NaN;
      const nb = typeof b === 'number' ? b : b !== '' && b !== null && b !== undefined ? Number(b) : NaN;
      if (!Number.isNaN(na) && !Number.isNaN(nb)) {
        if (op === '>') return na > nb;
        if (op === '<') return na < nb;
        if (op === '>=') return na >= nb;
        return na <= nb;
      }
      const sa = String(a ?? '');
      const sb = String(b ?? '');
      if (op === '>') return sa > sb;
      if (op === '<') return sa < sb;
      if (op === '>=') return sa >= sb;
      return sa <= sb;
    };
    switch (cmpHit.op) {
      case '===':
        return l === r;
      case '!==':
        return l !== r;
      case '==':
        // eslint-disable-next-line eqeqeq
        return l == r;
      case '!=':
        // eslint-disable-next-line eqeqeq
        return l != r;
      case '>':
        return cmpOrder(l, r, '>');
      case '<':
        return cmpOrder(l, r, '<');
      case '>=':
        return cmpOrder(l, r, '>=');
      case '<=':
        return cmpOrder(l, r, '<=');
    }
  }

  // Addition / Subtraction
  const addHit = findTopLevelOp(['+', '-'], true);
  if (addHit) {
    const leftRaw = expr.slice(0, addHit.idx).trim();
    if (leftRaw.length > 0 && !/[+\-*/%(=,]$/.test(leftRaw)) {
      const l = evalScriptExpr(leftRaw, scope);
      const r = evalScriptExpr(expr.slice(addHit.idx + 1), scope);
      if (addHit.op === '+') {
        if (typeof l === 'string' || typeof r === 'string') {
          return `${l ?? ''}${r ?? ''}`;
        }
        return Number(l ?? 0) + Number(r ?? 0);
      }
      return Number(l ?? 0) - Number(r ?? 0);
    }
  }

  // Multiply / Divide / Modulo
  const mulHit = findTopLevelOp(['*', '/', '%'], true);
  if (mulHit) {
    const l = Number(evalScriptExpr(expr.slice(0, mulHit.idx), scope) ?? 0);
    const r = Number(evalScriptExpr(expr.slice(mulHit.idx + 1), scope) ?? 0);
    if (mulHit.op === '*') return l * r;
    if (mulHit.op === '/') return r === 0 ? 0 : l / r;
    return r === 0 ? 0 : l % r;
  }

  // Unary negation
  if (expr.startsWith('!')) {
    return !evalScriptExpr(expr.slice(1), scope);
  }

  // Function & Method Calls
  const callMatch = expr.match(/^(.+?)\((.*)\)$/s);
  if (callMatch) {
    const fnPath = callMatch[1].trim();
    const args = callMatch[2].trim()
      ? splitTopLevelArgs(callMatch[2]).map((a) => evalScriptExpr(a, scope))
      : [];

    if (fnPath === 'Number') return Number(args[0] ?? 0);
    if (fnPath === 'String') return String(args[0] ?? '');
    if (fnPath === 'Boolean') return Boolean(args[0]);
    if (fnPath === 'Date.now') return Date.now();
    if (fnPath === 'new Date().toISOString' || fnPath === 'now') return new Date().toISOString();
    if (fnPath === 'Math.round') return Math.round(Number(args[0] ?? 0));
    if (fnPath === 'Math.floor') return Math.floor(Number(args[0] ?? 0));
    if (fnPath === 'Math.ceil') return Math.ceil(Number(args[0] ?? 0));
    if (fnPath === 'Math.max') return Math.max(...args.map((a) => Number(a ?? 0)));
    if (fnPath === 'Math.min') return Math.min(...args.map((a) => Number(a ?? 0)));
    if (fnPath === 'JSON.stringify') return JSON.stringify(args[0]);
    if (fnPath === 'JSON.parse') {
      try {
        return JSON.parse(String(args[0] ?? '{}'));
      } catch {
        return {};
      }
    }
    if (fnPath === 'node.log') {
      scope.logs.push({ level: 'info', data: args.length === 1 ? args[0] : args });
      return undefined;
    }
    if (fnPath === 'node.warn') {
      scope.logs.push({ level: 'warn', data: args.length === 1 ? args[0] : args });
      return undefined;
    }
    if (fnPath === 'node.error') {
      scope.logs.push({ level: 'error', data: args.length === 1 ? args[0] : args });
      return undefined;
    }

    if (fnPath === 'flowControl.closeWait' || fnPath === 'flowControl.close') {
      scope.flowControlCommands.push({
        action: 'close',
        targetId: String(args[0] ?? scope.msg.meta?.flow_node_transaction_id ?? scope.msg.meta?.flow_process_id ?? ''),
        targetMode: 'auto',
        reason: args[1] !== undefined ? String(args[1]) : undefined,
      });
      return true;
    }
    if (fnPath === 'flowControl.skipNode' || fnPath === 'flowControl.skip') {
      scope.flowControlCommands.push({
        action: 'skip',
        targetId: String(args[0] ?? scope.msg.meta?.flow_node_transaction_id ?? scope.msg.meta?.flow_process_id ?? ''),
        targetMode: 'auto',
        reason: args[1] !== undefined ? String(args[1]) : undefined,
      });
      return true;
    }
    if (fnPath === 'flowControl.terminateProcess' || fnPath === 'flowControl.terminate') {
      scope.flowControlCommands.push({
        action: 'terminate',
        targetId: String(args[0] ?? scope.msg.meta?.flow_process_id ?? scope.msg.meta?.flow_node_transaction_id ?? ''),
        targetMode: 'auto',
        reason: args[1] !== undefined ? String(args[1]) : undefined,
      });
      return true;
    }
    if (fnPath === 'flowControl.signal') {
      const actRaw = String(args[0] ?? 'close').toLowerCase();
      const action: FlowControlAction =
        actRaw === 'skip' || actRaw === 'terminate' ? actRaw : 'close';
      scope.flowControlCommands.push({
        action,
        targetId: String(args[1] ?? ''),
        targetMode: 'auto',
        reason: args[2] !== undefined ? String(args[2]) : undefined,
      });
      return true;
    }

    if (fnPath === 'today') return new Date().toISOString().slice(0, 10);
    if (fnPath === 'date' || fnPath === 'dateTime' || fnPath === 'DateTime.parse') {
      const d = parseDateLike(args[0] ?? new Date());
      return d ? d.toISOString() : null;
    }
    if (fnPath === 'addMinutes' || fnPath === 'DateTime.addMinutes') {
      const d = parseDateLike(args[0] ?? new Date());
      return d ? new Date(d.getTime() + Number(args[1] ?? 0) * 60000).toISOString() : null;
    }
    if (fnPath === 'subMinutes') {
      const d = parseDateLike(args[0] ?? new Date());
      return d ? new Date(d.getTime() - Number(args[1] ?? 0) * 60000).toISOString() : null;
    }
    if (fnPath === 'addHours' || fnPath === 'DateTime.addHours') {
      const d = parseDateLike(args[0] ?? new Date());
      return d ? new Date(d.getTime() + Number(args[1] ?? 0) * 3600000).toISOString() : null;
    }
    if (fnPath === 'subHours') {
      const d = parseDateLike(args[0] ?? new Date());
      return d ? new Date(d.getTime() - Number(args[1] ?? 0) * 3600000).toISOString() : null;
    }
    if (fnPath === 'addDays' || fnPath === 'DateTime.addDays') {
      const d = parseDateLike(args[0] ?? new Date());
      return d ? new Date(d.getTime() + Number(args[1] ?? 0) * 86400000).toISOString() : null;
    }
    if (fnPath === 'subDays' || fnPath === 'DateTime.subDays') {
      const d = parseDateLike(args[0] ?? new Date());
      return d ? new Date(d.getTime() - Number(args[1] ?? 0) * 86400000).toISOString() : null;
    }
    if (fnPath === 'startOfDay') {
      const d = parseDateLike(args[0] ?? new Date());
      if (!d) return null;
      const copy = new Date(d);
      copy.setHours(0, 0, 0, 0);
      return copy.toISOString();
    }
    if (fnPath === 'endOfDay') {
      const d = parseDateLike(args[0] ?? new Date());
      if (!d) return null;
      const copy = new Date(d);
      copy.setHours(23, 59, 59, 999);
      return copy.toISOString();
    }
    if (fnPath === 'setTime') {
      const d = parseDateLike(args[0] ?? new Date());
      if (!d) return null;
      const [hh, mm] = String(args[1] ?? '09:00').split(':').map((x) => parseInt(x, 10) || 0);
      const copy = new Date(d);
      copy.setHours(hh, mm, 0, 0);
      return copy.toISOString();
    }

    if (fnPath === 'Array.isArray') return Array.isArray(args[0]);

    const lastDot = fnPath.lastIndexOf('.');
    if (lastDot > 0) {
      const target = evalScriptExpr(fnPath.slice(0, lastDot), scope);
      const method = fnPath.slice(lastDot + 1);
      if (typeof target === 'string') {
        if (method === 'toUpperCase') return target.toUpperCase();
        if (method === 'toLowerCase') return target.toLowerCase();
        if (method === 'trim') return target.trim();
        if (method === 'includes') return target.includes(String(args[0] ?? ''));
        if (method === 'startsWith') return target.startsWith(String(args[0] ?? ''));
        if (method === 'endsWith') return target.endsWith(String(args[0] ?? ''));
        if (method === 'split') return target.split(String(args[0] ?? ','));
      }
      if (typeof target === 'number') {
        if (method === 'toFixed') return Number(target.toFixed(Number(args[0] ?? 2)));
      }
      if (Array.isArray(target)) {
        if (method === 'join') return target.join(String(args[0] ?? ', '));
        if (method === 'includes') return target.includes(args[0]);
      }
    }
  }

  // Variable & Path Lookup
  if (expr === 'msg') return scope.msg;
  if (expr.startsWith('msg.')) return getMsgPathValue(scope.msg, expr);
  if (expr === 'env') return scope.env;
  if (expr.startsWith('env.')) {
    return scope.env[expr.slice(4)];
  }
  if (Object.prototype.hasOwnProperty.call(scope.vars, expr)) {
    return scope.vars[expr];
  }
  if (expr.includes('.')) {
    const [root, ...rest] = expr.split('.');
    let cur: unknown = scope.vars[root];
    for (const part of rest) {
      if (cur && typeof cur === 'object') {
        if (part === 'length' && (Array.isArray(cur) || typeof cur === 'string')) {
          return (cur as unknown[]).length;
        }
        cur = (cur as Record<string, unknown>)[part];
      } else {
        return undefined;
      }
    }
    return cur;
  }
  return undefined;
}

function parseScriptStatements(code: string): string[] {
  const stmts: string[] = [];
  let buf = '';
  let parens = 0;
  let braces = 0;
  let brackets = 0;
  let quote: string | null = null;

  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (quote) {
      buf += ch;
      if (ch === '\\') {
        i++;
        if (i < code.length) buf += code[i];
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '/' && code[i + 1] === '/') {
      while (i < code.length && code[i] !== '\n') i++;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      buf += ch;
      continue;
    }
    if (ch === '(') parens++;
    else if (ch === ')') parens--;
    else if (ch === '{') braces++;
    else if (ch === '}') braces--;
    else if (ch === '[') brackets++;
    else if (ch === ']') brackets--;

    buf += ch;
    if (parens === 0 && braces === 0 && brackets === 0) {
      if (ch === ';') {
        stmts.push(buf.slice(0, -1).trim());
        buf = '';
      } else if (ch === '}') {
        // Peek ahead to keep `} else { ... }` attached
        const rest = code.slice(i + 1).trimStart();
        if (!rest.startsWith('else')) {
          stmts.push(buf.trim());
          buf = '';
        }
      }
    }
  }
  if (buf.trim()) stmts.push(buf.trim());
  return stmts.filter(Boolean);
}

function executeScriptBlock(
  statements: string[],
  scope: ScriptRuntimeScope
): { returned: boolean; returnValue: NodeRedMessage | null; thrownError?: string } {
  for (const rawStmt of statements) {
    const stmt = rawStmt.trim();
    if (!stmt) continue;

    // throw ...
    if (stmt.startsWith('throw ')) {
      const throwExpr = stmt.slice(6).trim();
      const errMatch = throwExpr.match(/^new\s+Error\s*\(([\s\S]*)\)$/);
      const evaluated = errMatch
        ? evalScriptExpr(errMatch[1], scope)
        : evalScriptExpr(throwExpr, scope);
      return {
        returned: true,
        returnValue: null,
        thrownError: String(evaluated ?? 'Unhandled exception thrown in Function script'),
      };
    }

    // return ...
    if (stmt.startsWith('return ')) {
      const expr = stmt.slice(7).trim();
      if (expr === 'null') {
        return { returned: true, returnValue: null };
      }
      const val = evalScriptExpr(expr, scope);
      if (val && typeof val === 'object' && 'payload' in (val as Record<string, unknown>)) {
        return { returned: true, returnValue: val as NodeRedMessage };
      }
      return { returned: true, returnValue: scope.msg };
    }
    if (stmt === 'return') {
      return { returned: true, returnValue: scope.msg };
    }

    // if (...) { ... } [else { ... }]
    const ifMatch = stmt.match(/^if\s*\(([\s\S]+?)\)\s*\{([\s\S]*)\}(?:\s*else\s*\{([\s\S]*)\})?$/);
    if (ifMatch) {
      const condPassed = Boolean(evalScriptExpr(ifMatch[1], scope));
      const branchCode = condPassed ? ifMatch[2] : ifMatch[3];
      if (branchCode) {
        const res = executeScriptBlock(parseScriptStatements(branchCode), scope);
        if (res.returned || res.thrownError) return res;
      }
      continue;
    }

    // Variable declaration: const / let / var x = expr
    const varMatch = stmt.match(/^(?:const|let|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*([\s\S]+)$/);
    if (varMatch) {
      scope.vars[varMatch[1]] = evalScriptExpr(varMatch[2], scope);
      continue;
    }

    // Assignment: msg.payload.foo = expr  or  localVar = expr
    const assignMatch = stmt.match(/^([a-zA-Z_$][a-zA-Z0-9_$.]*)\s*=\s*([\s\S]+)$/);
    if (assignMatch) {
      const lhs = assignMatch[1];
      const rhsVal = evalScriptExpr(assignMatch[2], scope);
      if (lhs === 'msg' && rhsVal && typeof rhsVal === 'object') {
        scope.msg = rhsVal as NodeRedMessage;
      } else if (lhs.startsWith('msg.')) {
        scope.msg = setMsgPathValue(scope.msg, lhs, rhsVal);
      } else {
        scope.vars[lhs] = rhsVal;
      }
      continue;
    }

    // Side-effect expression (e.g. node.warn(...), node.log(...))
    evalScriptExpr(stmt, scope);
  }

  return { returned: false, returnValue: scope.msg };
}

export function runNodeRedFunctionScript(
  script: string,
  inputMsg: NodeRedMessage,
  env: {
    collectionId: string;
    role: RoleId;
    flowId: string;
    flowName: string;
    flow_process_id?: string;
    flow_node_transaction_id?: string;
  }
): {
  halted: boolean;
  outputMsg: NodeRedMessage;
  logs: Array<{ level: 'info' | 'warn' | 'error'; data: unknown }>;
  flowControlCommands: FlowControlCommand[];
  error?: string;
} {
  const diags = lintNodeRedScript(script);
  const firstErr = diags.find((d) => d.severity === 'error');
  if (firstErr) {
    const errText = `Line ${firstErr.line}: ${firstErr.message}`;
    return {
      halted: true,
      outputMsg: inputMsg,
      logs: [{ level: 'error', data: errText }],
      flowControlCommands: [],
      error: errText,
    };
  }

  const scope: ScriptRuntimeScope = {
    msg: {
      ...inputMsg,
      payload:
        inputMsg.payload && typeof inputMsg.payload === 'object' && !Array.isArray(inputMsg.payload)
          ? { ...(inputMsg.payload as Record<string, unknown>) }
          : Array.isArray(inputMsg.payload)
          ? [...inputMsg.payload]
          : inputMsg.payload,
    },
    env,
    vars: {},
    logs: [],
    flowControlCommands: [],
  };

  const result = executeScriptBlock(parseScriptStatements(script), scope);
  if (result.thrownError) {
    return {
      halted: true,
      outputMsg: scope.msg,
      logs: [...scope.logs, { level: 'error', data: result.thrownError }],
      flowControlCommands: scope.flowControlCommands,
      error: result.thrownError,
    };
  }
  if (result.returned && result.returnValue === null) {
    return {
      halted: true,
      outputMsg: scope.msg,
      logs: scope.logs,
      flowControlCommands: scope.flowControlCommands,
    };
  }
  return {
    halted: false,
    outputMsg: result.returnValue ?? scope.msg,
    logs: scope.logs,
    flowControlCommands: scope.flowControlCommands,
  };
}

export function makeDebugEntry(
  flow: FlowSchema,
  node: FlowNode,
  msg: NodeRedMessage,
  level: DebugMessageEntry['level'] = 'info',
  propertyPath = 'msg.payload',
  overrideData?: unknown
): DebugMessageEntry {
  const data =
    overrideData !== undefined
      ? overrideData
      : propertyPath === 'msg'
      ? msg
      : getMsgPathValue(msg, propertyPath);

  return {
    id: `dbg_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    timestamp: new Date().toISOString(),
    flowId: flow.id,
    flowName: flow.name,
    nodeId: node.id,
    nodeLabel: node.label,
    level,
    topic: msg.topic,
    propertyPath,
    data,
  };
}

// ============================================================================
// Condition Boolean Expression Validation & Switch Case Helpers
// ============================================================================

export function deriveConditionExpression(config: Record<string, unknown>): string {
  if (typeof config.expression === 'string' && config.expression.trim().length > 0) {
    return config.expression;
  }
  const field = String(config.field ?? '').trim();
  const operator = String(config.operator ?? '').trim();
  const rawValue = config.value;
  if (!field) return '';

  const lhs =
    field.startsWith('msg.') || field === 'msg'
      ? field
      : field === 'topic'
      ? 'msg.topic'
      : `msg.payload.${field}`;

  const valStr = String(rawValue ?? '').trim();
  const isNumeric = valStr !== '' && !Number.isNaN(Number(valStr));
  const isBoolLit = valStr === 'true' || valStr === 'false';
  const rhs = valStr.startsWith('msg.')
    ? valStr
    : isNumeric || isBoolLit
    ? valStr
    : `'${valStr.replace(/'/g, "\\'")}'`;

  switch (operator) {
    case 'contains':
      return `String(${lhs} ?? '').toLowerCase().includes(${rhs.toLowerCase()})`;
    case 'is_empty':
      return `!${lhs} || String(${lhs}).trim() === ''`;
    case 'is_not_empty':
      return `Boolean(${lhs}) && String(${lhs}).trim() !== ''`;
    case 'in': {
      const items = valStr
        .split(',')
        .map((s) => `'${s.trim().replace(/'/g, "\\'")}'`)
        .filter((s) => s !== "''");
      return `[${items.join(', ')}].includes(String(${lhs} ?? ''))`;
    }
    case 'not_in': {
      const items = valStr
        .split(',')
        .map((s) => `'${s.trim().replace(/'/g, "\\'")}'`)
        .filter((s) => s !== "''");
      return `![${items.join(', ')}].includes(String(${lhs} ?? ''))`;
    }
    case 'between': {
      const [lo, hi] = valStr.split(',').map((s) => s.trim());
      return `Number(${lhs}) >= ${Number(lo ?? 0)} && Number(${lhs}) <= ${Number(hi ?? 0)}`;
    }
    case '==':
    case '!=':
    case '>':
    case '>=':
    case '<':
    case '<=':
    case '===':
    case '!==':
      return `${lhs} ${operator} ${rhs}`;
    default:
      return `${lhs} > 0`;
  }
}

export function getConditionNodeBranches(node: FlowNode): FlowBranchLabel[] {
  if (node.config.mode === 'switch') {
    const cases = Array.isArray(node.config.switchCases)
      ? (node.config.switchCases as SwitchCaseRule[])
      : [];
    const labels: FlowBranchLabel[] = cases
      .map((c) => String(c.label ?? '').trim())
      .filter(Boolean);
    if (node.config.includeDefaultBranch !== false) {
      labels.push('Default');
    }
    return labels;
  }
  return ['True', 'False'];
}

function unwrapOuterParens(raw: string): string {
  let expr = raw.trim();
  while (expr.startsWith('(') && expr.endsWith(')')) {
    let depth = 0;
    let wrapped = true;
    let q: string | null = null;
    for (let i = 0; i < expr.length - 1; i++) {
      const ch = expr[i];
      if (q) {
        if (ch === '\\') i++;
        else if (ch === q) q = null;
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') q = ch;
      else if (ch === '(') depth++;
      else if (ch === ')') {
        depth--;
        if (depth === 0) {
          wrapped = false;
          break;
        }
      }
    }
    if (!wrapped) break;
    expr = expr.slice(1, -1).trim();
  }
  return expr;
}

function findTopLevelMatch(
  expr: string,
  ops: string[]
): { idx: number; op: string } | null {
  const ALL_OPS = ['===', '!==', '==', '!=', '>=', '<=', '&&', '||', '??', '>', '<', '+', '-', '*', '/', '%', '=', ';'];
  let parens = 0;
  let braces = 0;
  let brackets = 0;
  let q: string | null = null;
  const opSet = new Set(ops);

  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (q) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === q) q = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      q = ch;
      continue;
    }
    if (ch === '(') parens++;
    else if (ch === ')') parens--;
    else if (ch === '{') braces++;
    else if (ch === '}') braces--;
    else if (ch === '[') brackets++;
    else if (ch === ']') brackets--;

    const matched = ALL_OPS.find((k) => expr.slice(i, i + k.length) === k);
    if (matched) {
      if (parens === 0 && braces === 0 && brackets === 0 && opSet.has(matched)) {
        if (!((matched === '+' || matched === '-') && i === 0)) {
          return { idx: i, op: matched };
        }
      }
      i += matched.length - 1;
    }
  }
  return null;
}

export interface ConditionValidationResult {
  valid: boolean;
  severity: 'ok' | 'warning' | 'error';
  code?: FlowValidationIssue['code'];
  error?: string;
}

function checkBooleanShape(
  rawExpr: string,
  boundCollection?: CollectionSchema
): ConditionValidationResult {
  const expr = unwrapOuterParens(rawExpr);
  if (!expr) {
    return {
      valid: false,
      severity: 'error',
      code: 'INVALID_CONFIG',
      error: 'Boolean expression cannot be empty.',
    };
  }

  // Disallow statements / assignments
  if (findTopLevelMatch(expr, ['=', ';'])) {
    return {
      valid: false,
      severity: 'error',
      code: 'SCRIPT_SYNTAX',
      error: 'Condition expression must be pure (assignments "=" and ";" are not allowed; use "==" or "===").',
    };
  }
  if (/^(?:const|let|var|return|if)\b/.test(expr)) {
    return {
      valid: false,
      severity: 'error',
      code: 'SCRIPT_SYNTAX',
      error: 'Condition expects a boolean expression, not statements (remove var/const/let/return).',
    };
  }

  // Logical && / ||: validate left and right recursively
  const logicalHit = findTopLevelMatch(expr, ['&&', '||']);
  if (logicalHit) {
    const leftRes = checkBooleanShape(expr.slice(0, logicalHit.idx), boundCollection);
    if (!leftRes.valid) return leftRes;
    const rightRes = checkBooleanShape(expr.slice(logicalHit.idx + 2), boundCollection);
    if (!rightRes.valid) return rightRes;
    return { valid: true, severity: 'ok' };
  }

  // Nullish coalescing usually produces non-boolean values
  if (findTopLevelMatch(expr, ['??'])) {
    return {
      valid: false,
      severity: 'error',
      code: 'INVALID_CONFIG',
      error: 'Nullish coalescing "??" does not guarantee a boolean true/false result.',
    };
  }

  // Top-level comparison guarantees boolean
  if (findTopLevelMatch(expr, ['===', '!==', '==', '!=', '>=', '<=', '>', '<'])) {
    return { valid: true, severity: 'ok' };
  }

  // Unary negation returns boolean
  if (expr.startsWith('!')) {
    return { valid: true, severity: 'ok' };
  }

  // Arithmetic at top level returns number/string, NOT boolean
  if (findTopLevelMatch(expr, ['+', '-', '*', '/', '%'])) {
    return {
      valid: false,
      severity: 'error',
      code: 'INVALID_CONFIG',
      error: 'Arithmetic/concatenation expression does not return true or false. Add a comparison (e.g. > 0 or == ...).',
    };
  }

  // Explicit boolean literals
  if (expr === 'true' || expr === 'false') {
    return { valid: true, severity: 'ok' };
  }

  // Explicit non-boolean literals
  if (
    /^-?\d+(\.\d+)?$/.test(expr) ||
    expr === 'null' ||
    expr === 'undefined' ||
    (expr.startsWith("'") && expr.endsWith("'")) ||
    (expr.startsWith('"') && expr.endsWith('"')) ||
    (expr.startsWith('`') && expr.endsWith('`')) ||
    (expr.startsWith('[') && expr.endsWith(']')) ||
    (expr.startsWith('{') && expr.endsWith('}'))
  ) {
    return {
      valid: false,
      severity: 'error',
      code: 'INVALID_CONFIG',
      error: `Literal "${expr}" evaluates to a non-boolean value. Condition result must be strictly true or false.`,
    };
  }

  // Boolean-returning function / method calls
  if (
    /^(?:Boolean|Array\.isArray)\s*\(/.test(expr) ||
    /\.(?:includes|startsWith|endsWith)\s*\([^)]*\)$/.test(expr)
  ) {
    return { valid: true, severity: 'ok' };
  }

  // Non-boolean cast/math functions
  if (/^(?:Number|String|Math\.|JSON\.stringify|JSON\.parse|Date\.now)/.test(expr)) {
    return {
      valid: false,
      severity: 'error',
      code: 'INVALID_CONFIG',
      error: `Expression "${expr}" does not return a boolean (true or false). Add a comparison operator.`,
    };
  }

  // Bare msg.payload.<field> path check against collection schema if available
  if (expr.startsWith('msg.payload.') && boundCollection) {
    const fieldName = expr.slice('msg.payload.'.length).split('.')[0];
    const schemaField = boundCollection.fields.find((f) => f.name === fieldName);
    if (schemaField && schemaField.type !== 'boolean') {
      return {
        valid: false,
        severity: 'error',
        code: 'INVALID_CONFIG',
        error: `Field "${fieldName}" has type "${schemaField.type}" (not boolean). Compare it (e.g. ${expr} == '...' or > 0) so it evaluates to true or false.`,
      };
    }
  }

  if (expr === 'msg.topic') {
    return {
      valid: false,
      severity: 'error',
      code: 'INVALID_CONFIG',
      error: '"msg.topic" is a string, not boolean. Compare it (e.g. msg.topic.includes(\'...\') or msg.topic == \'...\').',
    };
  }

  return { valid: true, severity: 'ok' };
}

export function validateConditionExpression(
  rawExpr: string,
  boundCollection?: CollectionSchema
): ConditionValidationResult {
  const expr = String(rawExpr ?? '').trim();
  if (!expr) {
    return {
      valid: false,
      severity: 'error',
      code: 'INVALID_CONFIG',
      error: 'Condition expression cannot be empty.',
    };
  }
  const syntaxErr = validateScriptSyntax(expr);
  if (syntaxErr) {
    return {
      valid: false,
      severity: 'error',
      code: 'SCRIPT_SYNTAX',
      error: syntaxErr,
    };
  }
  return checkBooleanShape(expr, boundCollection);
}

export function evalConditionExpression(
  rawExpr: string,
  msg: NodeRedMessage,
  boundCollection?: CollectionSchema
): { ok: boolean; value?: boolean; actualValue?: unknown; error?: string } {
  const staticCheck = validateConditionExpression(rawExpr, boundCollection);
  if (!staticCheck.valid && staticCheck.severity === 'error') {
    return { ok: false, error: staticCheck.error };
  }

  const scope: ScriptRuntimeScope = {
    msg,
    env: {
      collectionId: msg.meta?.collectionId ?? '',
      role: msg.meta?.actorRole ?? 'Admin',
      flowId: msg.meta?.flowId ?? '',
    },
    vars: {},
    logs: [],
    flowControlCommands: [],
  };

  const result = evalScriptExpr(rawExpr, scope);
  if (typeof result !== 'boolean') {
    const typeLabel = result === null ? 'null' : Array.isArray(result) ? 'array' : typeof result;
    const preview =
      result === undefined ? 'undefined' : typeof result === 'object' ? JSON.stringify(result) : String(result);
    return {
      ok: false,
      actualValue: result,
      error: `Boolean validation failed: expression must evaluate strictly to true or false, got ${typeLabel} (${preview}).`,
    };
  }

  return { ok: true, value: result, actualValue: result };
}

export function evaluateSwitchCases(
  config: Record<string, unknown>,
  msg: NodeRedMessage
): {
  ok: boolean;
  targetProperty: string;
  targetValue: unknown;
  matchedBranches: FlowBranchLabel[];
  error?: string;
} {
  const targetProperty = String(config.switchProperty ?? 'msg.payload.status').trim() || 'msg.payload.status';
  const scope: ScriptRuntimeScope = {
    msg,
    env: {
      collectionId: msg.meta?.collectionId ?? '',
      role: msg.meta?.actorRole ?? 'Admin',
      flowId: msg.meta?.flowId ?? '',
    },
    vars: {},
    logs: [],
    flowControlCommands: [],
  };

  const syntaxErr = validateScriptSyntax(targetProperty);
  if (syntaxErr) {
    return {
      ok: false,
      targetProperty,
      targetValue: undefined,
      matchedBranches: [],
      error: `Switch target expression syntax error: ${syntaxErr}`,
    };
  }

  const targetValue = targetProperty.startsWith('msg.')
    ? getMsgPathValue(msg, targetProperty)
    : evalScriptExpr(targetProperty, scope) ??
      (msg.payload && typeof msg.payload === 'object' && !Array.isArray(msg.payload)
        ? (msg.payload as Record<string, unknown>)[targetProperty]
        : undefined);

  const cases = Array.isArray(config.switchCases)
    ? (config.switchCases as SwitchCaseRule[])
    : [];
  const stopOnFirstMatch = config.switchStopOnFirstMatch !== false;
  const includeDefault = config.includeDefaultBranch !== false;
  const matchedBranches: FlowBranchLabel[] = [];

  for (const c of cases) {
    const label = String(c.label ?? '').trim();
    if (!label) continue;

    let hit = false;
    if (c.operator === 'expr') {
      const exprRes = evalConditionExpression(String(c.value ?? ''), msg);
      if (!exprRes.ok) {
        return {
          ok: false,
          targetProperty,
          targetValue,
          matchedBranches: [],
          error: `Switch Case "${label}": ${exprRes.error}`,
        };
      }
      hit = Boolean(exprRes.value);
    } else {
      const expectedStr = String(c.value ?? '').trim();
      const expectedVal = expectedStr.startsWith('msg.')
        ? getMsgPathValue(msg, expectedStr)
        : expectedStr;
      switch (c.operator) {
        case '==':
          hit = String(targetValue ?? '').toLowerCase() === String(expectedVal ?? '').toLowerCase();
          break;
        case '!=':
          hit = String(targetValue ?? '').toLowerCase() !== String(expectedVal ?? '').toLowerCase();
          break;
        case '>':
          hit = Number(targetValue) > Number(expectedVal);
          break;
        case '>=':
          hit = Number(targetValue) >= Number(expectedVal);
          break;
        case '<':
          hit = Number(targetValue) < Number(expectedVal);
          break;
        case '<=':
          hit = Number(targetValue) <= Number(expectedVal);
          break;
        case 'contains':
          hit = String(targetValue ?? '')
            .toLowerCase()
            .includes(String(expectedVal ?? '').toLowerCase());
          break;
        case 'in': {
          const list = String(expectedVal ?? '')
            .split(',')
            .map((v) => v.trim().toLowerCase())
            .filter(Boolean);
          hit = list.includes(String(targetValue ?? '').toLowerCase());
          break;
        }
      }
    }

    if (hit) {
      matchedBranches.push(label);
      if (stopOnFirstMatch) break;
    }
  }

  if (matchedBranches.length === 0 && includeDefault) {
    matchedBranches.push('Default');
  }

  return {
    ok: true,
    targetProperty,
    targetValue,
    matchedBranches,
  };
}

// ============================================================================
// DateTime Expression Parser & Validator (Wait Node)
// ============================================================================

function parseDateLike(val: unknown): Date | null {
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? null : val;
  }
  if (typeof val === 'number' && Number.isFinite(val)) {
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const [y, m, day] = trimmed.split('-').map((n) => parseInt(n, 10));
      const d = new Date(y, m - 1, day, 0, 0, 0, 0);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    const normalized = trimmed.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})/, '$1T$2');
    const ms = Date.parse(normalized);
    if (!Number.isNaN(ms)) {
      return new Date(ms);
    }
  }
  return null;
}

function parseDurationToMs(rawTerm: string): number | null {
  const clean = rawTerm.trim().replace(/^['"]|['"]$/g, '');
  const m = clean.match(
    /^([+-]?\d+(?:\.\d+)?)\s*(ms|s|sec|secs|second|seconds|detik|m|min|mins|minute|minutes|menit|h|hr|hrs|hour|hours|jam|d|day|days|hari|w|wk|wks|week|weeks|minggu)?$/i
  );
  if (!m) return null;
  const num = Number(m[1]);
  if (Number.isNaN(num)) return null;
  const unit = (m[2] ?? 'd').toLowerCase(); // Bare integer defaults to days (e.g. due_date - 7)
  if (unit === 'ms') return num;
  if (['s', 'sec', 'secs', 'second', 'seconds', 'detik'].includes(unit)) return num * 1000;
  if (['m', 'min', 'mins', 'minute', 'minutes', 'menit'].includes(unit)) return num * 60000;
  if (['h', 'hr', 'hrs', 'hour', 'hours', 'jam'].includes(unit)) return num * 3600000;
  if (['w', 'wk', 'wks', 'week', 'weeks', 'minggu'].includes(unit)) return num * 7 * 86400000;
  return num * 86400000;
}

function splitDateTimeArithmetic(expr: string): Array<{ op: '+' | '-'; term: string }> {
  const terms: Array<{ op: '+' | '-'; term: string }> = [];
  let parens = 0;
  let brackets = 0;
  let q: string | null = null;
  let buf = '';
  let currentOp: '+' | '-' = '+';

  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (q) {
      buf += ch;
      if (ch === '\\') {
        i++;
        if (i < expr.length) buf += expr[i];
        continue;
      }
      if (ch === q) q = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      q = ch;
      buf += ch;
      continue;
    }
    if (ch === '(') parens++;
    else if (ch === ')') parens--;
    else if (ch === '[') brackets++;
    else if (ch === ']') brackets--;

    if (parens === 0 && brackets === 0 && (ch === '+' || ch === '-') && buf.trim().length > 0) {
      // Avoid splitting ISO timezone like 2026-12-04T10:00:00+07:00 inside quotes (already guarded by q) or bare YYYY-MM-DD
      const trimmedBuf = buf.trim();
      if (/^\d{4}(?:-\d{2})?$/.test(trimmedBuf)) {
        buf += ch;
        continue;
      }
      terms.push({ op: currentOp, term: trimmedBuf });
      currentOp = ch;
      buf = '';
      continue;
    }
    buf += ch;
  }
  if (buf.trim()) {
    terms.push({ op: currentOp, term: buf.trim() });
  }
  return terms;
}

export function validateDateTimeExpression(rawExpr: string): {
  valid: boolean;
  code?: FlowValidationIssue['code'];
  error?: string;
} {
  const expr = String(rawExpr ?? '').trim();
  if (!expr) {
    return {
      valid: false,
      code: 'INVALID_CONFIG',
      error: 'Wait Until expression cannot be empty.',
    };
  }
  const syntaxErr = validateScriptSyntax(expr);
  if (syntaxErr) {
    return {
      valid: false,
      code: 'SCRIPT_SYNTAX',
      error: syntaxErr,
    };
  }
  const terms = splitDateTimeArithmetic(expr);
  if (terms.length === 0) {
    return {
      valid: false,
      code: 'INVALID_CONFIG',
      error: 'Invalid DateTime expression.',
    };
  }
  for (let i = 1; i < terms.length; i++) {
    if (parseDurationToMs(terms[i].term) === null) {
      return {
        valid: false,
        code: 'INVALID_CONFIG',
        error: `Invalid duration offset "${terms[i].term}". Use e.g. 5m, 2h, 3d, 3 hari, or 7.`,
      };
    }
  }
  return { valid: true };
}

export function evalDateTimeExpression(
  rawExpr: string,
  msg: NodeRedMessage
): {
  ok: boolean;
  date?: Date;
  iso?: string;
  formatted?: string;
  deltaMs?: number;
  error?: string;
} {
  const expr = String(rawExpr ?? '').trim();
  const staticCheck = validateDateTimeExpression(expr);
  if (!staticCheck.valid) {
    return { ok: false, error: staticCheck.error };
  }

  const scope: ScriptRuntimeScope = {
    msg,
    env: {
      collectionId: msg.meta?.collectionId ?? '',
      role: msg.meta?.actorRole ?? 'Admin',
      flowId: msg.meta?.flowId ?? '',
    },
    vars: {},
    logs: [],
    flowControlCommands: [],
  };

  const terms = splitDateTimeArithmetic(expr);
  const baseTerm = terms[0].term;

  let baseDate: Date | null = null;
  // Support shorthand base keywords: now, today, getDate(), getDateTime()
  if (/^(?:now|getDateTime)\s*(?:\(\s*\))?$/i.test(baseTerm)) {
    baseDate = new Date();
  } else if (/^(?:today|getDate)\s*(?:\(\s*\))?$/i.test(baseTerm)) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    baseDate = d;
  } else {
    const evaluated = evalScriptExpr(baseTerm, scope);
    baseDate = parseDateLike(evaluated ?? baseTerm);
  }

  if (!baseDate) {
    return {
      ok: false,
      error: `Base expression "${baseTerm}" did not resolve to a valid DateTime value.`,
    };
  }

  let targetMs = baseDate.getTime();
  for (let i = 1; i < terms.length; i++) {
    const offsetMs = parseDurationToMs(terms[i].term);
    if (offsetMs === null) {
      return {
        ok: false,
        error: `Invalid duration term "${terms[i].term}".`,
      };
    }
    targetMs = terms[i].op === '+' ? targetMs + offsetMs : targetMs - offsetMs;
  }

  const finalDate = new Date(targetMs);
  if (Number.isNaN(finalDate.getTime())) {
    return { ok: false, error: 'Computed DateTime is out of range.' };
  }

  const deltaMs = targetMs - Date.now();
  return {
    ok: true,
    date: finalDate,
    iso: finalDate.toISOString(),
    formatted: finalDate.toLocaleString(),
    deltaMs,
  };
}

// ============================================================================
// MQTT Topic Wildcard Matching (+ and #)
// ============================================================================

export function matchMqttTopic(pattern: string, topic: string): boolean {
  const p = pattern.trim();
  const t = topic.trim();
  if (!p) return true;
  if (p === '#' || p === t) return true;

  const pSegs = p.split('/');
  const tSegs = t.split('/');

  for (let i = 0; i < pSegs.length; i++) {
    const seg = pSegs[i];
    if (seg === '#') return true;
    if (i >= tSegs.length) return false;
    if (seg === '+') continue;
    if (seg !== tSegs[i]) return false;
  }
  return pSegs.length === tSegs.length;
}

// ============================================================================
// Inbound HTTP Request Auth & Validation Helpers
// ============================================================================

export function normalizeAuthScheme(raw: string): 'none' | 'bearer' | 'basic' | 'api_key' {
  const s = raw.trim().toLowerCase();
  if (!s || s === 'none' || s === 'public') return 'none';
  if (s.includes('bearer')) return 'bearer';
  if (s.includes('basic')) return 'basic';
  if (s.includes('api')) return 'api_key';
  return 'none';
}

function getHeaderCaseInsensitive(
  headers: Record<string, string> | undefined,
  headerName: string
): string | undefined {
  if (!headers) return undefined;
  const target = headerName.trim().toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.trim().toLowerCase() === target) return String(v);
  }
  return undefined;
}

function constantTimeStringMatch(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function verifyHttpRequestAuth(
  node: FlowNode,
  msg: NodeRedMessage,
  workspace: CoreGridWorkspace
): {
  ok: boolean;
  statusCode: number;
  scheme: string;
  identity?: string;
  vaultProfileName?: string;
  error?: string;
} {
  const cfgId = String(node.config.integrationConfigId ?? '').trim();
  const boundCfg: IntegrationConfig | undefined = cfgId
    ? (workspace.integrationConfigs ?? []).find((c) => c.id === cfgId && c.kind === 'webhook')
    : undefined;

  if (cfgId && !boundCfg) {
    return {
      ok: false,
      statusCode: 500,
      scheme: 'vault_error',
      error: `Linked HTTP Integration profile "${cfgId}" not found in Configuration Vault.`,
    };
  }
  if (boundCfg && !boundCfg.enabled) {
    return {
      ok: false,
      statusCode: 503,
      scheme: 'vault_disabled',
      vaultProfileName: boundCfg.name,
      error: `Linked HTTP Integration profile "${boundCfg.name}" is disabled.`,
    };
  }

  const useVaultAuth = Boolean(boundCfg) && (node.config.authType === 'inherit' || !node.config.authType);
  const rawScheme = useVaultAuth
    ? String(boundCfg?.settings?.authType ?? 'none')
    : String(node.config.authType ?? 'none');
  const scheme = normalizeAuthScheme(rawScheme);

  if (scheme === 'none') {
    return { ok: true, statusCode: 200, scheme: 'none', vaultProfileName: boundCfg?.name };
  }

  const headerName =
    String(
      (useVaultAuth ? boundCfg?.settings?.authHeaderName : node.config.authHeaderName) ||
        (scheme === 'api_key' ? 'X-API-Key' : 'Authorization')
    ).trim();

  const secretEnv =
    (node.config.authSecretEnv as EncryptedSecretEnvelope | undefined) ??
    boundCfg?.encryptedSecrets?.authSecret;

  if (!secretEnv) {
    return {
      ok: false,
      statusCode: 401,
      scheme,
      vaultProfileName: boundCfg?.name,
      error: `Authentication (${scheme}) is enabled but no encrypted secret has been saved in Configuration Vault or node settings.`,
    };
  }

  const expectedSecret = getCachedDecryptedSecret(secretEnv);
  if (!expectedSecret) {
    return {
      ok: false,
      statusCode: 401,
      scheme,
      vaultProfileName: boundCfg?.name,
      error:
        secretEnv.keyFingerprint === 'SEALED-DEMO'
          ? 'Profile holds a demo placeholder envelope. Rotate/save a secret in Configuration Vault or node Auth Settings first.'
          : 'Encrypted auth secret is not unlocked in current browser vault session.',
    };
  }

  const headerVal = getHeaderCaseInsensitive(msg.headers, headerName);
  if (!headerVal || !headerVal.trim()) {
    return {
      ok: false,
      statusCode: 401,
      scheme,
      vaultProfileName: boundCfg?.name,
      error: `Missing required authentication header "${headerName}".`,
    };
  }

  if (scheme === 'bearer') {
    const match = headerVal.trim().match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return {
        ok: false,
        statusCode: 401,
        scheme,
        vaultProfileName: boundCfg?.name,
        error: `Invalid Authorization scheme; expected "Bearer <token>".`,
      };
    }
    if (!constantTimeStringMatch(match[1].trim(), expectedSecret)) {
      return {
        ok: false,
        statusCode: 401,
        scheme,
        vaultProfileName: boundCfg?.name,
        error: 'Invalid Bearer token.',
      };
    }
    return { ok: true, statusCode: 200, scheme: 'bearer', identity: 'bearer_client', vaultProfileName: boundCfg?.name };
  }

  if (scheme === 'basic') {
    const match = headerVal.trim().match(/^Basic\s+(.+)$/i);
    if (!match) {
      return {
        ok: false,
        statusCode: 401,
        scheme,
        vaultProfileName: boundCfg?.name,
        error: `Invalid Authorization scheme; expected "Basic <base64(user:pass)>".`,
      };
    }
    let decoded = '';
    try {
      decoded = atob(match[1].trim());
    } catch {
      return {
        ok: false,
        statusCode: 401,
        scheme,
        vaultProfileName: boundCfg?.name,
        error: 'Malformed Base64 credentials in Basic Auth header.',
      };
    }
    const colonIdx = decoded.indexOf(':');
    if (colonIdx === -1) {
      return {
        ok: false,
        statusCode: 401,
        scheme,
        vaultProfileName: boundCfg?.name,
        error: 'Invalid Basic Auth credential format (expected username:password).',
      };
    }
    const incomingUser = decoded.slice(0, colonIdx);
    const incomingPass = decoded.slice(colonIdx + 1);
    const expectedUser = String(
      (useVaultAuth ? boundCfg?.settings?.authUsername : node.config.authUsername) ?? ''
    ).trim();
    if (
      (expectedUser && !constantTimeStringMatch(incomingUser, expectedUser)) ||
      !constantTimeStringMatch(incomingPass, expectedSecret)
    ) {
      return {
        ok: false,
        statusCode: 401,
        scheme,
        vaultProfileName: boundCfg?.name,
        error: 'Invalid Basic Auth username or password.',
      };
    }
    return {
      ok: true,
      statusCode: 200,
      scheme: 'basic',
      identity: incomingUser,
      vaultProfileName: boundCfg?.name,
    };
  }

  // api_key
  if (!constantTimeStringMatch(headerVal.trim(), expectedSecret)) {
    return {
      ok: false,
      statusCode: 401,
      scheme,
      vaultProfileName: boundCfg?.name,
      error: `Invalid API Key in header "${headerName}".`,
    };
  }
  return { ok: true, statusCode: 200, scheme: 'api_key', identity: headerName, vaultProfileName: boundCfg?.name };
}

export function validateHttpRequestInput(
  node: FlowNode,
  msg: NodeRedMessage,
  boundCollection?: CollectionSchema
): { ok: boolean; statusCode: number; errors: string[]; checksApplied: string[] } {
  const errors: string[] = [];
  const checksApplied: string[] = [];
  const payloadObj =
    msg.payload && typeof msg.payload === 'object' && !Array.isArray(msg.payload)
      ? (msg.payload as Record<string, unknown>)
      : {};

  // 0. Method check if caller supplied msg.httpMeta.method
  const expectedMethod = String(node.config.method ?? 'POST').toUpperCase();
  const actualMethod = String(msg.httpMeta?.method ?? expectedMethod).toUpperCase();
  if (actualMethod !== expectedMethod) {
    errors.push(`Method ${actualMethod} not allowed on endpoint expecting ${expectedMethod}.`);
    return { ok: false, statusCode: 405, errors, checksApplied: ['method'] };
  }

  // 1. Required fields completeness check
  const reqRaw = node.config.requiredFields;
  const requiredList = Array.isArray(reqRaw)
    ? reqRaw.map((x) => String(x).trim()).filter(Boolean)
    : typeof reqRaw === 'string'
    ? reqRaw
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
    : [];
  if (requiredList.length > 0) {
    checksApplied.push('requiredFields');
    for (const reqField of requiredList) {
      const val = reqField.includes('.')
        ? getMsgPathValue(msg, reqField.startsWith('msg.') ? reqField : `payload.${reqField}`)
        : payloadObj[reqField];
      const empty =
        val === undefined ||
        val === null ||
        (typeof val === 'string' && val.trim() === '');
      if (empty) {
        errors.push(`Missing required field "${reqField}".`);
      }
    }
  }

  // 2. Bound Collection Schema validation
  if (node.config.validateCollectionSchema && boundCollection) {
    checksApplied.push('collectionSchema');
    for (const field of boundCollection.fields) {
      const val = payloadObj[field.name];
      const isEmpty =
        val === undefined ||
        val === null ||
        (typeof val === 'string' && val.trim() === '');
      if (field.required && field.type !== 'boolean' && isEmpty && expectedMethod !== 'GET') {
        errors.push(`Schema field "${field.name}" is required.`);
        continue;
      }
      if (isEmpty) continue;
      if (field.type === 'number' || field.type === 'currency') {
        const n = Number(val);
        if (Number.isNaN(n)) errors.push(`Field "${field.name}" must be numeric.`);
        else {
          if (field.min !== undefined && n < field.min) errors.push(`Field "${field.name}" must be >= ${field.min}.`);
          if (field.max !== undefined && n > field.max) errors.push(`Field "${field.name}" must be <= ${field.max}.`);
        }
      } else if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val).trim())) {
        errors.push(`Field "${field.name}" must be a valid email.`);
      } else if (field.type === 'enum' && field.options?.length && !field.options.includes(String(val))) {
        errors.push(`Field "${field.name}" must be one of: ${field.options.join(', ')}.`);
      }
    }
  }

  // 3. Request JSON Schema check
  const schemaText = String(node.config.requestSchemaJson ?? '').trim();
  if (schemaText) {
    checksApplied.push('jsonSchema');
    try {
      const schema = JSON.parse(schemaText) as {
        required?: unknown;
        properties?: Record<
          string,
          {
            type?: string;
            minLength?: number;
            maxLength?: number;
            minimum?: number;
            maximum?: number;
            enum?: unknown[];
          }
        >;
      };
      if (Array.isArray(schema.required)) {
        for (const reqKey of schema.required) {
          const k = String(reqKey);
          const val = payloadObj[k];
          if (val === undefined || val === null || (typeof val === 'string' && val.trim() === '')) {
            errors.push(`Schema required property "${k}" is missing.`);
          }
        }
      }
      if (schema.properties && typeof schema.properties === 'object') {
        for (const [propKey, rules] of Object.entries(schema.properties)) {
          const val = payloadObj[propKey];
          if (val === undefined || val === null) continue;
          if (rules.type === 'number' || rules.type === 'integer') {
            const num = typeof val === 'number' ? val : Number(val);
            if (typeof val === 'boolean' || Number.isNaN(num)) {
              errors.push(`Property "${propKey}" must be a ${rules.type}.`);
            } else {
              if (rules.type === 'integer' && !Number.isInteger(num)) {
                errors.push(`Property "${propKey}" must be an integer.`);
              }
              if (rules.minimum !== undefined && num < rules.minimum) {
                errors.push(`Property "${propKey}" must be >= ${rules.minimum}.`);
              }
              if (rules.maximum !== undefined && num > rules.maximum) {
                errors.push(`Property "${propKey}" must be <= ${rules.maximum}.`);
              }
            }
          } else if (rules.type === 'string') {
            if (typeof val !== 'string') {
              errors.push(`Property "${propKey}" must be a string.`);
            } else {
              if (rules.minLength !== undefined && val.length < rules.minLength) {
                errors.push(`Property "${propKey}" length must be >= ${rules.minLength}.`);
              }
              if (rules.maxLength !== undefined && val.length > rules.maxLength) {
                errors.push(`Property "${propKey}" length must be <= ${rules.maxLength}.`);
              }
            }
          } else if (rules.type === 'boolean' && typeof val !== 'boolean') {
            errors.push(`Property "${propKey}" must be a boolean.`);
          } else if (rules.type === 'array' && !Array.isArray(val)) {
            errors.push(`Property "${propKey}" must be an array.`);
          }
          if (Array.isArray(rules.enum) && !rules.enum.includes(val)) {
            errors.push(`Property "${propKey}" must be one of [${rules.enum.join(', ')}].`);
          }
        }
      }
    } catch {
      errors.push('Invalid Request JSON Schema configured on HTTP Request node.');
    }
  }

  // 4. Expression-based validation
  const valExpr = String(node.config.validationExpression ?? '').trim();
  if (valExpr) {
    checksApplied.push('expression');
    const exprRes = evalConditionExpression(valExpr, msg, boundCollection);
    if (!exprRes.ok) {
      errors.push(`Validation expression error: ${exprRes.error}`);
    } else if (!exprRes.value) {
      errors.push(
        String(node.config.validationErrorMessage ?? '').trim() ||
          `Payload failed validation rule: ${valExpr}`
      );
    }
  }

  return {
    ok: errors.length === 0,
    statusCode: errors.length === 0 ? 200 : 422,
    errors,
    checksApplied,
  };
}

export function resolveHttpResponseOutput(
  node: FlowNode,
  msg: NodeRedMessage
): {
  ok: boolean;
  statusCode: number;
  headers: Record<string, string>;
  body: unknown;
  error?: string;
} {
  const rawStatus = String(node.config.statusCode ?? '').trim();
  const interpolatedStatus = rawStatus
    ? interpolateNodeRedTemplate(rawStatus, msg)
    : String(msg.statusCode ?? 200);
  const parsedStatus = Number(interpolatedStatus);
  const statusCode =
    Number.isInteger(parsedStatus) && parsedStatus >= 100 && parsedStatus <= 599
      ? parsedStatus
      : msg.error?.statusCode ?? 200;

  let headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const headersRaw = String(node.config.headersJson ?? '').trim();
  if (headersRaw) {
    try {
      const parsed = JSON.parse(headersRaw) as Record<string, unknown>;
      const resolvedHeaders: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        resolvedHeaders[k] = interpolateNodeRedTemplate(String(v ?? ''), msg);
      }
      headers = resolvedHeaders;
    } catch {
      return {
        ok: false,
        statusCode: 500,
        headers,
        body: { error: 'Invalid Headers JSON configured on HTTP Response node.' },
        error: 'Invalid Headers JSON configured on HTTP Response node.',
      };
    }
  }

  const bodyMode = String(node.config.bodyMode ?? 'msg_payload');
  if (bodyMode === 'msg_payload') {
    const body =
      msg.error && statusCode >= 400
        ? {
            ok: false,
            statusCode,
            error: msg.error.message,
            source: msg.error.source,
            payload: msg.payload,
          }
        : msg.payload;
    return { ok: true, statusCode, headers, body };
  }

  const template = String(node.config.bodyTemplate ?? '');
  const rendered = interpolateNodeRedTemplate(template, msg);
  if (bodyMode === 'json') {
    try {
      const parsedBody = rendered.trim() ? JSON.parse(rendered) : {};
      return { ok: true, statusCode, headers, body: parsedBody };
    } catch {
      // Fallback: return rendered text if an interpolated value wasn't valid JSON literal
      return { ok: true, statusCode, headers, body: rendered };
    }
  }
  return { ok: true, statusCode, headers, body: rendered };
}
