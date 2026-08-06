import { Router } from "express";
import { authenticate, isAuthorizedAny, validate } from "../middleware";
import {
  createContactFollowUp,
  getFollowUpById,
  listContactFollowUps,
  listMyFollowUps,
} from "../controller/followUp";
import { contactIdEntity } from "../entities/contact";
import {
  createFollowUpEntity,
  followUpFiltersEntity,
  followUpIdEntity,
  myFollowUpsFiltersEntity,
} from "../entities/followUp";

const router = Router();
const FILE_CONTACT_READ_PERMISSIONS = [
  "file-contact:read:own",
  "file-contact:read:all",
  "file-contact:manage",
];
const FILE_CONTACT_UPDATE_PERMISSIONS = [
  "file-contact:update:own",
  "file-contact:update:all",
  "file-contact:manage",
];
const LEAD_READ_PERMISSIONS = [
  "lead:read:all",
  "lead:read:accessible",
  "lead:read:own",
  "lead:read:assigned",
  "lead:manage",
];
const LEAD_UPDATE_PERMISSIONS = [
  "lead:update:all",
  "lead:update:accessible",
  "lead:update:own",
  "lead:manage",
];
const FOLLOW_UP_READ_PERMISSIONS = [
  ...FILE_CONTACT_READ_PERMISSIONS,
  ...LEAD_READ_PERMISSIONS,
];

const withFileContactType = (req: any, _res: any, next: any) => {
  if (req.query && typeof req.query === "object") {
    Object.assign(req.query, { contact_type: "file_contact" });
  }

  if (!req.body || typeof req.body !== "object") {
    req.body = {};
  }

  req.body.contact_type = "file_contact";
  next();
};

const withLeadType = (req: any, _res: any, next: any) => {
  if (req.query && typeof req.query === "object") {
    Object.assign(req.query, { contact_type: "lead" });
  }

  if (!req.body || typeof req.body !== "object") {
    req.body = {};
  }

  req.body.contact_type = "lead";
  next();
};

router.use(authenticate);

router.get(
  "/follow-ups/my",
  isAuthorizedAny(FOLLOW_UP_READ_PERMISSIONS),
  validate(myFollowUpsFiltersEntity),
  listMyFollowUps,
);

router.get(
  "/contacts/:id/follow-ups",
  withFileContactType,
  isAuthorizedAny(FILE_CONTACT_READ_PERMISSIONS),
  validate([...contactIdEntity, ...followUpFiltersEntity]),
  listContactFollowUps,
);

router.get(
  "/leads/:id/follow-ups",
  withLeadType,
  isAuthorizedAny(LEAD_READ_PERMISSIONS),
  validate([...contactIdEntity, ...followUpFiltersEntity]),
  listContactFollowUps,
);

router.post(
  "/contacts/:id/follow-ups",
  withFileContactType,
  isAuthorizedAny(FILE_CONTACT_UPDATE_PERMISSIONS),
  validate([...contactIdEntity, ...createFollowUpEntity]),
  createContactFollowUp,
);

router.post(
  "/leads/:id/follow-ups",
  withLeadType,
  isAuthorizedAny(LEAD_UPDATE_PERMISSIONS),
  validate([...contactIdEntity, ...createFollowUpEntity]),
  createContactFollowUp,
);

router.get(
  "/follow-ups/:id",
  isAuthorizedAny(FOLLOW_UP_READ_PERMISSIONS),
  validate(followUpIdEntity),
  getFollowUpById,
);

export default router;
