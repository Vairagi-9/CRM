import { ApiResponseHandler } from "../../utils/apiResponse";
import { getPaginationParams } from "../../utils/pagination";
import { asyncHandler } from "../../utils/asyncHandler";
import * as expenseUsecase from "../../usecase/expense";

import createExpenseController from "./createExpense.controller";
import listMyExpensesController from "./listMyExpenses.controller";
import listExpensesController from "./listExpenses.controller";
import getExpenseByIdController from "./getExpenseById.controller";
import getExpensePdfController from "./getExpensePdf.controller";
import updateExpenseController from "./updateExpense.controller";
import deleteExpenseController from "./deleteExpense.controller";
import addExpenseItemController from "./addExpenseItem.controller";
import updateExpenseItemController from "./updateExpenseItem.controller";
import deleteExpenseItemController from "./deleteExpenseItem.controller";
import bulkDeleteExpensesController from "./bulkDeleteExpenses.controller";
import submitExpenseController from "./submitExpense.controller";
import approveExpenseItemController from "./approveExpenseItem.controller";
import rejectExpenseItemController from "./rejectExpenseItem.controller";
// import getExpensePdfController from "./getExpensePdf.controller";

const dependencies = {
  ...expenseUsecase,
  ApiResponseHandler,
  getPaginationParams,
  asyncHandler,
};

export const createExpense = createExpenseController(dependencies);
export const listMyExpenses = listMyExpensesController(dependencies);
export const listExpenses = listExpensesController(dependencies);
export const getExpenseById = getExpenseByIdController(dependencies);
export const getExpensePdf = getExpensePdfController(dependencies);
export const updateExpense = updateExpenseController(dependencies);
export const deleteExpense = deleteExpenseController(dependencies);
export const addExpenseItem = addExpenseItemController(dependencies);
export const updateExpenseItem = updateExpenseItemController(dependencies);
export const deleteExpenseItem = deleteExpenseItemController(dependencies);
export const bulkDeleteExpenses = bulkDeleteExpensesController(dependencies);
export const submitExpense = submitExpenseController(dependencies);
export const approveExpenseItem = approveExpenseItemController(dependencies);
export const rejectExpenseItem = rejectExpenseItemController(dependencies);
// export const getExpensePdf = getExpensePdfController(dependencies);
