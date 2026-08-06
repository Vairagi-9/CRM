import { ExpressValidatorWrapper } from "../validator/express-validator-wrapper";
import licenceKeyCreateEntityFactory from "./licenceKeyCreate.entity";
import licenceKeyPrefillEntityFactory from "./licenceKeyPrefill.entity";
import warrantyCreateEntityFactory from "./warrantyCreate.entity";
import warrantyPrefillEntityFactory from "./warrantyPrefill.entity";
import itrCreateEntityFactory from "./itrCreate.entity";
import itrPrefillEntityFactory from "./itrPrefill.entity";
import { isEquipmentDetailsArray } from "../../usecase/certificate/warrantyCertificateHelpers";

export const warrantyPrefillEntity =
  warrantyPrefillEntityFactory(ExpressValidatorWrapper);

export const warrantyCreateEntity =
  warrantyCreateEntityFactory(ExpressValidatorWrapper, {
    isEquipmentDetailsArray,
  });

export const licenceKeyPrefillEntity =
  licenceKeyPrefillEntityFactory(ExpressValidatorWrapper);

export const licenceKeyCreateEntity =
  licenceKeyCreateEntityFactory(ExpressValidatorWrapper);

export const itrCreateEntity =
  itrCreateEntityFactory(ExpressValidatorWrapper);

export const itrPrefillEntity =
  itrPrefillEntityFactory(ExpressValidatorWrapper);
