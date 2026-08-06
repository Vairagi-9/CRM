import admin, { type ServiceAccount } from "firebase-admin";
import fs from "node:fs";
import path from "node:path";
import { logger } from "../utils/logger";

let firebaseInitialized = false;

const tryReadJsonFile = (filePath: string) => {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const loadServiceAccount = (): ServiceAccount | null => {
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (serviceAccountJson) {
    try {
      const parsed = JSON.parse(serviceAccountJson);
      return {
        projectId: parsed.project_id ?? parsed.projectId,
        clientEmail: parsed.client_email ?? parsed.clientEmail,
        privateKey: parsed.private_key ?? parsed.privateKey,
      };
    } catch {
      logger.warn("FIREBASE_SERVICE_ACCOUNT_JSON is present but invalid JSON");
    }
  }

  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && privateKey) {
    return {
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey,
    };
  }

  const explicitPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (explicitPath) {
    const parsed = tryReadJsonFile(explicitPath);
    if (parsed) {
      return {
        projectId: parsed.project_id ?? parsed.projectId,
        clientEmail: parsed.client_email ?? parsed.clientEmail,
        privateKey: parsed.private_key ?? parsed.privateKey,
      };
    }
  }

  // Dev fallback (repo file). This should not be relied on in production.
  const candidates = [
    path.join(__dirname, "..", "intellisolar-crm-notification-firebase-adminsdk-fbsvc-3dd6575ad9.json"),
    path.join(process.cwd(), "intellisolar-crm-notification-firebase-adminsdk-fbsvc-3dd6575ad9.json"),
  ];

  for (const candidate of candidates) {
    const parsed = tryReadJsonFile(candidate);
    if (parsed) {
      return {
        projectId: parsed.project_id ?? parsed.projectId,
        clientEmail: parsed.client_email ?? parsed.clientEmail,
        privateKey: parsed.private_key ?? parsed.privateKey,
      };
    }
  }

  return null;
};

export const initializeFirebaseAdmin = () => {
  if (firebaseInitialized || admin.apps.length) {
    firebaseInitialized = true;
    return true;
  }

  try {
    const serviceAccount = loadServiceAccount();
    if (!serviceAccount) {
      logger.warn(
        "Firebase Admin SDK not initialized. Missing Firebase service account configuration.",
      );
      return false;
    }

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });

    firebaseInitialized = true;
    logger.info("Firebase Admin SDK initialized");
    logger.info("Firebase env check", {
      hasServiceAccountJson: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON),
      hasServiceAccountPath: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_PATH),
      hasProjectId: Boolean(process.env.FIREBASE_PROJECT_ID),
      hasClientEmail: Boolean(process.env.FIREBASE_CLIENT_EMAIL),
      hasPrivateKey: Boolean(process.env.FIREBASE_PRIVATE_KEY),
    });

    return true;
  } catch (error) {
    logger.error("Failed to initialize Firebase Admin SDK", error);
    return false;
  }
};

export default admin;
