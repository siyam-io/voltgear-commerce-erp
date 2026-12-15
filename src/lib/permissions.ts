export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  isAdmin: boolean;
  status: string;
  address: string | null;
  city: string | null;
  role: {
    id: string;
    name: string;
    slug: string;
    permissions: Array<{
      module: string;
      canRead: boolean;
      canCreate: boolean;
      canUpdate: boolean;
      canDelete: boolean;
    }>;
  } | null;
}

export const RBAC_MODULES = [
  { key: "dashboard", label: "Dashboard" },
  { key: "pos", label: "POS System" },
  { key: "orders", label: "Orders" },
  { key: "products", label: "Products & Stock" },
  { key: "categories", label: "Categories" },
  { key: "flash_sales", label: "Flash Sales" },
  { key: "coupons", label: "Coupons" },
  { key: "blog", label: "Blog" },
  { key: "reviews", label: "Reviews" },
  { key: "users", label: "Users" },
  { key: "audit_logs", label: "Audit Logs" },
  { key: "settings", label: "Site Settings" },
] as const;

export type RbacModule = (typeof RBAC_MODULES)[number]["key"];
export type RbacAction = "read" | "create" | "update" | "delete";

export function hasPermission(
  user: AuthenticatedUser | null,
  module: RbacModule,
  action: RbacAction = "read"
): boolean {
  if (!user || !user.isAdmin) return false;
  if (user.role?.slug === "super-admin") return true;
  const perm = user.role?.permissions.find((p) => p.module === module);
  if (!perm) return false;
  switch (action) {
    case "read":
      return perm.canRead;
    case "create":
      return perm.canCreate;
    case "update":
      return perm.canUpdate;
    case "delete":
      return perm.canDelete;
  }
}
