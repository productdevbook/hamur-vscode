export default {
  framework: "react",
  dir: { pages: ["pages", "admin-pages"] },
  routeRules: {
    "/old/**": { redirect: "/new/**" },
    "/remote/**": { proxy: "http://upstream.invalid/secret-target/**" },
    "/**": { appMiddleware: { trap: false } },
    "/admin/**": { appMiddleware: ["auth"], appLayout: "wide" },
    "/admin/public/**": { appMiddleware: { auth: false } },
    "/quiet/**": { appMiddleware: { analytics: false } },
    "/wide/**": { appLayout: "wide" },
    "/secret": { appMiddleware: { auth: false } },
  },
};
