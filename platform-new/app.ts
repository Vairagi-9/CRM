import express, { Application, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import routes from "./routes";
import { errorHandler, requestLogger, apiLimiter } from "./middleware";
import path from "path";

const app: Application = express();
const configuredFrontendUrl = process.env.FRONTEND_URL?.trim();
const configuredS3PublicBaseUrl = process.env.AWS_S3_PUBLIC_BASE_URL?.trim();
const configuredS3Bucket = process.env.AWS_S3_BUCKET?.trim();
const configuredAwsRegion = process.env.AWS_REGION?.trim();
const allowedOrigins = new Set([
  "https://crm.intellisolar.in",
  "http://crm.intellisolar.in",
  "http://localhost:5173",
  "http://localhost:5174",
  "https://122.164.127.115",
  ...(configuredFrontendUrl ? [configuredFrontendUrl] : []),
]);
const s3ConnectOrigins = Array.from(
  new Set(
    [
      configuredS3PublicBaseUrl,
      configuredS3Bucket && configuredAwsRegion
        ? `https://${configuredS3Bucket}.s3.${configuredAwsRegion}.amazonaws.com`
        : null,
    ].filter((value): value is string => Boolean(value)),
  ),
);

app.set('trust proxy', 1);

/* Body Parsers */
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

/* Cookies */
app.use(cookieParser());

/* Security */
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        frameSrc: ["'self'", "blob:"],
        frameAncestors: ["'self'"],
        objectSrc: ["'none'"],
        imgSrc: ["'self'", "data:", ...s3ConnectOrigins],
        mediaSrc: ["'self'", "blob:", ...s3ConnectOrigins],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        scriptSrcAttr: ["'none'"],
        styleSrc: ["'self'", "https:", "'unsafe-inline'"],
        fontSrc: ["'self'", "https:", "data:"],
        connectSrc: ["'self'", ...allowedOrigins, ...s3ConnectOrigins],
      },
    },
  }),
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      
      callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

/* Request Logging */
app.use(requestLogger);



/* Health Check */
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "OK",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

/* Rate Limiting */
app.use(apiLimiter);

/* All Routes */
app.use("/api", routes);

// Serve static files from the client build
// Default to "distt" because client/vite.config.ts builds into ../platform-new/distt
const clientDistDir = path.resolve(process.cwd(), process.env.FRONTEND_DIST_DIR?.trim() || "distt");
app.use(express.static(clientDistDir));

// Catch-all route (non-API) to serve client app
app.get(/^\/(?!api).*/, (_req, res) => {
  res.sendFile(path.join(clientDistDir, "index.html"));
});

/* 404 Handler */
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    meta: { requestId: res.locals.requestId },
  });
});

/* Global Error Handler */
app.use(errorHandler);

export default app;
