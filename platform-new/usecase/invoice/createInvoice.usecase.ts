import { sendManagerNotification } from '../notification';

const createInvoiceUsecase = ({
  invoiceModel,
  projectModel,
  notifyInvoiceProjectUsers,
  ensureInvoiceProjectAccess,
  Database,
  userModel,
  sendNotificationsUsecase,
  ValidationError,
  buildInvoicePdfKey,
  buildInvoiceSnapshotKey,
  buildInvoiceSnapshot,
  DEFAULT_INVOICE_TITLE,
  HKRP_SELLER_DETAILS,
  generateInvoicePdfBuffer,
  mergeInvoiceSnapshot,
  normalizeInvoiceItems,
  normalizeInvoiceItemColumns,
  normalizeInvoiceSellerDetails,
  resolveInvoiceAmounts,
  uploadInvoicePdfBuffer,
  uploadInvoiceSnapshot,
  logger,
}: any) => {
  const trimString = (value: unknown) =>
    typeof value === "string" ? value.trim() : "";

  const buildOrderCustomerAddress = (order: any) =>
    [
      order.company_address_line_1,
      order.company_address_line_2,
      order.company_city,
      order.company_state,
      order.company_pin_code,
    ]
      .map(trimString)
      .filter(Boolean)
      .join(", ");

  return async (
    data: any,
    userId: string,
    userPermissions: string[],
    userRole: string,
  ) => {
    const order = await invoiceModel.findOrderContext(data.order_id);

    if (!order) {
      throw new ValidationError("The selected order could not be found.");
    }

    if (order.project_id !== data.project_id) {
      throw new ValidationError(
        "The selected order does not belong to the selected project.",
      );
    }

    if (!order.company_id) {
      throw new ValidationError("The selected order is not linked to a company.");
    }

    if (!order.items.length) {
      throw new ValidationError("The selected order does not contain any items.");
    }

    await ensureInvoiceProjectAccess(
      order.project_id,
      userId,
      userPermissions,
      userRole,
      "create",
    );

    const existingPiNumber = await invoiceModel.findByPiNumber(data.pi_number);
    if (existingPiNumber) {
      throw new ValidationError("An invoice with this PI number already exists.");
    }

    const items = normalizeInvoiceItems(data.items);
    if (!items.length) {
      throw new ValidationError("Add at least one invoice item before creating the invoice.");
    }

    const itemColumns = normalizeInvoiceItemColumns(data.item_columns, items);

    const normalizedPiNumber = data.pi_number.trim();
    const piDate = typeof data.pi_date === "string" ? data.pi_date.trim() : "";
    if (!piDate) {
      throw new ValidationError("Invoice date is required.");
    }

    const firstInvoiceCustomer =
      await invoiceModel.findFirstInvoiceCustomerDetailsByOrderId(order.id);
    const customerName =
      trimString(data.customer_name) ||
      trimString(firstInvoiceCustomer?.customer_name) ||
      trimString(order.company_name);
    const customerGstin =
      trimString(data.customer_gstin) ||
      trimString(firstInvoiceCustomer?.customer_gstin);
    const customerAddress =
      trimString(data.customer_address) ||
      trimString(firstInvoiceCustomer?.customer_address) ||
      buildOrderCustomerAddress(order);

    if (!customerName) {
      throw new ValidationError("Customer name is required.");
    }

    if (!customerGstin) {
      throw new ValidationError("GSTIN is required.");
    }

    if (!customerAddress) {
      throw new ValidationError("Customer address is required.");
    }

    const taxPercent = Number(data.tax_percent);
    if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) {
      throw new ValidationError("GST% is required and must be between 0 and 100.");
    }

    const advancePercent = Number(data.advance_percent);
    if (!Number.isFinite(advancePercent) || advancePercent <= 0 || advancePercent > 100) {
      throw new ValidationError("Advance % is required and must be greater than 0 and at most 100.");
    }
    const amounts = resolveInvoiceAmounts({
      items,
      subtotalAmountInput:
        data.subtotal_amount !== undefined
          ? Number(data.subtotal_amount)
          : undefined,
      taxPercent,
      taxAmountInput:
        data.tax_amount !== undefined ? Number(data.tax_amount) : undefined,
      totalAmountInput: Number(data.total_amount),
      advancePercent,
      advanceAmountInput:
        data.advance_amount !== undefined
          ? Number(data.advance_amount)
          : undefined,
      paidAmount: 0,
    });
    const sellerDetails = normalizeInvoiceSellerDetails(
      data.seller_details,
      HKRP_SELLER_DETAILS,
    );
    const poNumber =
      data.po_number !== undefined
        ? data.po_number?.trim() || null
        : order.po_number || null;
    const poDate = data.po_date ?? order.order_date ?? null;
    const invoiceTitle =
      data.invoice_title?.trim() || DEFAULT_INVOICE_TITLE;
    const currentPaidAmount = amounts.advanceAmount;
    const orderTotalAmount = Number(order.total_order_amount ?? 0);
    const normalizedInvoiceTotal = Number(amounts.totalAmount.toFixed(2));
    const normalizedOrderTotal = Number(orderTotalAmount.toFixed(2));
    const isAdvanceAmountProvided = data.advance_amount !== undefined;
    const expectedAdvanceAmount = Number(
      ((amounts.totalAmount * advancePercent) / 100).toFixed(2),
    );

    if (currentPaidAmount > amounts.totalAmount) {
      throw new ValidationError(
        "Advance amount cannot exceed the invoice total amount.",
      );
    }

    if (
      isAdvanceAmountProvided &&
      Math.abs(amounts.advanceAmount - expectedAdvanceAmount) > 0.01
    ) {
      throw new ValidationError(
        "Advance amount must match the invoice total amount and advance percentage.",
      );
    }

    if (orderTotalAmount > 0 && normalizedInvoiceTotal !== normalizedOrderTotal) {
      throw new ValidationError(
        "Invoice total amount must exactly match the selected order total amount.",
      );
    }

    const transaction = await Database.beginTransaction();
    let committed = false;

    try {
      await Database.query(
        `SELECT
           pg_advisory_xact_lock(hashtext($1), hashtext($2)),
           pg_advisory_xact_lock(hashtext($3), hashtext($4))`,
        [
          "invoice_order_progress",
          order.id,
          "invoice_pi_number",
          normalizedPiNumber.toLowerCase(),
        ],
        transaction,
      );

      const lockedPiNumber = await invoiceModel.findByPiNumber(
        normalizedPiNumber,
        undefined,
        transaction,
      );
      if (lockedPiNumber) {
        throw new ValidationError("An invoice with this PI number already exists.");
      }

      const previousPaidAmount = await invoiceModel.getOrderPaidAmountTotal(
        order.id,
        undefined,
        transaction,
      );
      const cumulativePaidAmount = Number(
        (previousPaidAmount + currentPaidAmount).toFixed(2),
      );

      if (orderTotalAmount > 0 && cumulativePaidAmount > normalizedOrderTotal) {
        throw new ValidationError(
          "Cumulative advance amount across invoices cannot exceed the selected order total amount.",
        );
      }

      const dueAmount = Number(
        Math.max(amounts.totalAmount - previousPaidAmount - currentPaidAmount, 0).toFixed(2),
      );

      const invoice = await invoiceModel.create(
        {
          company_id: order.company_id,
          project_id: order.project_id,
          order_id: order.id,
          sales_person_id: data.sales_person_id ?? null,
          pi_number: normalizedPiNumber,
          pi_date: piDate,
          po_number: poNumber,
          po_date: poDate,
          invoice_title: invoiceTitle,
          seller_details: sellerDetails,
          customer_name: customerName,
          customer_gstin: customerGstin,
          customer_address: customerAddress,
          payment_terms: data.payment_terms.trim(),
          subtotal_amount: amounts.subtotalAmount,
          tax_percent: taxPercent,
          tax_amount: amounts.taxAmount,
          total_amount: amounts.totalAmount,
          advance_percent: advancePercent,
          advance_amount: amounts.advanceAmount,
          paid_amount: currentPaidAmount,
          due_amount: dueAmount,
          item_columns: itemColumns,
          items,
          status: data.status,
          created_by: userId,
        },
        transaction,
      );

      if (!invoice) {
        throw new ValidationError(
          "The invoice could not be created. Please review the invoice details and try again.",
        );
      }

      await Database.commitTransaction(transaction);
      committed = true;

      // S3 uploads are best-effort — invoice is already saved
      try {
        const snapshot = buildInvoiceSnapshot({
          sellerDetails,
          poNumber,
          poDate,
          invoiceTitle,
          itemColumns,
        });
        await uploadInvoiceSnapshot(
          buildInvoiceSnapshotKey(invoice.id),
          snapshot,
        );
        const printableInvoice = mergeInvoiceSnapshot(
          invoice,
          snapshot,
          HKRP_SELLER_DETAILS,
        );
        const pdfBuffer = await generateInvoicePdfBuffer(
          printableInvoice,
          sellerDetails,
        );
        await uploadInvoicePdfBuffer(buildInvoicePdfKey(invoice.id), pdfBuffer);
      } catch (s3Error: any) {
        logger.warn("Invoice created but S3 upload failed", {
          invoiceId: invoice.id,
          error: s3Error?.message,
        });
      }

      logger.info("Invoice created successfully", {
        invoiceId: invoice.id,
        orderId: order.id,
        projectId: order.project_id,
        salesPersonId: data.sales_person_id ?? null,
        userId,
      });

      try {
        const project = await projectModel.findById(order.project_id);
        if (project) {
          const projectAssignedIds = Array.isArray(project.assigned_to)
            ? project.assigned_to.map((u: any) => u?.id).filter(Boolean)
            : [];

          // Resolve actor name so team members (including managers assigned to the project)
          // always see who made the change, regardless of which notification path they receive.
          const actor = await userModel.getUserById(userId).catch(() => null);
          const actorName: string =
            actor?.fullName?.trim() ||
            [actor?.firstName, actor?.lastName].filter(Boolean).join(' ').trim() ||
            actor?.email ||
            'A team member';

          await notifyInvoiceProjectUsers({
            project,
            sendNotificationsUsecase,
            title: "Invoice Created",
            body: `${actorName} created invoice ${invoice.pi_number} for project ${project.name}.`,
            data: {
              type: "invoice_created",
              invoiceId: invoice.id,
              projectId: project.id,
            },
            excludeUserId: userId,
          });

          // Notify the creator's manager about the new invoice
          await sendManagerNotification({
            actorUserId: userId,
            userModel,
            sendNotificationsUsecase,
            title: 'Invoice Created (Team)',
            body: `{actorName} created invoice ${invoice.pi_number} for project "${project.name}".`,
            data: {
              type: 'invoice_created',
              invoiceId: invoice.id,
              projectId: project.id,
              managerNotification: true,
            },
            existingRecipientIds: [project.created_by, ...projectAssignedIds].filter(Boolean),
            logger,
          });
        }
      } catch (notificationError: any) {
        logger.warn("Invoice created but notification dispatch failed", {
          invoiceId: invoice.id,
          error: notificationError?.message,
        });
      }

      const snapshot = buildInvoiceSnapshot({
        sellerDetails,
        poNumber,
        poDate,
        invoiceTitle,
        itemColumns,
      });

      return {
        ...mergeInvoiceSnapshot(
          invoice,
          snapshot,
          HKRP_SELLER_DETAILS,
        ),
        computed_subtotal_amount: amounts.computedSubtotalAmount,
        warnings: amounts.warnings,
      };
    } catch (error) {
      if (!committed) {
        await Database.rollbackTransaction(transaction);
      }
      throw error;
    }
  };
};

export default createInvoiceUsecase;
