const getActivityStatisticsEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  
  ExpressValidator.uuidValidator([
    { name: 'projectId', nullable: true, message: 'Invalid project ID format', location: 'query' },
  ], validations);
  
  ExpressValidator.stringValidator([
    { name: 'dateFrom', nullable: true, message: 'Invalid date format', location: 'query' },
    { name: 'dateTo', nullable: true, message: 'Invalid date format', location: 'query' },
    { name: 'groupBy', nullable: true, message: 'Invalid groupBy value', location: 'query' },
  ], validations);

  return validations;
};

export default getActivityStatisticsEntity;
