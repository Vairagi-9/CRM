export const urlValidation = (value: string) => {
	/* eslint-disable-next-line */
	const urlValidation =
		/^$|^((ftp|http|https):\/\/)?(www\.)?([\w$+!*'(),#%{}|\\^~[\]`<>-]+(\.[\w$+!*'(),#%{}|\\^~[\]`<>-]+)+)(\/[\w$+!*'(),#%{}|\\^~[\]`<>.-]*)*(\?[\w$+!*'(),#%{}|\\^~[\]`<>-]+=[^&=]+(&[\w$+!*'(),#%{}|\\^~[\]`<>-]+=[^&=]+)*)?$/im;
	return urlValidation.test(value);
};

export const restrictSpacesAfterPeriod = (number: number, spaces = 2) => {
	const splitNumber = String(number).split(".");
	if (splitNumber.length > 2) {
		return false;
	}

	if (splitNumber.length === 2 && splitNumber[1]?.length && splitNumber[1]?.length > +spaces) {
		return false;
	}

	return true;
};

export const isIPAddress = (value: string) => {
	const ipV46Regex =
		/(?:^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}$)|(?:^(?:(?:[a-fA-F\d]{1,4}:){7}(?:[a-fA-F\d]{1,4}|:)|(?:[a-fA-F\d]{1,4}:){6}(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}|:[a-fA-F\d]{1,4}|:)|(?:[a-fA-F\d]{1,4}:){5}(?::(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}|(?::[a-fA-F\d]{1,4}){1,2}|:)|(?:[a-fA-F\d]{1,4}:){4}(?:(?::[a-fA-F\d]{1,4}){0,1}:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}|(?::[a-fA-F\d]{1,4}){1,3}|:)|(?:[a-fA-F\d]{1,4}:){3}(?:(?::[a-fA-F\d]{1,4}){0,2}:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}|(?::[a-fA-F\d]{1,4}){1,4}|:)|(?:[a-fA-F\d]{1,4}:){2}(?:(?::[a-fA-F\d]{1,4}){0,3}:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}|(?::[a-fA-F\d]{1,4}){1,5}|:)|(?:[a-fA-F\d]{1,4}:){1}(?:(?::[a-fA-F\d]{1,4}){0,4}:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}|(?::[a-fA-F\d]{1,4}){1,6}|:)|(?::(?:(?::[a-fA-F\d]{1,4}){0,5}:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)(?:\\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]\d|\d)){3}|(?::[a-fA-F\d]{1,4}){1,7}|:)))(?:%[0-9a-zA-Z]{1,})?$)/gm;
	return ipV46Regex.test(value || "");
};


export const validExtensions: Record<string, string[]> = {
	"image/jpeg": ["jpg", "jpeg", "jfif", "pjpeg", "pjp"],
	"image/png": ["png"],
	"image/svg+xml": ["svg"],
	"application/pdf": ["pdf"],
	"application/msword": ["doc"],
	"application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
	"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ["xlsx"],
	"application/vnd.ms-excel": ["xls"],
	"text/csv": ["csv"],
	"application/json": ["json"],
};

/** Valid IANA timezone (e.g. Asia/Kolkata, UTC). Uses Intl to reject invalid values. */
export const isValidTimezone = (value: string): boolean => {
	try {
		new Intl.DateTimeFormat("en-US", { timeZone: value });
		return true;
	} catch {
		return false;
	}
};

/** ISO 4217 currency code: 3 uppercase letters (e.g. INR, USD). */
export const isValidCurrencyCode = (value: string): boolean => {
	return /^[A-Z]{3}$/.test((value || "").trim().toUpperCase());
};

/** Common date format patterns (safe allowlist to avoid invalid tokens). */
const ALLOWED_DATE_FORMATS = [
	"DD/MM/YYYY",
	"MM/DD/YYYY",
	"YYYY-MM-DD",
	"YYYY/MM/DD",
	"DD-MM-YYYY",
	"MM-DD-YYYY",
	"D/M/YYYY",
	"M/D/YYYY",
	"DD.MM.YYYY",
	"MM.DD.YYYY",
	"YYYY.MM.DD",
];

export const isValidDateFormat = (value: string): boolean => {
	const normalized = (value || "").trim();
	return ALLOWED_DATE_FORMATS.includes(normalized);
};

/** Allowed alert_thresholds.generation_deviation (only 15). */
export const ALLOWED_GENERATION_DEVIATION = 15;

/** Allowed alert_thresholds.communication_timeout_minutes. */
export const ALLOWED_COMMUNICATION_TIMEOUT_MINUTES = [5, 10, 15, 30] as const;

export const isValidCommunicationTimeoutMinutes = (value: number): boolean =>
	Number.isInteger(value) && (ALLOWED_COMMUNICATION_TIMEOUT_MINUTES as readonly number[]).includes(value);

/** Power/energy units: only kWh or MW (case-insensitive). */
export const ALLOWED_POWER_UNITS = ["kW", "MW"] as const;
export const ALLOWED_ENERGY_UNITS = ["kWh", "MWh"] as const;

export const isValidPowerUnit = (value: string): boolean => {
	const normalized = (value || "").trim();
	return ALLOWED_POWER_UNITS.some((u) => u.toLowerCase() === normalized.toLowerCase());
};

export const isValidEnergyUnit = (value: string): boolean => {
	const normalized = (value || "").trim();
	return ALLOWED_ENERGY_UNITS.some((u) => u.toLowerCase() === normalized.toLowerCase());
};

/** Temperature units: only celsius or fahrenheit (case-insensitive). */
export const ALLOWED_TEMPERATURE_UNITS = ["celsius", "fahrenheit"] as const;

export const isValidTemperatureUnit = (value: string): boolean => {
	const normalized = (value || "").trim().toLowerCase();
	return (ALLOWED_TEMPERATURE_UNITS as readonly string[]).map((u) => u.toLowerCase()).includes(normalized);
};

export const isValidPhoneNumber = (phone: string): boolean => {
	const normalized = (phone || "").trim().replace(/[\s()-]+/g, "");
	if (!normalized) return false;

	if (!/^\+?\d{7,15}$/.test(normalized)) {
		return false;
	}

	const digitsOnly = normalized.replace(/^\+/, "");
	if (/^(\d)\1{6,}$/.test(digitsOnly)) {
		return false;
	}

	return true;
};
