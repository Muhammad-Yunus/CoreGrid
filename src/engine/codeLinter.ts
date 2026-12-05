import { load as yamlLoad, YAMLException } from 'js-yaml';
import {
  lintNodeRedScript,
  ScriptLintDiagnostic,
  validateConditionExpression,
  validateDateTimeExpression,
  validateScriptSyntax,
} from './flowRuntime';

export type CodeEditorLanguage =
  | 'javascript'
  | 'expression'
  | 'datetime'
  | 'template'
  | 'predicate'
  | 'yaml'
  | 'json'
  | 'css';

export interface CodeLintContext {
  knownFields?: string[];
  requireBooleanResult?: boolean;
  validateWorkspaceFn?: (parsed: unknown) => { valid: boolean; error?: string };
}

export type HighlightTokenKind =
  | 'comment'
  | 'string'
  | 'number'
  | 'boolean'
  | 'keyword'
  | 'key'
  | 'variable'
  | 'operator'
  | 'plain';

export interface HighlightToken {
  text: string;
  kind: HighlightTokenKind;
}

const JS_KEYWORDS = new Set([
  'const',
  'let',
  'var',
  'if',
  'else',
  'for',
  'while',
  'return',
  'function',
  'true',
  'false',
  'null',
  'undefined',
  'typeof',
  'new',
  'AND',
  'OR',
]);

const DATETIME_FUNCS = new Set([
  'now',
  'today',
  'date',
  'dateTime',
  'addDays',
  'subDays',
  'addHours',
  'addMinutes',
  'setTime',
  'hari',
  'jam',
  'menit',
  'detik',
  'days',
  'hours',
  'minutes',
]);

const RUNTIME_VARS = new Set([
  'msg',
  'payload',
  'topic',
  'meta',
  'env',
  'flowControl',
  'record',
  'agg',
  'context',
  'actor',
  'Math',
  'JSON',
  'Date',
  'String',
  'Number',
  'Boolean',
  'Array',
  'Object',
]);

