import { getNeonAuth } from "@/lib/neon-auth";

type AuthRouteContext = {
  params: Promise<{ path: string[] }>;
};

async function handle(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  request: Request,
  context: AuthRouteContext,
) {
  const handlers = getNeonAuth().handler();
  return handlers[method](request, context);
}

export async function GET(request: Request, context: AuthRouteContext) {
  return handle("GET", request, context);
}

export async function POST(request: Request, context: AuthRouteContext) {
  return handle("POST", request, context);
}

export async function PUT(request: Request, context: AuthRouteContext) {
  return handle("PUT", request, context);
}

export async function PATCH(request: Request, context: AuthRouteContext) {
  return handle("PATCH", request, context);
}

export async function DELETE(request: Request, context: AuthRouteContext) {
  return handle("DELETE", request, context);
}
