import { NextRequest, NextResponse } from "next/server";

export function proxy(req: NextRequest) {
  const accept = req.headers.get("accept") || "";
  if (
    req.nextUrl.pathname === "/" &&
    accept.includes("text/markdown") &&
    !accept.includes("text/html")
  ) {
    return NextResponse.rewrite(new URL("/api/markdown", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/"],
};