export function tokenizeCodeLine(line: string, language: CodeEditorLanguage): HighlightToken[] {
  if (!line) return [];

  if (language === 'yaml') {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('#')) {
      return [{ text: line, kind: 'comment' }];
    }
    const tokens: HighlightToken[] = [];
    // Match leading indent + optional list dash + key: value + optional trailing comment
    const kvMatch = line.match(/^(\s*(?:-\s+)?)([A-Za-z0-9_.-]+)(\s*:\s*)(.*)$/);
    if (kvMatch) {
      if (kvMatch[1]) tokens.push({ text: kvMatch[1], kind: 'operator' });
      tokens.push({ text: kvMatch[2], kind: 'key' });
      tokens.push({ text: kvMatch[3], kind: 'plain' });
      const rest = kvMatch[4];
      if (rest) {
        tokens.push(...tokenizeScalarValue(rest, true));
      }
      return tokens;
    }
    const listMatch = line.match(/^(\s*-\s+)(.*)$/);
    if (listMatch) {
      tokens.push({ text: listMatch[1], kind: 'operator' });
      tokens.push(...tokenizeScalarValue(listMatch[2], true));
      return tokens;
    }
    return tokenizeScalarValue(line, true);
  }

  if (language === 'json') {
    const tokens: HighlightToken[] = [];
    const regex =
      /("(?:\\.|[^"\\])*")(\s*:)|("(?:\\.|[^"\\])*")|\b(true|false|null)\b|\b(\d+(?:\.\d+)?)\b|([{}[\],:])/g;
    let lastIdx = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIdx) {
        tokens.push({ text: line.slice(lastIdx, match.index), kind: 'plain' });
      }
      if (match[1] !== undefined) {
        tokens.push({ text: match[1], kind: 'key' });
        tokens.push({ text: match[2], kind: 'operator' });
      } else if (match[3] !== undefined) {
        tokens.push({ text: match[3], kind: 'string' });
      } else if (match[4] !== undefined) {
        tokens.push({ text: match[4], kind: 'boolean' });
      } else if (match[5] !== undefined) {
        tokens.push({ text: match[5], kind: 'number' });
      } else if (match[6] !== undefined) {
        tokens.push({ text: match[6], kind: 'operator' });
      }
      lastIdx = match.index + match[0].length;
    }
    if (lastIdx < line.length) {
      tokens.push({ text: line.slice(lastIdx), kind: 'plain' });
    }
    return tokens;
  }

  if (language === 'css') {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('//')) {
      return [{ text: line, kind: 'comment' }];
    }
    const propMatch = line.match(/^(\s*)([a-zA-Z-]+)(\s*:\s*)(.*)$/);
    if (propMatch) {
      const tokens: HighlightToken[] = [];
      if (propMatch[1]) tokens.push({ text: propMatch[1], kind: 'plain' });
      tokens.push({ text: propMatch[2], kind: 'key' });
      tokens.push({ text: propMatch[3], kind: 'operator' });
      const valRest = propMatch[4];
      const valRegex = /(#[0-9a-fA-F]{3,8}\b)|(\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|s|ms)?\b)|('[^']*'|"[^"]*")|(--[A-Za-z0-9-_]+)|([;{}()])/g;
      let lastIdx = 0;
      let m: RegExpExecArray | null;
      while ((m = valRegex.exec(valRest)) !== null) {
        if (m.index > lastIdx) {
          tokens.push({ text: valRest.slice(lastIdx, m.index), kind: 'plain' });
        }
        if (m[1] || m[3]) tokens.push({ text: m[0], kind: 'string' });
        else if (m[2]) tokens.push({ text: m[0], kind: 'number' });
        else if (m[4]) tokens.push({ text: m[0], kind: 'variable' });
        else if (m[5]) tokens.push({ text: m[0], kind: 'operator' });
        lastIdx = m.index + m[0].length;
      }
      if (lastIdx < valRest.length) {
        tokens.push({ text: valRest.slice(lastIdx), kind: 'plain' });
      }
      return tokens;
    }
    if (trimmed.includes('{') || trimmed.includes('}')) {
      return [{ text: line, kind: 'keyword' }];
    }
    return [{ text: line, kind: 'plain' }];
  }

  if (language === 'template') {
    const tokens: HighlightToken[] = [];
    const regex = /(\{\{[^}]*\}\})/g;
    let lastIdx = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIdx) {
        tokens.push({ text: line.slice(lastIdx, match.index), kind: 'plain' });
      }
      tokens.push({ text: match[1], kind: 'variable' });
      lastIdx = match.index + match[0].length;
    }
    if (lastIdx < line.length) {
      tokens.push({ text: line.slice(lastIdx), kind: 'plain' });
    }
    return tokens;
  }

  // javascript | expression | datetime | predicate
  const tokens: HighlightToken[] = [];
  const tokenRegex =
    /(\/\/.*$|#.*$)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`)|(\{\{[^}]*\}\})|\b(\d+(?:\.\d+)?(?:ms|[mhd]|s)?)\b|\b([A-Za-z_$][A-Za-z0-9_$]*)\b|(===|!==|==|!=|>=|<=|&&|\|\||[=<>!+\-*/()])/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      tokens.push({ text: line.slice(lastIdx, match.index), kind: 'plain' });
    }
    const tok = match[0];
    let kind: HighlightTokenKind = 'plain';
    if (match[1]) kind = 'comment';
    else if (match[2]) kind = 'string';
    else if (match[3]) kind = 'variable';
    else if (match[4]) kind = 'number';
    else if (match[5]) {
      const word = match[5];
      if (word === 'true' || word === 'false' || word === 'null' || word === 'all') {
        kind = 'boolean';
      } else if (JS_KEYWORDS.has(word) || (language === 'datetime' && DATETIME_FUNCS.has(word))) {
        kind = 'keyword';
      } else if (RUNTIME_VARS.has(word)) {
        kind = 'variable';
      }
    } else if (match[6]) {
      kind = 'operator';
    }
    tokens.push({ text: tok, kind });
    lastIdx = match.index + tok.length;
  }
  if (lastIdx < line.length) {
    tokens.push({ text: line.slice(lastIdx), kind: 'plain' });
  }
  return tokens;
}

function tokenizeScalarValue(val: string, allowYamlComment: boolean): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  let main = val;
  let comment = '';
  if (allowYamlComment) {
    const hashIdx = val.indexOf(' #');
    if (hashIdx >= 0) {
      main = val.slice(0, hashIdx);
      comment = val.slice(hashIdx);
    }
  }
  const trimmed = main.trim();
  if (!trimmed) {
    if (main) tokens.push({ text: main, kind: 'plain' });
  } else if (/^(true|false|null|~)$/i.test(trimmed)) {
    tokens.push({ text: main, kind: 'boolean' });
  } else if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
    tokens.push({ text: main, kind: 'number' });
  } else if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    tokens.push({ text: main, kind: 'string' });
  } else if (/\{\{[^}]*\}\}/.test(main)) {
    tokens.push({ text: main, kind: 'variable' });
  } else if (trimmed === '[]' || trimmed === '{}' || trimmed === '|' || trimmed === '>') {
    tokens.push({ text: main, kind: 'operator' });
  } else {
    tokens.push({ text: main, kind: 'string' });
  }
  if (comment) {
    tokens.push({ text: comment, kind: 'comment' });
  }
  return tokens;
}

