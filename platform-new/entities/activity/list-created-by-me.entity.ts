const listCreatedByMeEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  
  // Query params validation
  ExpressValidator.uuidValidator([
    { name: 'project_id', nullable: true, message: 'Invalid project ID format', location: 'query' },
  ], validations);
  
  ExpressValidator.stringValidator([
    { name: 'search', nullable: true, maxLength: 255, message: 'Search term cannot exceed 255 characters', location: 'query' },
    { name: 'sortBy', nullable: true, message: 'Invalid sort field', location: 'query' },
    { name: 'sortOrder', nullable: true, message: 'Sort order must be asc or desc', location: 'query' },
  ], validations);
  
  ExpressValidator.numberValidator([
    { name: 'page', nullable: true, min: 1, message: 'Page must be a positive integer', location: 'query' },
    { name: 'limit', nullable: true, min: 1, max: 100, message: 'Limit must be between 1 and 100', location: 'query' },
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

export default listCreatedByMeEntity;
