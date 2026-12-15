import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  AuthenticatedUser,
  RBAC_MODULES,
  RbacAction,
  RbacModule,
  hasPermission,
} from "@/lib/permissions";

export { RBAC_MODULES, hasPermission };
export type { RbacModule, RbacAction };

export async function requirePermission(
  module: RbacModule,
  action: RbacAction = "read"
): Promise<{ user: AuthenticatedUser } | { error: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Authentication required" }, { status: 401 }) };
  }
  if (!hasPermission(user, module, action)) {
    return {
      error: NextResponse.json(
        { error: `Insufficient permissions for ${module}:${action}` },
        { status: 403 }
      ),
    };
  }
  return { user };
}
