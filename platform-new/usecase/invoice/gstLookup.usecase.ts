const gstLookupUsecase = ({ lookupGstinDetails, logger }: any) => {
  return async (gstin: string) => {
    const details = await lookupGstinDetails(gstin);
    const lookupSuccess = !!(details.tradeNam && details.gstin);

    if (lookupSuccess) {
      logger.info("GST details fetched successfully", { gstin, customerName: details.tradeNam });
    } else {
      logger.warn("GST lookup returned no data, manual entry required", { gstin });
    }

    return {
      tradeNam: details.tradeNam,
      adr: details.adr,
      lookupSuccess,
    };
  };
};

export default gstLookupUsecase;
