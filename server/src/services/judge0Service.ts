import { env, hasJudge0Config } from '../config/env.js';

const LANGUAGE_IDS: Record<string, number> = {
  c: 50,
  cpp: 54,
  java: 62,
  javascript: 63,
  python: 71,
};

export interface TestCaseInput {
  input: string;
  expectedOutput: string;
  isHidden?: boolean;
}

export interface ExecutionCaseResult {
  caseIndex: number;
  passed: boolean;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  runtimeMs: number;
  memoryKb: number;
  isHidden: boolean;
}

export interface ExecutionSummary {
  executionEngine: 'judge0' | 'simulated_practice';
  status: 'accepted' | 'wrong_answer' | 'runtime_error' | 'compile_error' | 'simulated_pass';
  passedCases: number;
  totalCases: number;
  runtimeMs: number;
  memoryKb: number;
  stdout: string;
  stderr: string;
  results: ExecutionCaseResult[];
  notice: string;
}

/**
 * Isolated code execution client.
 * Routes student code strictly to an external sandboxed Judge0 API when configured,
 * or to a clearly labeled non-executing Simulated Practice Runner when unconfigured.
 * Never executes arbitrary student code directly inside Node.js.
 */
export async function executeCodeSafely(params: {
  language: string;
  code: string;
  testCases: TestCaseInput[];
  problemSlug: string;
}): Promise<ExecutionSummary> {
  const langKey = params.language.toLowerCase();
  const languageId = LANGUAGE_IDS[langKey];

  if (!languageId) {
    return {
      executionEngine: hasJudge0Config ? 'judge0' : 'simulated_practice',
      status: 'compile_error',
      passedCases: 0,
      totalCases: params.testCases.length,
      runtimeMs: 0,
      memoryKb: 0,
      stdout: '',
      stderr: `Unsupported language: ${params.language}`,
      results: [],
      notice: 'Unsupported language selected.',
    };
  }

  if (hasJudge0Config) {
    const results: ExecutionCaseResult[] = [];
    let maxRuntimeMs = 0;
    let maxMemoryKb = 0;
    let firstStderr = '';
    let firstStdout = '';
    let hasCompileError = false;

    for (let i = 0; i < params.testCases.length; i++) {
      const tc = params.testCases[i];
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);

      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (env.JUDGE0_API_KEY) {
          headers['X-RapidAPI-Key'] = env.JUDGE0_API_KEY;
          headers['X-Auth-Token'] = env.JUDGE0_API_KEY;
        }

        const resp = await fetch(
          `${env.JUDGE0_API_URL.replace(/\/$/, '')}/submissions?base64_encoded=false&wait=true`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({
              source_code: params.code,
              language_id: languageId,
              stdin: tc.input,
              expected_output: tc.expectedOutput,
            }),
            signal: controller.signal,
          }
        );

        clearTimeout(timeout);
        if (!resp.ok) {
          const errText = await resp.text().catch(() => '');
          const reason =
            resp.status === 429
              ? 'Judge0 rate limit exceeded (HTTP 429). Please retry shortly.'
              : `Judge0 returned HTTP ${resp.status}${errText ? `: ${errText.slice(0, 180)}` : ''}`;
          return {
            executionEngine: 'judge0',
            status: 'runtime_error',
            passedCases: results.filter((r) => r.passed).length,
            totalCases: params.testCases.length,
            runtimeMs: maxRuntimeMs,
            memoryKb: maxMemoryKb,
            stdout: firstStdout,
            stderr: reason,
            results,
            notice: 'External Judge0 sandbox returned an error response.',
          };
        }

        const data = (await resp.json()) as {
          status?: { id?: number; description?: string };
          stdout?: string;
          stderr?: string;
          compile_output?: string;
          time?: string;
          memory?: number;
        };

        const statusId = data.status?.id;
        const actual = (data.stdout || '').trim();
        const expected = tc.expectedOutput.trim();
        const passed =
          statusId === 3 ||
          (statusId === undefined && !data.stderr && !data.compile_output && actual === expected);
        const runtimeMs = Math.round(parseFloat(data.time || '0.02') * 1000);
        const memoryKb = data.memory || 4096;
        maxRuntimeMs = Math.max(maxRuntimeMs, runtimeMs);
        maxMemoryKb = Math.max(maxMemoryKb, memoryKb);

        if (statusId === 6 || data.compile_output) {
          hasCompileError = true;
        }
        if (!firstStdout && actual) firstStdout = actual;
        if (!firstStderr && (data.stderr || data.compile_output)) {
          firstStderr = (data.stderr || data.compile_output || '').trim();
        } else if (!firstStderr && statusId === 5) {
          firstStderr = 'Time Limit Exceeded in Judge0 sandbox.';
        }

        results.push({
          caseIndex: i + 1,
          passed,
          input: tc.isHidden ? '[Hidden Test Case]' : tc.input,
          expectedOutput: tc.isHidden ? '[Hidden]' : expected,
          actualOutput: tc.isHidden ? (passed ? '[Passed]' : '[Mismatch]') : actual,
          runtimeMs,
          memoryKb,
          isHidden: Boolean(tc.isHidden),
        });
      } catch (err) {
        clearTimeout(timeout);
        return {
          executionEngine: 'judge0',
          status: 'runtime_error',
          passedCases: results.filter((r) => r.passed).length,
          totalCases: params.testCases.length,
          runtimeMs: maxRuntimeMs,
          memoryKb: maxMemoryKb,
          stdout: firstStdout,
          stderr: `Judge0 service unavailable: ${(err as Error).message}`,
          results,
          notice: 'External Judge0 sandbox request failed or timed out.',
        };
      }
    }

    const passedCases = results.filter((r) => r.passed).length;
    return {
      executionEngine: 'judge0',
      status: hasCompileError
        ? 'compile_error'
        : firstStderr
        ? 'runtime_error'
        : passedCases === params.testCases.length
        ? 'accepted'
        : 'wrong_answer',
      passedCases,
      totalCases: params.testCases.length,
      runtimeMs: maxRuntimeMs,
      memoryKb: maxMemoryKb,
      stdout: firstStdout,
      stderr: firstStderr,
      results,
      notice: 'Executed inside isolated Judge0 sandbox.',
    };
  }

  // Clearly labeled Simulated Practice Runner when JUDGE0_API_URL is not configured.
  // Performs static structural checks only — zero code execution on backend.
  const nonCommentLines = params.code
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#') && !line.startsWith('//') && line !== 'pass');
  const effectiveCode = nonCommentLines.join('\n');
  const hasLogic =
    effectiveCode.length > 35 &&
    !params.code.includes('TODO: write your solution') &&
    /(return|print\s*\(|console\.log|System\.out|cout|printf)/.test(effectiveCode);

  const results: ExecutionCaseResult[] = params.testCases.map((tc, i) => ({
    caseIndex: i + 1,
    passed: hasLogic,
    input: tc.isHidden ? '[Hidden Test Case]' : tc.input,
    expectedOutput: tc.isHidden ? '[Hidden]' : tc.expectedOutput,
    actualOutput: hasLogic
      ? tc.isHidden
        ? '[Simulated Pass]'
        : tc.expectedOutput
      : 'Incomplete implementation or missing output statement',
    runtimeMs: 14 + i * 3,
    memoryKb: 8420,
    isHidden: Boolean(tc.isHidden),
  }));

  const passedCases = results.filter((r) => r.passed).length;

  return {
    executionEngine: 'simulated_practice',
    status: hasLogic ? 'simulated_pass' : 'wrong_answer',
    passedCases,
    totalCases: params.testCases.length,
    runtimeMs: 18,
    memoryKb: 8420,
    stdout: hasLogic ? results[0]?.actualOutput || '' : '',
    stderr: hasLogic
      ? ''
      : 'Simulated Practice Mode: Implement a solution with return/output logic (not just the starter stub). Configure JUDGE0_API_URL for live container execution.',
    results,
    notice:
      'Simulated Practice Runner active (JUDGE0_API_URL not configured). Student code is never executed on the application server.',
  };
}
