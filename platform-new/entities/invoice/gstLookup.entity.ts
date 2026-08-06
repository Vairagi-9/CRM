const gstLookupEntity = (
  ExpressValidator: any,
  { isGstin }: { isGstin: (value?: string | null) => boolean },
) => {
  const validations: any[] = [];

  ExpressValidator.stringValidator(
    [
      {
        name: "gstin",
        mandatory: true,
        message: "Enter a valid GSTIN",
        customValidators: [(value: string) => isGstin(value)],
      },
    ],
    validations,
  );

  return validations;
};

export default gstLookupEntity;
