import { ExpressValidatorWrapper } from '../validator/express-validator-wrapper';
import createActivityEntityFactory from './create-activity.entity';
import deleteActivityEntityFactory from './delete-activity.entity';
import listActivitiesEntityFactory from './list-activities.entity';
import listCreatedByMeEntityFactory from './list-created-by-me.entity';
import updateActivityEntityFactory from './update-activity.entity';
import getActivityStatisticsEntityFactory from './get-activity-statistics.entity';
import getActivityByIdEntityFactory from './get-activity-by-id.entity';



const ExpressValidator = ExpressValidatorWrapper;

export const createActivityEntity = createActivityEntityFactory(ExpressValidator);
export const deleteActivityEntity = deleteActivityEntityFactory(ExpressValidator);
export const listActivitiesEntity = listActivitiesEntityFactory(ExpressValidator);
export const listCreatedByMeEntity = listCreatedByMeEntityFactory(ExpressValidator);
export const updateActivityEntity = updateActivityEntityFactory(ExpressValidator);
export const getActivityStatisticsEntity = getActivityStatisticsEntityFactory(ExpressValidator);
export const getActivityByIdEntity = getActivityByIdEntityFactory(ExpressValidator);
