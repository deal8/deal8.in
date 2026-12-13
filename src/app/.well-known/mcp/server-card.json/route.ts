import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json(
    {
      serverInfo: {
        name: "deal8.in",
        version: "1.0.0",
        description:
          "Search verified Indian e-commerce deals, price drops, and curated product picks across Amazon, Flipkart, Myntra, Ajio, and Nykaa.",
      },
      transport: {
        type: "http",
        endpoint: "https://deal8.in/api/mcp",
      },
      capabilities: {
        tools: {},
      },
      tools: [
        {
          name: "search_deals",
          description:
            "Search active Indian e-commerce deals by keyword, store, category, or max budget.",
          inputSchema: {
            type: "object",
            properties: {
              query: {
                type: "string",
                description: "Search keywords or natural-language request",
              },
              store: {
                type: "string",
                description: "Optional store filter (Amazon, Flipkart, Myntra, Ajio, Nykaa)",
              },
              maxPrice: {
                type: "number",
                description: "Optional max budget in INR",
              },
            },
            required: ["query"],
          },
        },
      ],
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=3600",
      },
    }
  );
}
