const prefillInvoiceUsecase = ({
  invoiceModel,
  ensureInvoiceProjectAccess,
  ValidationError,
  DEFAULT_INVOICE_TITLE,
  buildPrefillInvoiceItems,
  lookupGstinDetails,
  resolveInvoiceAmounts,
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

    const requestedGstin = trimString(data.customer_gstin) || trimString(data.gstin);
    const firstInvoiceCustomer =
      await invoiceModel.findFirstInvoiceCustomerDetailsByOrderId(order.id);
    const orderCustomerAddress = buildOrderCustomerAddress(order);

    let customerDetails = {
      gstin: "",
      tradeNam: "",
      adr: "",
    };

    if (requestedGstin) {
      try {
        customerDetails = await lookupGstinDetails(requestedGstin);
      } catch (error) {
        logger.warn("GST lookup failed during invoice prefill", {
          orderId: order.id,
          gstin: requestedGstin,
        });
      }
    }

    const customerName =
      customerDetails.tradeNam ||
      trimString(firstInvoiceCustomer?.customer_name) ||
      trimString(order.company_name) ||
      trimString(data.customer_name);
    const customerGstin =
      customerDetails.gstin ||
      requestedGstin ||
      trimString(firstInvoiceCustomer?.customer_gstin);
    const customerAddress =
      customerDetails.adr ||
      trimString(firstInvoiceCustomer?.customer_address) ||
      orderCustomerAddress ||
      trimString(data.customer_address);
    const items = buildPrefillInvoiceItems(order.items);

    const cgstPercent = Number(order.cgst_percent ?? 0);
    const sgstPercent = Number(order.sgst_percent ?? 0);
    const taxPercent = (order.cgst_percent == null && order.sgst_percent == null)
      ? 18
      : cgstPercent + sgstPercent;
    const advancePercent = 0;
    const amounts = resolveInvoiceAmounts({
      items,
      subtotalAmountInput: undefined,
      taxPercent,
      taxAmountInput: undefined,
      totalAmountInput: undefined,
      advancePercent,
      advanceAmountInput: undefined,
      paidAmount: 0,
    });

    logger.info("Invoice prefill generated successfully", {
      orderId: order.id,
      projectId: order.project_id,
    });

    return {
      project_id: order.project_id,
      project_name: order.project_name,
      order_id: order.id,
      company_id: order.company_id,
      company_name: order.company_name,
      po_number: order.po_number,
      po_date: order.order_date,
      order_total_amount: order.total_order_amount,
      customer_name: customerName,
      customer_gstin: customerGstin,
      customer_address: customerAddress,
      invoice_title: DEFAULT_INVOICE_TITLE,
      gst_lookup_success: !!(customerDetails.tradeNam && customerDetails.gstin),
      payment_terms: "",
      tax_percent: taxPercent,
      cgst_percent: cgstPercent,
      sgst_percent: sgstPercent,
      tax_amount: amounts.taxAmount,
      advance_percent: 0,
      advance_amount: 0,
      subtotal_amount: amounts.subtotalAmount,
      total_amount: amounts.totalAmount,
      items,
    };
  };
};

export default prefillInvoiceUsecase;
