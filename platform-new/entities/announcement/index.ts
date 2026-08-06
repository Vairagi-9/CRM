import { ExpressValidatorWrapper } from '../validator/express-validator-wrapper';
import createAnnouncementEntityFactory from './createAnnouncement.entity';
import announcementFiltersEntityFactory from './announcementFilters.entity';
import announcementIdEntityFactory from './announcementId.entity';
import updateAnnouncementEntityFactory from './updateAnnouncement.entity';

const ExpressValidator = ExpressValidatorWrapper;

export const createAnnouncementEntity = createAnnouncementEntityFactory(ExpressValidator);
export const announcementFiltersEntity = announcementFiltersEntityFactory(ExpressValidator);
export const announcementIdEntity = announcementIdEntityFactory(ExpressValidator);
export const updateAnnouncementEntity = updateAnnouncementEntityFactory(ExpressValidator);
