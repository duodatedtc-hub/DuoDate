import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import path from "node:path";
import { fileURLToPath } from "node:url";
import router from "./routes";
import { logger } from "./lib/logger";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";

const app: Express = express();
const sitePublicDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../duodate-site/dist/public",
);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

// The Clerk proxy streams raw bytes, so it must run before the body parsers.
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());

app.use(cors({ credentials: true, origin: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// The mobile app keeps the domain root. Serve the public landing site and
// crawler files from the API service so they are included in the same publish.
app.get("/robots.txt", (_req, res, next) => {
  res.sendFile(path.join(sitePublicDir, "robots.txt"), (error) => {
    if (error) next(error);
  });
});

app.get("/sitemap.xml", (_req, res, next) => {
  res.sendFile(path.join(sitePublicDir, "sitemap.xml"), (error) => {
    if (error) next(error);
  });
});

app.use(
  "/duodate-site",
  express.static(sitePublicDir, { index: false }),
);

app.use("/duodate-site", (req, res, next) => {
  if (req.method !== "GET" || path.extname(req.path)) {
    next();
    return;
  }

  res.sendFile(path.join(sitePublicDir, "index.html"), (error) => {
    if (error) next(error);
  });
});

// Resolve the publishable key from the incoming request host so the same
// server can serve multiple Clerk custom domains. Falls back to
// CLERK_PUBLISHABLE_KEY when the host doesn't map to a custom domain.
app.use(
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
);

app.use("/api", router);

export default app;
