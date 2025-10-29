import readline from 'readline';
import OpenAI from 'openai';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY ?? 'ollama',
  baseURL: process.env.OPENAI_BASE_URL ?? 'http://127.0.0.1:1234/v1',
});
const MODEL = 'google/gemma-3n-e4b';

const transport = new StdioClientTransport({
  command: 'node',
  args: ['build/index.js']
});

const client = new Client({
  name: 'mcp-2coffee-client',
  version: '1.0.0'
});

await client.connect(transport);

function toOpenAITools(tools: Awaited<ReturnType<typeof client.listTools>>['tools']) {
  return tools.map(t => ({
    type: 'function' as const,
    function: {
      name: t.name,
      description: t.description ?? t.title ?? '',
      parameters: (t.inputSchema as any) ?? { type: 'object', properties: {} },
    },
  }));
}

async function executeToolCall(call: any) {
  const name = call.function.name;
  const args = call.function.arguments ? JSON.parse(call.function.arguments) : {};
  const result = await client.callTool({ name, arguments: args });
  const content = result.content as any;
  return { tool_call_id: call.id, content };
}

async function chatOnce(userInput: string) {
  const { tools: mcpTools } = await client.listTools();
  const openaiTools = toOpenAITools(mcpTools);

  // Lần 1: gửi user + danh sách tool cho model
  console.log('[user]', userInput);
  const first = await openai.chat.completions.create({
    model: MODEL,
    messages: [{ role: 'user', content: userInput }],
    tools: openaiTools,
    tool_choice: 'auto',
  });

  const msg = first.choices[0].message;

  // Nếu không có tool call -> trả lời luôn
  if (!msg.tool_calls || msg.tool_calls.length === 0) {
    console.log('[assistant]', msg.content);
    return;
  }

  console.log('[tool_calls]', msg.tool_calls.map((t: any) => ({ name: t.function.name, arguments: t.function.arguments })));
  const toolResults = await executeToolCall(msg.tool_calls[0]);

  const second = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'user', content: userInput },
      { role: 'tool', tool_call_id: toolResults.tool_call_id, content: toolResults.content },
      { role: 'user', content: 'Trả lời vắn tắt gồm title, url, summary của mỗi bài viết.'}
    ],
  });
  console.log('[assistant]', second.choices[0].message.content);

  await client.close();
}

// tạo dòng lệnh input từ stdin
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.question('> Bạn muốn tìm kiếm gì? ', (input) => {
  chatOnce("" + input);
  rl.close();
});