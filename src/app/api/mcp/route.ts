import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { smartDealFinder } from "@/lib/intelligence";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { jsonrpc, id, method, params } = body || {};

    if (method === "tools/list") {
      return NextResponse.json({
        jsonrpc: jsonrpc || "2.0",
        id: id ?? 1,
        result: {
          tools: [
            {
              name: "search_deals",
              description:
                "Search active Indian deals by keyword or budget in INR.",
              inputSchema: {
                type: "object",
                properties: {
                  query: { type: "string" },
                },
                required: ["query"],
              },
            },
          ],
        },
      });
    }

    if (method === "tools/call" && params?.name === "search_deals") {
      const query = String(params?.arguments?.query || "deals");
      const db = readDb();
      const result = await smartDealFinder(query, db.deals);
      return NextResponse.json({
        jsonrpc: jsonrpc || "2.0",
        id: id ?? 1,
        result: {
          content: [
            {
              type: "text",
              text: JSON.stringify(result),
            },
          ],
        },
      });
    }

    return NextResponse.json(
      {
        jsonrpc: jsonrpc || "2.0",
        id: id ?? null,
        error: { code: -32601, message: "Method not found" },
      },
      { status: 400 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid JSON-RPC request" }, { status: 400 });
  }
}
