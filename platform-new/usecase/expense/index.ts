import { expenseModel, projectModel } from "../../models";
import { getPaginationMeta } from "../../utils/pagination";
import {
  AuthorizationError,
  NotFoundError,
  ValidationError,
} from "../../utils/errors";
import { logger } from "../../utils/logger";

import createExpenseUsecaseFactory from "./createExpense.usecase";
import listMyExpensesUsecaseFactory from "./listMyExpenses.usecase";
import listExpensesUsecaseFactory from "./listExpenses.usecase";
import getExpenseByIdUsecaseFactory from "./getExpenseById.usecase";
import getExpensePdfUsecaseFactory from "./getExpensePdf.usecase";
import updateExpenseUsecaseFactory from "./updateExpense.usecase";
import deleteExpenseUsecaseFactory from "./deleteExpense.usecase";
import addExpenseItemUsecaseFactory from "./addExpenseItem.usecase";
import updateExpenseItemUsecaseFactory from "./updateExpenseItem.usecase";
import deleteExpenseItemUsecaseFactory from "./deleteExpenseItem.usecase";
import bulkDeleteExpensesUsecaseFactory from "./bulkDeleteExpenses.usecase";
import submitExpenseUsecaseFactory from "./submitExpense.usecase";
import approveExpenseItemUsecaseFactory from "./approveExpenseItem.usecase";
import rejectExpenseItemUsecaseFactory from "./rejectExpenseItem.usecase";
// import getExpensePdfUsecaseFactory from "./getExpensePdf.usecase";
import { generateExpensePdfBuffer } from "./expensePdf";

const shared = {
  expenseModel,
  ValidationError,
  NotFoundError,
  AuthorizationError,
  logger,
};

export const createExpenseUsecase = createExpenseUsecaseFactory(shared);
export const listMyExpensesUsecase = listMyExpensesUsecaseFactory({
  expenseModel,
  getPaginationMeta,
  AuthorizationError,
});
export const listExpensesUsecase = listExpensesUsecaseFactory({
  expenseModel,
  getPaginationMeta,
  AuthorizationError,
});
export const getExpenseByIdUsecase = getExpenseByIdUsecaseFactory(shared);
// export const getExpensePdfUsecase = getExpensePdfUsecaseFactory({
//   getExpenseByIdUsecase,
//   generateExpensePdfBuffer,
//   logger,
// });
export const updateExpenseUsecase = updateExpenseUsecaseFactory(shared);
export const deleteExpenseUsecase = deleteExpenseUsecaseFactory(shared);
export const addExpenseItemUsecase = addExpenseItemUsecaseFactory(shared);
export const updateExpenseItemUsecase = updateExpenseItemUsecaseFactory(shared);
export const deleteExpenseItemUsecase = deleteExpenseItemUsecaseFactory(shared);
export const bulkDeleteExpensesUsecase = bulkDeleteExpensesUsecaseFactory(shared);
export const submitExpenseUsecase = submitExpenseUsecaseFactory(shared);
export const approveExpenseItemUsecase = approveExpenseItemUsecaseFactory(shared);
export const rejectExpenseItemUsecase = rejectExpenseItemUsecaseFactory(shared);
export const getExpensePdfUsecase = getExpensePdfUsecaseFactory({
  getExpenseByIdUsecase,
  projectModel,
  generateExpensePdfBuffer,
  logger,
});
