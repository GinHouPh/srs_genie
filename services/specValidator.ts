import { VibeTask } from '../types';

export interface SpecValidationIssue {
  severity: 'error' | 'warning';
  file: string;
  category: 'missing_file' | 'mermaid_syntax' | 'broken_link' | 'tasks';
  message: string;
}

export interface SpecValidationResult {
  valid: boolean;
  errors: SpecValidationIssue[];
  warnings: SpecValidationIssue[];
  checkedFiles: number;
  mermaidBlocksChecked: number;
}

const REQUIRED_SPEC_FILES = [
  'AGENTS.md',
  '_index.md',
  'foundation/brief.md',
  'architecture/system_design.md',
  'architecture/data_model.md',
  'contracts/api_contracts.md',
  'contracts/database_schema.md',
  'execution/tasks.md',
  'coordination/task_board.md'
];

const VALID_MERMAID_HEADERS = [
  'graph',
  'flowchart',
  'sequencediagram',
  'classdiagram',
  'statediagram',
  'statediagram-v2',
  'erdiagram',
  'gantt',
  'pie',
  'journey',
  'gitgraph',
  'mindmap',
  'timeline',
  'c4context'
];

function validateMermaidBlock(file: string, blockIndex: number, rawBlock: string): SpecValidationIssue | null {
  const trimmed = rawBlock.trim();
  if (!trimmed) {
    return {
      severity: 'error',
      file,
      category: 'mermaid_syntax',
      message: `Mermaid block #${blockIndex + 1} is empty.`
    };
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l && !l.startsWith('%%'));

  if (lines.length === 0) {
    return {
      severity: 'warning',
      file,
      category: 'mermaid_syntax',
      message: `Mermaid block #${blockIndex + 1} contains only comments.`
    };
  }

  const firstToken = lines[0].split(/[\s{]+/)[0].toLowerCase();
  if (!VALID_MERMAID_HEADERS.includes(firstToken)) {
    return {
      severity: 'warning',
      file,
      category: 'mermaid_syntax',
      message: `Mermaid block #${blockIndex + 1} has unrecognized diagram type "${lines[0].slice(0, 32)}".`
    };
  }

  // Strip erDiagram cardinality markers (||--o{, }o--||, |{, }|) so relationship notation isn't counted as unclosed braces
  const braceScanSource = /^erDiagram\b/i.test(trimmed)
    ? trimmed.replace(/[o|]\{|\}[o|]/g, '')
    : trimmed;

  let braceBalance = 0;
  let quoteCount = 0;
  for (const ch of braceScanSource) {
    if (ch === '{') braceBalance++;
    else if (ch === '}') braceBalance--;
    else if (ch === '"') quoteCount++;
    if (braceBalance < 0) {
      return {
        severity: 'error',
        file,
        category: 'mermaid_syntax',
        message: `Mermaid block #${blockIndex + 1} has an unexpected closing brace "}".`
      };
    }
  }

  if (braceBalance !== 0) {
    return {
      severity: 'error',
      file,
      category: 'mermaid_syntax',
      message: `Mermaid block #${blockIndex + 1} has ${braceBalance} unclosed "{" brace(s).`
    };
  }

  if (quoteCount % 2 !== 0) {
    return {
      severity: 'warning',
      file,
      category: 'mermaid_syntax',
      message: `Mermaid block #${blockIndex + 1} has an odd number of double quotes (possible unclosed label).`
    };
  }

  return null;
}

/**
 * Validates the generated .specs hierarchy, strategic plans, Mermaid blocks, internal links, and tasks
 * before ZIP export or agent handoff.
 */
export function validateSpecSuite(
  specsHierarchy: Record<string, string> = {},
  strategicPlans?: Record<string, string>,
  tasks?: VibeTask[]
): SpecValidationResult {
  const errors: SpecValidationIssue[] = [];
  const warnings: SpecValidationIssue[] = [];

  for (const reqPath of REQUIRED_SPEC_FILES) {
    const content = specsHierarchy[reqPath];
    if (!content || content.trim().length < 20) {
      errors.push({
        severity: 'error',
        file: reqPath,
        category: 'missing_file',
        message: `Required specification file "${reqPath}" is missing or empty.`
      });
    }
  }

  const allDocs: [string, string][] = [
    ...Object.entries(specsHierarchy),
    ...Object.entries(strategicPlans || {}).map(([k, v]): [string, string] => [`strategic_plans/${k}`, v])
  ];

  let mermaidBlocksChecked = 0;
  const specKeys = new Set(Object.keys(specsHierarchy));

  for (const [filePath, content] of allDocs) {
    if (!content) continue;

    // 1. Validate Mermaid blocks
    const mermaidRegex = /```mermaid\s*\r?\n([\s\S]*?)```/gi;
    let match: RegExpExecArray | null;
    let blockIdx = 0;
    while ((match = mermaidRegex.exec(content)) !== null) {
      mermaidBlocksChecked++;
      const issue = validateMermaidBlock(filePath, blockIdx, match[1]);
      if (issue) {
        if (issue.severity === 'error') errors.push(issue);
        else warnings.push(issue);
      }
      blockIdx++;
    }

    // 2. Check internal .specs/ links
    const linkRegex = /\[[^\]]+\]\(([^)]+)\)/g;
    let linkMatch: RegExpExecArray | null;
    while ((linkMatch = linkRegex.exec(content)) !== null) {
      const target = linkMatch[1].trim();
      if (!target || target.startsWith('http') || target.startsWith('#') || target.startsWith('mailto:')) continue;
      if (target.includes('.specs/')) {
        const normalized = target.split('.specs/')[1]?.split('#')[0]?.replace(/^\.\//, '');
        if (normalized && !normalized.endsWith('/') && !specKeys.has(normalized)) {
          warnings.push({
            severity: 'warning',
            file: filePath,
            category: 'broken_link',
            message: `Internal reference ".specs/${normalized}" does not match a generated file.`
          });
        }
      }
    }
  }

  if (tasks && tasks.length === 0) {
    warnings.push({
      severity: 'warning',
      file: 'execution/tasks.md',
      category: 'tasks',
      message: 'No implementation tasks were extracted for execution/tasks.md.'
    });
  } else if (tasks) {
    for (const t of tasks) {
      if (t.dependsOn && t.dependsOn === t.id) {
        errors.push({
          severity: 'error',
          file: 'execution/tasks.md',
          category: 'tasks',
          message: `Task ${t.id} has a self-referencing dependency.`
        });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    checkedFiles: allDocs.length,
    mermaidBlocksChecked
  };
}
