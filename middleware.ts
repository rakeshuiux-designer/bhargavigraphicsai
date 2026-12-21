import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedHeader } from "@/lib/admin-auth";

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};

export function middleware(req: NextRequest) {
  if (!process.env.ADMIN_PASSWORD) {
    return new NextResponse(
      "Admin access is not configured. Set ADMIN_USER and ADMIN_PASSWORD in the environment.",
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (isAuthorizedHeader(req.headers.get("authorization"))) {
    return NextResponse.next();
  }

  return new NextResponse("Authentication required.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Bhargavi Graphics Admin", charset="UTF-8"',
      "Cache-Control": "no-store",
    },
  });
}
