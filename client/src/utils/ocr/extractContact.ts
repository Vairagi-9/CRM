import { createWorker, type Worker } from 'tesseract.js';

export type OcrImageInput = File | Blob | string;

export type ScanSourceImage = {
    id: string;
    file: File;
    preview?: string;
};

export type ExtractedContact = {
    firstName: string;
    lastName: string;
    email: string;
    contactNumber1: string;
    contactNumber2: string;
    contactNumber3: string;
    designation: string;
    companyName: string;
    address: string;
    website: string;
};

// ── Phone helpers ─────────────────────────────────────────────────────────────

const normalizePhone = (phone: string): string => phone.replace(/[^\d+]/g, '');

const isValidPhone = (phone: string | undefined | null): boolean => {
    if (!phone) return false;
    const normalized = normalizePhone(phone);
    const numericPart = normalized.startsWith('+') ? normalized.slice(1) : normalized;
    return numericPart.length >= 10 && numericPart.length <= 15;
};

const extractPhones = (text: string): string[] => {
    const rawMatches = text.match(/\+?\d[\d\s\-().]{7,}/g) || [];

    const scored = rawMatches
        .map((m) => normalizePhone(m))
        .filter(isValidPhone)
        .map((p) => {
            const hasPlus = p.startsWith('+');
            const len = (hasPlus ? p.slice(1) : p).length;
            const score = (hasPlus ? 3 : 0) + (len >= 10 && len <= 12 ? 3 : 1);
            return { value: p, score };
        });

    const bestByValue = new Map<string, number>();
    for (const { value, score } of scored) {
        if ((bestByValue.get(value) ?? -1) < score) bestByValue.set(value, score);
    }

    return Array.from(bestByValue.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([value]) => value);
};

const extractEmails = (text: string): string[] =>
    text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];

// ── Name splitter ─────────────────────────────────────────────────────────────

const splitName = (fullName: string): { firstName: string; lastName: string } => {
    const cleaned = fullName
        .replace(/^(mr\.?|mrs\.?|ms\.?|dr\.?|prof\.?|er\.?|eng\.?|ca\.?|cs\.?|adv\.?)\s*/i, '')
        .trim();

    const parts = cleaned.split(/\s+/);
    if (parts.length === 1) return { firstName: parts[0], lastName: '' };

    // Handle middle initials like "Aditya Y. Gujarathi" → first: Aditya, last: Gujarathi
    if (parts.length === 3 && parts[1].length <= 2) {
        return { firstName: parts[0], lastName: parts[2] };
    }

    return {
        firstName: parts[0],
        lastName: parts.slice(1).join(' '),
    };
};

// ── Regex patterns ────────────────────────────────────────────────────────────

const designationRx = /\b(director|manager|engineer|developer|ceo|cto|cfo|coo|founder|president|vp|head|lead|chief|officer|consultant|analyst|designer|architect|coordinator|executive|supervisor|specialist|associate|intern|partner|md|agm|dgm|gm|avp|svp|evp|senior|junior|assistant|deputy|regional|national|sales|marketing|technical|operations|finance|accounts|procurement|purchase|hr|it|project|product|business|general|managing|representative|advisor|strategist|trainer|instructor|lecturer|professor|scientist|researcher|technician|mechanic|operator|inspector|auditor|planner|administrator|controller|secretary|clerk|staff|renewable|electrical|mechanical|civil|structural|software|hardware|network|cloud|devops|fullstack|frontend|backend|mobile|embedded|quality|testing|qa|support|service|delivery|logistics|supply|chain|legal|compliance|risk|safety|security|brand|content|social|media|pr|communication|relations|customer|success|growth|data|ai|ml|blockchain|iot|erp|sap|oracle|salesforce|crm|scm|ess)\b/i;

