export interface ExpressValidatorWrapperFields {
    name: string,
    query?: boolean,
    param?: boolean,
    mandatory?: boolean,
    nullable?: boolean,
    ifCondition?: any,
    ifConditions?: any[],
    minLength?: number,
    maxLength?: number,
    min?: number,
    max?: number,
    lengthAfterDecimal?: number,
    message: string | ((value: unknown, meta: unknown) => string),
    isHTML?: boolean,
    customValidators?: any[]
}
