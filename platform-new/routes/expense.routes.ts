import { Router } from "express";
import { authenticate, isAuthorizedAny, validate } from "../middleware";
import {
  addExpenseItem,
  approveExpenseItem,
  bulkDeleteExpenses,
  createExpense,
  deleteExpense,
  deleteExpenseItem,
  getExpenseById,
  getExpensePdf,
  listExpenses,
  listMyExpenses,
  rejectExpenseItem,
  submitExpense,
  updateExpense,
  updateExpenseItem,
} from "../controller/expense";
import {
  approveExpenseItemEntity,
  bulkDeleteExpensesEntity,
  createExpenseEntity,
  createExpenseItemEntity,
  expensePdfEntity,
  expenseFiltersEntity,
  expenseIdEntity,
  expenseItemIdEntity,
  rejectExpenseItemEntity,
  updateExpenseEntity,
  updateExpenseItemEntity,
} from "../entities/expense";

const router = Router();

router.use(authenticate);

const EXPENSE_READ_ALL = [
  "expense:read:all",
  "expense:manage",
  "expense:review",
  "expense:approve",
];
const EXPENSE_READ_OWN = [
  "expense:read:own",
];
const EXPENSE_CREATE = [
  "expense:create",
  "expense:manage",
];
const EXPENSE_UPDATE_OWN = [
  "expense:update:own",
  "expense:manage",
];
const EXPENSE_UPDATE_ALL = [
  "expense:update:all",
  "expense:review",
  "expense:approve",  
  "expense:manage",
];
const EXPENSE_APPROVE = [
  "expense:approve",
  "expense:manage",
];
const EXPENSE_DELETE_ALL = [
  "expense:delete:all",
  "expense:manage",
];
const EXPENSE_DELETE_OWN = ["expense:delete:own", "expense:manage"];

router.get(
  "/myExpenses",
  isAuthorizedAny([...EXPENSE_READ_OWN, ...EXPENSE_READ_ALL]),
  validate(expenseFiltersEntity),
  listMyExpenses,
);
router.get(
  "/allExpenses",
  isAuthorizedAny([...EXPENSE_READ_OWN, ...EXPENSE_READ_ALL]),
  validate(expenseFiltersEntity),
  listExpenses,
);
router.post(
  "/createExpense",
  isAuthorizedAny(EXPENSE_CREATE),
  validate(createExpenseEntity),
  createExpense,
);
router.get(
  "/getExpense/:id/pdf",
  isAuthorizedAny([...EXPENSE_READ_OWN, ...EXPENSE_READ_ALL]),
  validate(expenseIdEntity),
  getExpensePdf,
);
router.get(
  "/getExpensePdf/:id",
  isAuthorizedAny([...EXPENSE_READ_OWN, ...EXPENSE_READ_ALL]),
  validate(expenseIdEntity),
  getExpensePdf,
);
router.post(
  "/getExpensePdf/:id",
  isAuthorizedAny([...EXPENSE_READ_OWN, ...EXPENSE_READ_ALL]),
  validate([...expenseIdEntity, ...expensePdfEntity]),
  getExpensePdf,
);
router.get(
  "/getExpense/:id",
  isAuthorizedAny([...EXPENSE_READ_OWN, ...EXPENSE_READ_ALL]),
  validate(expenseIdEntity),
  getExpenseById,
);
router.patch(
  "/updateExpense/:id",
  isAuthorizedAny([...EXPENSE_UPDATE_OWN, ...EXPENSE_UPDATE_ALL]),
  validate([...expenseIdEntity, ...updateExpenseEntity]),
  updateExpense,
);
router.delete(
  "/deleteExpense/:id",
  isAuthorizedAny([...EXPENSE_DELETE_OWN, ...EXPENSE_DELETE_ALL]),
  validate(expenseIdEntity),
  deleteExpense,
);
router.post(
  "/submitExpense/:id",
  isAuthorizedAny([...EXPENSE_UPDATE_OWN, ...EXPENSE_UPDATE_ALL]),
  validate(expenseIdEntity),
  submitExpense,
);
router.post(
  "/bulkDeleteExpenses",  
  isAuthorizedAny(EXPENSE_DELETE_ALL),
  validate(bulkDeleteExpensesEntity),
  bulkDeleteExpenses,
);

router.post(
  "/addExpenseItem/:id",
  isAuthorizedAny([...EXPENSE_UPDATE_OWN, ...EXPENSE_UPDATE_ALL]),
  validate([...expenseIdEntity, ...createExpenseItemEntity]),
  addExpenseItem,
);
router.patch(
  "/updateExpenseItem/:id/:itemId",
  isAuthorizedAny([...EXPENSE_UPDATE_OWN, ...EXPENSE_UPDATE_ALL]),
  validate([
    ...expenseIdEntity,
    ...expenseItemIdEntity,
    ...updateExpenseItemEntity,
  ]),
  updateExpenseItem,
);
router.delete(
  "/deleteExpenseItem/:id/:itemId",
  isAuthorizedAny([...EXPENSE_DELETE_OWN, ...EXPENSE_DELETE_ALL]),
  validate([...expenseIdEntity, ...expenseItemIdEntity]),
  deleteExpenseItem,
);
router.post(
  "/approveExpenseItem/:id/:itemId",
  isAuthorizedAny(EXPENSE_APPROVE),
  validate([...expenseIdEntity, ...expenseItemIdEntity, ...approveExpenseItemEntity]),
  approveExpenseItem,
);
router.post(
  "/rejectExpenseItem/:id/:itemId",
  isAuthorizedAny(EXPENSE_APPROVE),
  validate([...expenseIdEntity, ...expenseItemIdEntity, ...rejectExpenseItemEntity]),
  rejectExpenseItem,
);

export default router;