const companyRx = /\b(pvt|ltd|llc|inc|corp|company|co\.|enterprise|enterprises|group|solution|solutions|tech|technologies|technology|global|service|services|industry|industries|private|limited|llp|engitech|engineering|systems|software|consulting|consultancy|ventures|holdings|associates|partners|agency|studio|labs|laboratory|works|manufacturing|traders|exports|imports|suppliers|distributors|international|national|infotech|infocomm|telecom|media|digital|creative|innovations|innovation|infrastructure|constructions|developers|builders|realty|finance|fintech|edutech|healthtech|agritech|cleantech|greentech|solartech|energy|power|automation|robotics|analytics|insights|research|foundation|trust|society|welfare|charitable|nonprofit|ngo|federation|association|institute|academy|university|college|hospital|clinic|pharma|chemicals|textiles|garments|apparels|foods|beverages|agro|dairy|poultry|fisheries|mining|metals|minerals|cement|glass|paper|plastics|rubber|paints|coatings|adhesives|lubricants|fuels|petro|petroleum|oil|gas|coal|solar|wind|hydro|nuclear|thermal|electric|electronics|semiconductor|components|instruments|equipment|machinery|tools|hardware|furniture|interiors|decor|fashion|jewellery|watches|optics|sports|fitness|wellness|beauty|cosmetics|retail|wholesale|ecommerce|logistics|courier|transport|travel|hospitality|hotel|resort|restaurant|catering|events|entertainment|gaming|animation|vfx|production|broadcast|publishing|printing|advertising|marketing|branding|pr)\b/i;

const addressRx = /\b(road|rd|street|st|avenue|ave|lane|ln|plot|floor|sector|block|nagar|colony|city|state|pin|zip|near|opp|office|building|tower|house|no\.?|flat|village|taluka|district|tehsil|mandal|ward|zone|phase|area|layout|extension|cross|main|circle|square|park|garden|market|bazaar|chowk|marg|path|way|bypass|highway|station|complex|center|centre|industrial|commercial|residential|society|apartment|wing|unit|suite|room|basement|ground|terrace|penthouse|bungalow|villa|registered|corporate|headquarters|hq|sb|south|north|east|west|sacred|world|wanawadi|hinjewadi|koregaon|kothrud|hadapsar|viman|pimpri|chinchwad|baner|wakad|aundh|pune|mumbai|delhi|bangalore|bengaluru|hyderabad|chennai|kolkata|ahmedabad|surat|jaipur|lucknow|nagpur|indore|bhopal|patna|vadodara|ludhiana|agra|nashik|meerut|rajkot|varanasi|srinagar|aurangabad|dhanbad|amritsar|navi|thane|noida|gurgaon|gurugram|faridabad|ghaziabad|coimbatore|visakhapatnam|madurai|vijayawada|chandigarh|mysore|raipur|ranchi|jabalpur|jodhpur|gwalior|kochi|trivandrum|mangalore|hubli|belgaum|gulbarga|shimla|jammu|dehradun|haridwar|allahabad|prayagraj|kanpur|agra|bareilly|moradabad|aligarh|gorakhpur|firozabad|saharanpur|muzaffarnagar|mathura)\b/i;

const websiteRx = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9-]+\.(com|in|org|net|co\.in|io|info|biz|tech|digital|engg|engineering)[^\s]*)/i;

// ── Parser ────────────────────────────────────────────────────────────────────

