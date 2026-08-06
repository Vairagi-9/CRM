const announcementIdEntity = (ExpressValidator: any) => {
  const validations: any[] = [];

  ExpressValidator.uuidValidator(
    [
      {
        name: 'announcementId',
        mandatory: true,
        message: 'Invalid announcement ID format',
        location: 'params',
        param: true,
      },
    ],
    validations,
  );

  return validations;
};

export default announcementIdEntity;
