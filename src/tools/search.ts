import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { searchArticle } from "../helper/index.js";

function registerSearchTool(server: McpServer) {
  server.tool(
    "searchArticle",
    "Search for an article",
    {
      query: z.string().describe("The query to search for"),
    },
    async ({ query }) => {
      const articles = await searchArticle(query);
      const formattedArticles = articles.map((article: any) => {
        return `Title: ${article.title}
URL: ${article.url}
Summary: ${article.summary}\n`
      }).join("\n");

      return {
        content: [
          {
            type: "text",
            text: formattedArticles.trim(),
          }
        ]
      };
    }
  );
}

export default registerSearchTool;