import { describe, it, expect, vi, afterEach } from 'vitest';
import { executeCodeSafely } from '../src/services/judge0Service.js';

describe('External Integration Error Handling & Fallback Suite', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('rejects unsupported languages cleanly without executing code', async () => {
    const res = await executeCodeSafely({
      language: 'ruby',
      code: 'puts 1',
      testCases: [{ input: '', expectedOutput: '1', isHidden: false }],
      problemSlug: 'sample',
    });
    expect(res.status).toBe('compile_error');
    expect(res.stderr).toContain('Unsupported language');
  });

  it('keeps Simulated Practice Runner honest for Java, Python, C++, and JavaScript stubs vs implemented solutions', async () => {
    const langs = ['java', 'python', 'cpp', 'javascript'] as const;
    for (const language of langs) {
      const stub = await executeCodeSafely({
        language,
        code: '// TODO: write your solution\nreturn 0;',
        testCases: [{ input: '1 2', expectedOutput: '3', isHidden: false }],
        problemSlug: 'two-sum-indices',
      });
      expect(stub.executionEngine).toBe('simulated_practice');
      expect(stub.status).toBe('wrong_answer');

      const valid = await executeCodeSafely({
        language,
        code: 'function solve(a, b) {\n  const result = a + b;\n  console.log(result);\n  return result;\n}',
        testCases: [
          { input: '1 2', expectedOutput: '3', isHidden: false },
          { input: '4 5', expectedOutput: '9', isHidden: true },
        ],
        problemSlug: 'two-sum-indices',
      });
      expect(valid.executionEngine).toBe('simulated_practice');
      expect(valid.status).toBe('simulated_pass');
      expect(valid.passedCases).toBe(2);
    }
  });

  it('handles live Judge0 accepted, compile_error, rate-limit (429), and unavailable responses', async () => {
    vi.resetModules();
    process.env.JUDGE0_API_URL = 'https://judge0.example.test';
    process.env.JUDGE0_API_KEY = 'test-judge0-placeholder';

    const { executeCodeSafely: execWithJudge0 } = await import('../src/services/judge0Service.js');

    // 1. Accepted (status id 3)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ status: { id: 3, description: 'Accepted' }, stdout: '3\n', time: '0.015', memory: 2048 }),
      })
    );
    const okRes = await execWithJudge0({
      language: 'python',
      code: 'print(1+2)',
      testCases: [{ input: '', expectedOutput: '3', isHidden: false }],
      problemSlug: 'sum',
    });
    expect(okRes.executionEngine).toBe('judge0');
    expect(okRes.status).toBe('accepted');
    expect(okRes.passedCases).toBe(1);

    // 2. Compile error (status id 6)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ status: { id: 6, description: 'Compilation Error' }, compile_output: 'Main.java:1: error' }),
      })
    );
    const compileRes = await execWithJudge0({
      language: 'java',
      code: 'class Main { bad }',
      testCases: [{ input: '', expectedOutput: '3', isHidden: false }],
      problemSlug: 'sum',
    });
    expect(compileRes.status).toBe('compile_error');
    expect(compileRes.passedCases).toBe(0);

    // 3. Rate limit (HTTP 429)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        text: async () => 'Too Many Requests',
      })
    );
    const rateRes = await execWithJudge0({
      language: 'javascript',
      code: 'console.log(3)',
      testCases: [{ input: '', expectedOutput: '3', isHidden: false }],
      problemSlug: 'sum',
    });
    expect(rateRes.status).toBe('runtime_error');
    expect(rateRes.stderr).toContain('429');

    // 4. Network failure / timeout
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network timeout')));
    const netRes = await execWithJudge0({
      language: 'cpp',
      code: '#include <iostream>\nint main(){ std::cout << 3; }',
      testCases: [{ input: '', expectedOutput: '3', isHidden: false }],
      problemSlug: 'sum',
    });
    expect(netRes.status).toBe('runtime_error');
    expect(netRes.stderr).toContain('Judge0 service unavailable');

    delete process.env.JUDGE0_API_URL;
    delete process.env.JUDGE0_API_KEY;
    vi.resetModules();
  });
});