const parseOCRText = (text: string): ExtractedContact => {
    const lines = text
        .split('\n')
        .map((l) => l
            .trim()
            .replace(/^[\[\(]\d+[\]\)]\s*/, '')
            .replace(/^[@®©™\*#•·>\|]+\s*/, '')
            .replace(/,?\s*[A-Z]{2,4},?\s*$/, '')
        )
        .filter((l) => l.length > 1)
        .filter((l) => {
            const letters = l.replace(/[^a-zA-Z]/g, '');
            if (letters.length < 2) return false;
            if (letters.length <= 4 && !/[aeiouAEIOU]/.test(letters)) return false;
            return true;
        });

    const phones = extractPhones(text);
    const emails = extractEmails(text);

    let fullName = '', designation = '', companyName = '', website = '';
    const addressParts: string[] = [];

    const phoneLinesSet = new Set<number>();
    const emailLinesSet = new Set<number>();
    const websiteLinesSet = new Set<number>();

    lines.forEach((line, i) => {
        if (phones.some((p) => line.replace(/[^\d]/g, '').includes(p.replace(/\D/g, '')))) phoneLinesSet.add(i);
        if (emails.some((e) => line.toLowerCase().includes(e.toLowerCase()))) emailLinesSet.add(i);
        const webMatch = line.match(websiteRx);
        if (webMatch) {
            if (!website) website = webMatch[0];
            websiteLinesSet.add(i);
        }
    });

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        if (phoneLinesSet.has(i) || emailLinesSet.has(i) || websiteLinesSet.has(i)) continue;
        if (line.length < 2) continue;
        if (/^[^a-zA-Z]+$/.test(line)) continue;

        if (!fullName && !designationRx.test(line) && !companyRx.test(line) && !addressRx.test(line) && line.length < 50) {
            const cleanLine = line.replace(/^['"`]+/, '').trim();
            const isNameLike = /^[A-Z][a-zA-Z.'-]+(\s+[A-Z]?[a-zA-Z.'-]+)+$/.test(cleanLine);
            if (isNameLike) fullName = cleanLine;
        } else if (!designation && designationRx.test(line) && !companyRx.test(line)) {
            designation = line.replace(/^['"`\[]+/, '').trim();
        } else if (!companyName && companyRx.test(line)) {
            companyName = line;
        } else if (addressRx.test(line)) {
            addressParts.push(line);
        } else if (!companyName && !designation && line.length < 60 && i > 0) {
            if (fullName && !designation) designation = line;
            else if (!companyName) companyName = line;
        }
    }

    const { firstName, lastName } = splitName(fullName);

    return {
        firstName,
        lastName,
        email: emails[0] || '',
        contactNumber1: phones[0] || '',
        contactNumber2: phones[1] || '',
        contactNumber3: phones[2] || '',
        designation,
        companyName,
        address: addressParts.join(', '),
        website,
    };
};

// ── Mapper — ExtractedContact → ContactFormValues shape ───────────────────────

export const mapExtractedToContact = (extracted: ExtractedContact) => ({
    first_name: extracted.firstName,
    last_name: extracted.lastName,
    company_name: extracted.companyName,
    designation: extracted.designation,
    address_line_1: extracted.address,
    address_line_2: '',
    city: '',
    state: '',
    postal_code: '',
    emails: extracted.email ? [extracted.email] : [''],
    phone_numbers: [
        extracted.contactNumber1,
        extracted.contactNumber2,
        extracted.contactNumber3,
    ].filter(Boolean),
});

// ── Single image extraction ───────────────────────────────────────────────────

export const extractContactFromImage = async (
    image: OcrImageInput,
    lang: string = 'eng'
): Promise<ExtractedContact> => {
    const worker = await createWorker(lang);
    try {
        const { data: { text } } = await worker.recognize(image);
        return parseOCRText(text);
    } finally {
        await worker.terminate();
    }
};

// ── Multiple images extraction ────────────────────────────────────────────────

export const extractContactsFromImages = async (
    images: ScanSourceImage[],
    lang: string = 'eng',
    concurrency: number = 3
): Promise<ExtractedContact[]> => {
    if (!images.length) return [];

    const poolSize = Math.min(concurrency, images.length);
    const workers: Worker[] = await Promise.all(
        Array.from({ length: poolSize }, () => createWorker(lang))
    );

    try {
        const results: ExtractedContact[] = new Array(images.length);
        let qi = 0;

        const runWorker = async (worker: Worker) => {
            while (qi < images.length) {
                const i = qi++;
                const { data: { text } } = await worker.recognize(images[i].file);
                results[i] = parseOCRText(text);
            }
        };

        await Promise.all(workers.map(runWorker));
        return results;
    } finally {
        await Promise.all(workers.map((w) => w.terminate()));
    }
};