export { default } from "next-auth/middleware";

export const config = {
  matcher: ["/clock/:path*", "/history/:path*", "/requests/:path*", "/approval/:path*", "/report/:path*", "/team/:path*"],
};
