import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

// Routes publiques (pas de protection)
const PUBLIC_ROUTES = ["/login"];

// Routes et les rôles qui y ont accès (null = tous les rôles connectés)
const ROUTE_PERMISSIONS: Record<string, string[] | null> = {
  "/": null,
  "/clients": null,
  "/commandes": null,
  "/production": null,
  "/stock": null,
  "/besoins": null,
  "/achats": null,
  "/facturation": null,
  "/employes": ["PROPRIETAIRE", "CHEF_ATELIER"],
  "/rapports": ["PROPRIETAIRE", "COMPTABLE"],
  "/parametres": ["PROPRIETAIRE"],
  "/utilisateurs": ["PROPRIETAIRE"],
};

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;

  // Routes publiques : si déjà connecté → dashboard
  if (PUBLIC_ROUTES.some((r) => pathname.startsWith(r))) {
    if (session) {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  }

  // Pas de session → login
  if (!session) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Vérifier les permissions par rôle
  const matchedRoute =
    Object.keys(ROUTE_PERMISSIONS).find(
      (route) => route !== "/" && pathname.startsWith(route)
    ) ?? "/";

  const allowedRoles = ROUTE_PERMISSIONS[matchedRoute];
  if (allowedRoles && !allowedRoles.includes(session.user?.role ?? "")) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
});

export const config = {
  // Exclure les routes API et les fichiers statiques du middleware
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|public).*)"],
};
