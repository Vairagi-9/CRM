const createExpenseItemEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "receipt_url",
        nullable: true,
        maxLength: 2000,
        message: "receipt_url must be at most 2000 characters",
      },
      {
        name: "category",
        nullable: true,
        maxLength: 100,
        message: "category must be at most 100 characters",
      },
    ],
    validations,
  );

  ExpressValidator.dateValidator(
    [
      { name: "expense_date", nullable: true, message: "expense_date must be a valid date" },
      { name: "date", nullable: true, message: "date must be a valid date" },
    ],
    validations,
  );

  ExpressValidator.floatValidator(
    [
      {
        name: "amount",
        nullable: true,
        min: 0.01,
        message: "amount must be greater than 0",
      },
      {
        name: "amount_claimed",
        nullable: true,
        min: 0.01,
        message: "amount_claimed must be greater than 0",
      },
      {
        name: "claimed_amount",
        nullable: true,
        min: 0.01,
        message: "claimed_amount must be greater than 0",
      },
    ],
    validations,
  );

  ExpressValidator.fieldExistsValidator(
    [
      {
        name: "expense_date",
        message: "expense_date or date is required",
        customValidators: [
          (_value: unknown, { req }: any) => {
            const body = req?.body ?? {};
            if (body.expense_date || body.date) return true;
            throw new Error("expense_date or date is required");
          },
        ],
      },
      {
        name: "receipt_url",
        message: "receipt_url (receipt) is required",
        customValidators: [
          (_value: unknown, { req }: any) => {
            const body = req?.body ?? {};
            const candidate =
              body.receipt_url ??
              body.receiptUrl ??
              body.receipt ??
              body.receipt_link ??
              body.receiptLink ??
              body.bill_url ??
              body.billUrl ??
              body.attachment_url ??
              body.attachmentUrl ??
              body.receipt_urls ??
              body.receiptUrls ??
              body.attachments ??
              body.images ??
              body.photos;

            if (Array.isArray(candidate)) {
              const normalized = candidate
                .map((entry) => String(entry ?? "").trim())
                .filter(Boolean);
              if (normalized.length > 0) return true;
            } else {
              const normalized = String(candidate ?? "").trim();
              if (normalized) return true;
            }

            throw new Error("receipt_url (receipt) is required");
          },
        ],
      },
      {
        name: "amount",
        message: "amount/amount_claimed/claimed_amount must be greater than 0",
        customValidators: [
          (_value: unknown, { req }: any) => {
            const body = req?.body ?? {};
            const values = [body.amount, body.amount_claimed, body.claimed_amount]
              .map((entry) => Number(entry))
              .filter((entry) => Number.isFinite(entry));
            if (values.some((entry) => entry > 0)) return true;
            throw new Error("amount/amount_claimed/claimed_amount must be greater than 0");
          },
        ],
      },
    ],
    validations,
  );

  return validations;
};

export default createExpenseItemEntity;
