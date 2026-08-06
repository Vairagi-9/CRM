import { ExpressValidatorWrapper } from "../validator/express-validator-wrapper";

import expenseIdEntityFactory from "./expenseId.entity";
import expenseItemIdEntityFactory from "./expenseItemId.entity";
import createExpenseEntityFactory from "./createExpense.entity";
import updateExpenseEntityFactory from "./updateExpense.entity";
import expenseFiltersEntityFactory from "./expenseFilters.entity";
import createExpenseItemEntityFactory from "./createExpenseItem.entity";
import updateExpenseItemEntityFactory from "./updateExpenseItem.entity";
import bulkDeleteExpensesEntityFactory from "./bulkDeleteExpenses.entity";
import approveExpenseItemEntityFactory from "./approveExpenseItem.entity";
import rejectExpenseItemEntityFactory from "./rejectExpenseItem.entity";
import expensePdfEntityFactory from "./expensePdf.entity";

export const expenseIdEntity = expenseIdEntityFactory(ExpressValidatorWrapper);
export const expenseItemIdEntity =
  expenseItemIdEntityFactory(ExpressValidatorWrapper);
export const createExpenseEntity =
  createExpenseEntityFactory(ExpressValidatorWrapper);
export const updateExpenseEntity =
  updateExpenseEntityFactory(ExpressValidatorWrapper);
export const expenseFiltersEntity =
  expenseFiltersEntityFactory(ExpressValidatorWrapper);
export const createExpenseItemEntity =
  createExpenseItemEntityFactory(ExpressValidatorWrapper);
export const updateExpenseItemEntity =
  updateExpenseItemEntityFactory(ExpressValidatorWrapper);
export const bulkDeleteExpensesEntity =
  bulkDeleteExpensesEntityFactory(ExpressValidatorWrapper);
export const approveExpenseItemEntity =
  approveExpenseItemEntityFactory(ExpressValidatorWrapper);
export const rejectExpenseItemEntity =
  rejectExpenseItemEntityFactory(ExpressValidatorWrapper);
export const expensePdfEntity = expensePdfEntityFactory(ExpressValidatorWrapper);
