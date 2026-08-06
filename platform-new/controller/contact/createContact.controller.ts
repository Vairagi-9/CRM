import { resolveContactTypeInput } from "../../utils/contactType";

const toCreateContactResponse = (contact: any) => {
  const { current_status, ...rest } = contact ?? {};

  return {
    ...rest,
    status: contact?.status ?? current_status ?? null,
  };
};

const createContactController = ({ createContactUsecase, ApiResponseHandler, asyncHandler, logger }: any) => {
  return asyncHandler(async (req: any, res: any) => {
    const user = req.currentUser;
    const contactType = resolveContactTypeInput(req.body);

    logger.info("POST /contacts - create contact request", {
      userId: user.id,
      contactType,
      requestId: res.locals.requestId,
    });

    const contact = await createContactUsecase(
      {
        ...req.body,
        contact_type: contactType,
      },
      user.id,
    );

    logger.info("POST /contacts - contact created", {
      userId: user.id,
      contactType,
      contactId: contact?.id,
      requestId: res.locals.requestId,
    });
    return ApiResponseHandler.created(
      res,
      toCreateContactResponse(contact),
      "Contact created successfully",
    );
  });
};

export default createContactController;
