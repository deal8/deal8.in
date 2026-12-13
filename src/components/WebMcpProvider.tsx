"use client";

import { useEffect } from "react";

interface ModelContextNavigator extends Navigator {
  modelContext?: {
    registerTool: (tool: {
      name: string;
      description: string;
      inputSchema: Record<string, unknown>;
      execute: (args: Record<string, unknown>) => Promise<unknown>;
    }) => void;
  };
}

export function WebMcpProvider() {
  useEffect(() => {
    const nav = navigator as ModelContextNavigator;
    if (!nav.modelContext?.registerTool) return;

    try {
      nav.modelContext.registerTool({
        name: "search_deal8_deals",
        description:
          "Find verified Indian e-commerce deals on deal8.in by product keyword or budget (e.g. 'earbuds under 1500').",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "Product name, category, or budget query",
            },
          },
          required: ["query"],
        },
        execute: async (args) => {
          const res = await fetch("/api/finder", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: String(args.query || "") }),
          });
          return res.json();
        },
      });
    } catch {
      // Ignore if already registered or unsupported
    }
  }, []);

  return null;
}
