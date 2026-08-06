const listActivitiesEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  
  // Project ID param validation
  ExpressValidator.uuidValidator([
    { name: 'projectId', mandatory: true, message: 'Invalid project ID format', location: 'params',param: true },
  ], validations);
  
  // Query params validation
  ExpressValidator.uuidValidator([
    { name: 'created_by', nullable: true, message: 'Invalid created by user ID format', location: 'query',param: true },
  ], validations);
  
  ExpressValidator.stringValidator([
    { name: 'search', nullable: true, maxLength: 255, message: 'Search term cannot exceed 255 characters', location: 'query',param: true },
    { name: 'sortBy', nullable: true, message: 'Invalid sort field', location: 'query',param: true },
    { name: 'sortOrder', nullable: true, message: 'Sort order must be asc or desc', location: 'query',param: true },
  ], validations);
  
  ExpressValidator.numberValidator([
    { name: 'page', nullable: true, min: 1, message: 'Page must be a positive integer', location: 'query',param: true },
    { name: 'limit', nullable: true, min: 1, max: 100, message: 'Limit must be between 1 and 100', location: 'query',param: true },
  ], validations);
  
  ExpressValidator.fieldExistsValidator([
    { name: 'sortOrder', nullable: true, message: 'Invalid sort order', location: 'query', customValidators: [
      (value: string) => { 
        if (value && !['asc', 'desc'].includes(value)) throw new Error('Sort order must be asc or desc'); 
        return true; 
      },
    ]},
  ], validations);

  return validations;
};

export default listActivitiesEntity;
