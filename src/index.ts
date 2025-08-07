import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import registerSearchTool from "./tools/search.js";

const server = new McpServer({
  name: "mcp-2coffee-server",
  version: "1.0.0",
  capabilities: {
    resources: {},
    tools: {},
  },
});

registerSearchTool(server);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("2coffee MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
});