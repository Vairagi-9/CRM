import { sendManagerNotification } from '../notification';

const updateInvoiceUsecase = ({
  Database,
  invoiceModel,
  projectModel,
  notifyInvoiceProjectUsers,
  getInvoiceByIdUsecase,
  ensureInvoiceProjectAccess,
  userModel,
  sendNotificationsUsecase,
  ValidationError,
  buildInvoicePdfKey,
  buildInvoiceSnapshotKey,
  buildInvoiceSnapshot,
  DEFAULT_INVOICE_TITLE,
  generateInvoicePdfBuffer,
  HKRP_SELLER_DETAILS,
  mergeInvoiceSnapshot,
  normalizeInvoiceItems,
  normalizeInvoiceItemColumns,
  normalizeInvoiceSellerDetails,
  resolveInvoiceAmounts,
  uploadInvoicePdfBuffer,
  uploadInvoiceSnapshot,
  logger,
}: any) => {
  return async (
    id: string,
    data: any,
    userId: string,
    userPermissions: string[],
    userRole: string,
  ) => {
    const existingInvoice = await getInvoiceByIdUsecase(
      id,
      userId,
      userPermissions,
      userRole,
    );

    await ensureInvoiceProjectAccess(
      existingInvoice.project_id,
      userId,
      userPermissions,
      userRole,
      "update",
    );

    const transaction = await Database.beginTransaction();
    let committed = false;

    try {
      await Database.query(
        `SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))`,
        ["invoice_record", id],
        transaction,
      );

      const currentInvoice = await invoiceModel.findById(id, transaction);
      if (!currentInvoice) {
        throw new ValidationError("The invoice you are trying to update could not be found.");
      }

      const order = await invoiceModel.findOrderContext(currentInvoice.order_id);
      if (!order) {
        throw new ValidationError("The order linked to this invoice could not be found.");
      }

      const nextPiNumber = data.pi_number?.trim() ?? currentInvoice.pi_number;

      if (nextPiNumber !== currentInvoice.pi_number) {
        await Database.query(
          `SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))`,
          ["invoice_pi_number", nextPiNumber.toLowerCase()],
          transaction,
        );

        const duplicatePiNumber = await invoiceModel.findByPiNumber(
          nextPiNumber,
          id,
          transaction,
        );
        if (duplicatePiNumber) {
          throw new ValidationError("An invoice with this PI number already exists.");
        }
      }

      const items =
        data.items !== undefined
          ? normalizeInvoiceItems(data.items)
          : normalizeInvoiceItems(currentInvoice.items);
      const itemColumns = normalizeInvoiceItemColumns(
        data.item_columns ?? existingInvoice.item_columns,
        items,
      );

      if (!items.length) {
        throw new ValidationError("Add at least one invoice item before updating the invoice.");
      }

      const nextPiDate = typeof data.pi_date === "string" ? data.pi_date.trim() : "";
      if (!nextPiDate) {
        throw new ValidationError("Invoice date is required.");
      }

      const customerGstin = typeof data.customer_gstin === "string" ? data.customer_gstin.trim() : "";
      if (!customerGstin) {
        throw new ValidationError("GSTIN is required.");
      }

      const taxPercent = Number(data.tax_percent);
      if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) {
        throw new ValidationError("GST% is required and must be between 0 and 100.");
      }

      const advancePercent = Number(data.advance_percent);
      if (!Number.isFinite(advancePercent) || advancePercent < 0 || advancePercent > 100) {
        throw new ValidationError("Advance % is required and must be between 0 and 100.");
      }

      const amounts = resolveInvoiceAmounts({
        items,
        subtotalAmountInput:
          data.subtotal_amount !== undefined
            ? Number(data.subtotal_amount)
            : currentInvoice.subtotal_amount,
        taxPercent,
        taxAmountInput:
          data.tax_amount !== undefined
            ? Number(data.tax_amount)
            : currentInvoice.tax_amount,
        totalAmountInput:
          data.total_amount !== undefined
            ? Number(data.total_amount)
            : currentInvoice.total_amount,
        advancePercent,
        advanceAmountInput:
          data.advance_amount !== undefined
            ? Number(data.advance_amount)
            : currentInvoice.advance_amount,
        paidAmount: Number(currentInvoice.paid_amount ?? 0),
      });

      if (amounts.advanceAmount > amounts.totalAmount) {
        throw new ValidationError(
          "Advance amount cannot exceed the invoice total amount.",
        );
      }

      if (currentInvoice.paid_amount > amounts.totalAmount) {
        throw new ValidationError(
          "Invoice total cannot be less than the amount already received.",
        );
      }

      const sellerDetails = normalizeInvoiceSellerDetails(
        data.seller_details,
        existingInvoice.seller_details ?? HKRP_SELLER_DETAILS,
      );
      const poNumber =
        data.po_number !== undefined
          ? data.po_number?.trim() || null
          : existingInvoice.po_number ?? null;
      const poDate =
        data.po_date !== undefined
          ? data.po_date || null
          : existingInvoice.po_date ?? null;
      const invoiceTitle =
        data.invoice_title !== undefined
          ? data.invoice_title?.trim() || DEFAULT_INVOICE_TITLE
          : existingInvoice.invoice_title ?? DEFAULT_INVOICE_TITLE;
      const currentPaidAmount = amounts.advanceAmount;
      const orderTotalAmount = Number(order.total_order_amount ?? 0);
      const normalizedInvoiceTotal = Number(amounts.totalAmount.toFixed(2));
      const normalizedOrderTotal = Number(orderTotalAmount.toFixed(2));
      const storedInvoiceTotal = Number(Number(currentInvoice.total_amount ?? 0).toFixed(2));
      const isAmountBeingChanged =
        data.total_amount !== undefined ||
        data.tax_percent !== undefined ||
        data.tax_amount !== undefined ||
        data.subtotal_amount !== undefined;
      const effectiveInvoiceTotal = isAmountBeingChanged ? normalizedInvoiceTotal : storedInvoiceTotal;
      const isAdvanceAmountProvided = data.advance_amount !== undefined;
      const expectedAdvanceAmount = Number(
        ((amounts.totalAmount * advancePercent) / 100).toFixed(2),
      );

      if (
        isAdvanceAmountProvided &&
        Math.abs(amounts.advanceAmount - expectedAdvanceAmount) > 0.01
      ) {
        throw new ValidationError(
          "Advance amount must match the invoice total amount and advance percentage.",
        );
      }

      await Database.query(
        `SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))`,
        ["invoice_order_progress", currentInvoice.order_id],
        transaction,
      );

      const previousPaidAmount = await invoiceModel.getOrderPaidAmountTotal(
        currentInvoice.order_id,
        id,
        transaction,
      );
      const cumulativePaidAmount = Number(
        (previousPaidAmount + currentPaidAmount).toFixed(2),
      );

      if (orderTotalAmount > 0 && effectiveInvoiceTotal !== normalizedOrderTotal) {
        throw new ValidationError(
          "Invoice total amount must exactly match the selected order total amount.",
        );
      }

      if (orderTotalAmount > 0 && cumulativePaidAmount > normalizedOrderTotal) {
        throw new ValidationError(
          "Cumulative advance amount across invoices cannot exceed the selected order total amount.",
        );
      }

      const dueAmount = Number(
        Math.max(amounts.totalAmount - previousPaidAmount - currentPaidAmount, 0).toFixed(2),
      );

      const updatedInvoice = await invoiceModel.update(
        id,
        {
          project_id: data.project_id,
          company_id: data.company_id,
          pi_number: nextPiNumber,
          pi_date: nextPiDate,
          sales_person_id: data.sales_person_id,
          po_number: poNumber,
          po_date: poDate,
          invoice_title: invoiceTitle,
          seller_details: sellerDetails,
          customer_name: data.customer_name?.trim(),
          customer_gstin: customerGstin,
          customer_address: data.customer_address?.trim(),
          payment_terms: data.payment_terms?.trim(),
          tax_percent: taxPercent,
          tax_amount: amounts.taxAmount,
          total_amount: amounts.totalAmount,
          subtotal_amount: amounts.subtotalAmount,
          advance_percent: advancePercent,
          advance_amount: amounts.advanceAmount,
          paid_amount: currentPaidAmount,
          due_amount: dueAmount,
          item_columns: itemColumns,
          items,
          status: data.status,
        },
        transaction,
      );

      if (!updatedInvoice) {
        throw new ValidationError(
          "The invoice could not be updated. Please review the invoice details and try again.",
        );
      }

      const snapshot = buildInvoiceSnapshot({
        sellerDetails,
        poNumber,
        poDate,
        invoiceTitle,
        itemColumns,
      });
      const printableInvoice = mergeInvoiceSnapshot(
        updatedInvoice,
        snapshot,
        HKRP_SELLER_DETAILS,
      );
      await Database.commitTransaction(transaction);
      committed = true;

      try {
        await uploadInvoiceSnapshot(
          buildInvoiceSnapshotKey(updatedInvoice.id),
          snapshot,
        );
        const pdfBuffer = await generateInvoicePdfBuffer(
          printableInvoice,
          sellerDetails,
        );
        await uploadInvoicePdfBuffer(
          buildInvoicePdfKey(updatedInvoice.id),
          pdfBuffer,
        );
      } catch (s3Error: any) {
        logger.warn("Invoice updated but S3 upload failed", {
          invoiceId: id,
          error: s3Error?.message,
        });
      }

      logger.info("Invoice updated successfully", {
        invoiceId: id,
        salesPersonId:
          data.sales_person_id !== undefined
            ? data.sales_person_id
            : currentInvoice.sales_person_id ?? null,
        userId,
      });

      try {
        const project = await projectModel.findById(updatedInvoice.project_id);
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
            title: "Invoice Updated",
            body: `${actorName} updated invoice ${updatedInvoice.pi_number} for project ${project.name}.`,
            data: {
              type: "invoice_updated",
              invoiceId: updatedInvoice.id,
              projectId: project.id,
            },
            excludeUserId: userId,
          });

          // Notify the updater's manager about the invoice change
          await sendManagerNotification({
            actorUserId: userId,
            userModel,
            sendNotificationsUsecase,
            title: 'Invoice Updated (Team)',
            body: `{actorName} updated invoice ${updatedInvoice.pi_number} for project "${project.name}".`,
            data: {
              type: 'invoice_updated',
              invoiceId: updatedInvoice.id,
              projectId: project.id,
              managerNotification: true,
            },
            existingRecipientIds: [project.created_by, ...projectAssignedIds].filter(Boolean),
            logger,
          });
        }
      } catch (notificationError: any) {
        logger.warn("Invoice updated but notification dispatch failed", {
          invoiceId: id,
          error: notificationError?.message,
        });
      }

      return {
        ...printableInvoice,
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

export default updateInvoiceUsecase;
