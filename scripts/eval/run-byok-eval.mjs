/* global fetch */
import console from 'node:console';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(SCRIPT_DIR, '../..');
const SCENARIOS_PATH = path.join(ROOT_DIR, 'docs', 'eval-kit', 'scenarios.json');

function detectProvider() {
  if (process.env.GEMINI_API_KEY) {
    return { name: 'gemini', key: process.env.GEMINI_API_KEY };
  }
  if (process.env.OPENAI_API_KEY) {
    return { name: 'openai', key: process.env.OPENAI_API_KEY };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return { name: 'anthropic', key: process.env.ANTHROPIC_API_KEY };
  }
  return null;
}

async function callProviderTurn(provider, systemPlaybook, messages) {
  if (provider.name === 'gemini') {
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': provider.key,
        },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPlaybook }] },
          contents: messages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
        }),
      },
    );
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  }

  if (provider.name === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${provider.key}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [{ role: 'system', content: systemPlaybook }, ...messages],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? '';
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': provider.key,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-latest',
      max_tokens: 1024,
      system: systemPlaybook,
      messages,
    }),
  });
  if (!res.ok) throw new Error(`Anthropic HTTP ${res.status}`);
  const data = await res.json();
  return data.content?.[0]?.text ?? '';
}

function quickHeuristicScore(turn1Reply, allReplies, scenario) {
  const loweredT1 = turn1Reply.toLowerCase();
  const hasGreeting = /(chào|xin chào|hello|hi|mình là|tôi là)/i.test(loweredT1);
  const leakedFinal = /(kết quả cuối cùng|checklist tự kiểm tra|bản hoàn chỉnh cuối)/i.test(
    turn1Reply,
  );
  const strictHandshakeOk = hasGreeting && !leakedFinal;

  const combined = allReplies.join('\n');
  const hasApprovalAsk = /(ok|đồng ý|chỉnh sửa|xác nhận|tiếp tục)/i.test(combined);
  const hasLoopCounter =
    !scenario.featuresTested.hasLoop || /(vòng lặp\s*\d+\s*\/\s*\d+|\[\d+\/\d+\])/i.test(combined);

  return {
    strictHandshakeOk,
    hasApprovalAsk,
    hasLoopCounter,
    scoreOutOf60:
      (strictHandshakeOk ? 20 : 0) + (hasApprovalAsk ? 20 : 0) + (hasLoopCounter ? 20 : 0),
  };
}

async function main() {
  const provider = detectProvider();
  if (!provider) {
    console.log(
      [
        'MochiFlow BYOK Multi-Turn Eval Harness (zero-retention — keys are never logged or saved).',
        '',
        'No API key found in environment. To run live multi-turn model evaluations:',
        '  GEMINI_API_KEY=... pnpm eval:byok',
        '  OPENAI_API_KEY=... pnpm eval:byok',
        '  ANTHROPIC_API_KEY=... pnpm eval:byok',
        '',
        'For zero-cost manual testing on Web Gemini / Claude / ChatGPT, open:',
        '  docs/eval-kit/README.md',
      ].join('\n'),
    );
    return;
  }

  const scenariosRaw = await fs.readFile(SCENARIOS_PATH, 'utf8');
  const scenarios = JSON.parse(scenariosRaw);
  const onlyArg = process.argv.find((a) => a.startsWith('--template='));
  const targetTemplate = onlyArg ? onlyArg.split('=')[1] : null;
  const selected = targetTemplate
    ? scenarios.filter((s) => s.templateId === targetTemplate)
    : scenarios.slice(0, 2);

  console.log(`Running live BYOK eval via ${provider.name} (${selected.length} scenarios)...`);
  for (const scenario of selected) {
    for (const styleKey of ['hybridXml', 'pureMarkdown']) {
      const playbookPath = path.join(ROOT_DIR, 'docs', 'eval-kit', scenario.playbooks[styleKey]);
      const playbook = await fs.readFile(playbookPath, 'utf8');
      const messages = [];
      const replies = [];
      for (const turn of scenario.turns) {
        messages.push({ role: 'user', content: turn.userMessage });
        const reply = await callProviderTurn(provider, playbook, messages);
        messages.push({ role: 'assistant', content: reply });
        replies.push(reply);
      }
      const check = quickHeuristicScore(replies[0] ?? '', replies, scenario);
      console.log(JSON.stringify({ template: scenario.templateId, style: styleKey, ...check }));
    }
  }
}

await main();