function positionToLine(text: string, pos: number): number {
  if (pos <= 0) return 1;
  return text.slice(0, pos).split('\n').length;
}

export function lintCodeByLanguage(
  value: string,
  language: CodeEditorLanguage,
  ctx?: CodeLintContext
): ScriptLintDiagnostic[] {
  if (language === 'javascript') {
    return lintNodeRedScript(value);
  }

  if (language === 'datetime') {
    const res = validateDateTimeExpression(value);
    if (!res.valid) {
      return [
        {
          line: 1,
          severity: 'error',
          rule: 'datetime-expr',
          message: res.error ?? 'Invalid DateTime expression.',
        },
      ];
    }
    return [];
  }

  if (language === 'json') {
    const trimmed = value.trim();
    if (!trimmed) {
      return [
        {
          line: 1,
          severity: 'error',
          rule: 'json-empty',
          message: 'JSON payload cannot be empty.',
        },
      ];
    }
    try {
      const parsed = JSON.parse(trimmed);
      if (ctx?.validateWorkspaceFn) {
        const check = ctx.validateWorkspaceFn(parsed);
        if (!check.valid) {
          return [
            {
              line: 1,
              severity: 'error',
              rule: 'schema-validation',
              message: check.error ?? 'Workspace schema validation failed.',
            },
          ];
        }
      }
      return [];
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid JSON syntax';
      let line = 1;
      const lineMatch = msg.match(/line\s+(\d+)/i);
      const posMatch = msg.match(/position\s+(\d+)/i);
      if (lineMatch) {
        line = Math.max(1, parseInt(lineMatch[1], 10));
      } else if (posMatch) {
        line = positionToLine(value, parseInt(posMatch[1], 10));
      }
      return [
        {
          line,
          severity: 'error',
          rule: 'json-syntax',
          message: msg,
        },
      ];
    }
  }

  if (language === 'yaml') {
    const trimmed = value.trim();
    if (!trimmed) {
      return [
        {
          line: 1,
          severity: 'error',
          rule: 'yaml-empty',
          message: 'YAML document cannot be empty.',
        },
      ];
    }
    const diagnostics: ScriptLintDiagnostic[] = [];
    // Detect tabs in YAML indentation
    value.split('\n').forEach((l, idx) => {
      if (/^\t+/.test(l)) {
        diagnostics.push({
          line: idx + 1,
          severity: 'error',
          rule: 'yaml-no-tabs',
          message: 'YAML indentation must use spaces, not tab characters.',
        });
      }
    });
    try {
      const parsed = yamlLoad(value);
      if (ctx?.validateWorkspaceFn) {
        const check = ctx.validateWorkspaceFn(parsed);
        if (!check.valid) {
          diagnostics.push({
            line: 1,
            severity: 'error',
            rule: 'schema-validation',
            message: check.error ?? 'Workspace YAML schema validation failed.',
          });
        }
      }
    } catch (err) {
      if (err instanceof YAMLException) {
        diagnostics.push({
          line: (err.mark?.line ?? 0) + 1,
          severity: 'error',
          rule: 'yaml-syntax',
          message: err.reason || err.message,
        });
      } else {
        diagnostics.push({
          line: 1,
          severity: 'error',
          rule: 'yaml-syntax',
          message: err instanceof Error ? err.message : 'Failed to parse YAML.',
        });
      }
    }
    return diagnostics;
  }

  if (language === 'template') {
    const diagnostics: ScriptLintDiagnostic[] = [];
    const lines = value.split('\n');
    lines.forEach((lineText, idx) => {
      const lineNo = idx + 1;
      const opens = (lineText.match(/\{\{/g) ?? []).length;
      const closes = (lineText.match(/\}\}/g) ?? []).length;
      if (opens !== closes) {
        diagnostics.push({
          line: lineNo,
          severity: 'error',
          rule: 'template-braces',
          message: 'Unbalanced {{ ... }} template interpolation delimiter.',
        });
      }
      const emptyExpr = /\{\{\s*\}\}/.test(lineText);
      if (emptyExpr) {
        diagnostics.push({
          line: lineNo,
          severity: 'warning',
          rule: 'template-empty',
          message: 'Empty {{}} placeholder will evaluate to blank string.',
        });
      }
    });
    return diagnostics;
  }

  if (language === 'predicate') {
    const trimmed = (value || '').trim();
    if (!trimmed || trimmed.toLowerCase() === 'all' || trimmed === '*') {
      return [];
    }
    const diagnostics: ScriptLintDiagnostic[] = [];
    const clauses = trimmed.split(/&&|\s+AND\s+/i).map((c) => c.trim());
    clauses.forEach((clause) => {
      if (!clause) {
        diagnostics.push({
          line: 1,
          severity: 'error',
          rule: 'predicate-empty-clause',
          message: 'Trailing logical operator (&& / AND) without a condition clause.',
        });
        return;
      }
      const hasOp = ['!=', '==', '>=', '<=', '>', '<'].some((op) => clause.includes(op));
      if (!hasOp) {
        diagnostics.push({
          line: 1,
          severity: 'error',
          rule: 'predicate-operator',
          message: `Clause "${clause}" must use one of ==, !=, >, <, >=, <= (or "all").`,
        });
        return;
      }
      for (const op of ['!=', '==', '>=', '<=', '>', '<']) {
        const idx = clause.indexOf(op);
        if (idx !== -1) {
          const field = clause.slice(0, idx).trim();
          const rhs = clause.slice(idx + op.length).trim();
          if (!field) {
            diagnostics.push({
              line: 1,
              severity: 'error',
              rule: 'predicate-lhs',
              message: `Missing field name before "${op}".`,
            });
          } else if (
            ctx?.knownFields &&
            ctx.knownFields.length > 0 &&
            !ctx.knownFields.includes(field) &&
            field !== 'id'
          ) {
            diagnostics.push({
              line: 1,
              severity: 'warning',
              rule: 'predicate-unknown-field',
              message: `Field "${field}" is not defined in this collection schema.`,
            });
          }
          if (!rhs) {
            diagnostics.push({
              line: 1,
              severity: 'error',
              rule: 'predicate-rhs',
              message: `Missing comparison value after "${field} ${op}".`,
            });
          }
          break;
        }
      }
    });
    return diagnostics;
  }

  if (language === 'css') {
    const diagnostics: ScriptLintDiagnostic[] = [];
    const lines = (value || '').split('\n');
    let braceBalance = 0;
    lines.forEach((lineText, idx) => {
      const lineNo = idx + 1;
      const lower = lineText.toLowerCase();
      if (/(@import|expression\s*\(|javascript:|<\/style|<script)/i.test(lower)) {
        diagnostics.push({
          line: lineNo,
          severity: 'error',
          rule: 'css-security',
          message: 'Unsafe CSS directive (@import, expression, javascript:, or HTML tag) is blocked.',
        });
      }
      for (const ch of lineText) {
        if (ch === '{') braceBalance++;
        if (ch === '}') braceBalance--;
        if (braceBalance < 0) {
          diagnostics.push({
            line: lineNo,
            severity: 'error',
            rule: 'css-braces',
            message: 'Unexpected closing "}" without matching "{".',
          });
          braceBalance = 0;
        }
      }
      const trimmed = lineText.trim();
      if (
        trimmed &&
        !trimmed.startsWith('/*') &&
        !trimmed.startsWith('*') &&
        !trimmed.endsWith('{') &&
        !trimmed.endsWith('}') &&
        trimmed.includes(':') &&
        !trimmed.endsWith(';') &&
        !trimmed.includes('*/')
      ) {
        diagnostics.push({
          line: lineNo,
          severity: 'warning',
          rule: 'css-semicolon',
          message: 'CSS property declaration should end with ";".',
        });
      }
    });
    if (braceBalance > 0) {
      diagnostics.push({
        line: lines.length,
        severity: 'error',
        rule: 'css-braces',
        message: 'Unclosed "{" block in CSS stylesheet.',
      });
    }
    return diagnostics;
  }

  // expression
  const diagnostics: ScriptLintDiagnostic[] = [];
  if (ctx?.requireBooleanResult) {
    const res = validateConditionExpression(value);
    if (!res.valid) {
      diagnostics.push({
        line: 1,
        severity: 'error',
        rule: 'boolean-expression',
        message: res.error ?? 'Condition expression must evaluate to true or false.',
      });
    }
  } else if (value.trim()) {
    const syntaxErr = validateScriptSyntax(value);
    if (syntaxErr) {
      diagnostics.push({
        line: 1,
        severity: 'error',
        rule: 'syntax',
        message: syntaxErr,
      });
    }
    // Also check unbalanced {{...}} if template style tokens are present
    const opens = (value.match(/\{\{/g) ?? []).length;
    const closes = (value.match(/\}\}/g) ?? []).length;
    if (opens !== closes) {
      diagnostics.push({
        line: 1,
        severity: 'error',
        rule: 'template-braces',
        message: 'Unbalanced {{ ... }} token delimiter.',
      });
    }
  }
  return diagnostics;
}
