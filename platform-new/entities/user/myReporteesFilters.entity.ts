const myReporteesFiltersEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.numberValidator([
    { name: 'page', query: true, nullable: true, min: 1, message: 'Page must be a positive integer' },
    { name: 'limit', query: true, nullable: true, min: 1, max: 100, message: 'Limit must be between 1 and 100' },
  ], validations);
  ExpressValidator.stringValidator([
    { name: 'search', query: true, nullable: true, minLength: 2, message: 'Search term must be at least 2 characters' },
  ], validations);
  return validations;
};

export default myReporteesFiltersEntity;
