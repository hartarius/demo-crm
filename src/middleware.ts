import { NextResponse, type NextRequest } from "next/server";

// Hızlı ön kontrol: çerez yoksa giriş sayfasına yönlendir. Asıl doğrulama sunucu tarafında yapılır.
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/giris") || pathname.startsWith("/api/")) return NextResponse.next();
  if (!req.cookies.get("demo_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/giris";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"] };
