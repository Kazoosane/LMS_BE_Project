const USERNAME = {
    MIN: 3,
    MAX: 30,
    PATTERN: /^[a-zA-Z][a-zA-Z0-9_ ]*$/,
    RESERVED: new Set([
        "admin", "root", "system", "api", "auth", "login", "register", "null", "undefined"
    ])
} as const;

const EMAIL = {
    MAX: 254,
    LOCAL_MAX: 64,
    PATTERN:  /^[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/,
    TLD_PATTERN: /^[a-zA-Z]{2,63}$/,
} as const;

const PASSWORD = {
    MIN: 8,
    MAX: 128,
    COMMON: new Set([
        "password", "password1", "password123", "12345678", "123456789", "qwerty123", "iloveyou", "admin123", "letmein123", "welcome123"
    ])
} as const;

type Field = "username" | "email" | "password";
const REQIURED_FIELDS: readonly Field[] = ["username", "email", "password"];
const ALLOWED_FIELDS = new Set<string>(REQIURED_FIELDS);

interface Validation {
    field: string;
    message: string
}

function checkUsername(value: string): string[] {
    const errors: string[] = [];
    if(value.length < USERNAME.MIN || value.length > USERNAME.MAX) {
        errors.push(`panjang harus ${USERNAME.MIN}-${USERNAME.MAX} karakter`);
    }
    if(!USERNAME.PATTERN.test(value)) {
        errors.push("harus diawali huruf dan hanya boleh berisi huruf, angka, atau underscore");
    }
    if(value.endsWith('_')) {
        errors.push('tidak boleh diakhiri oleh underscore');
    }
    if(value.includes('__')) {
        errors.push('tidak boleh mengandung dua underscore berurutan');
    }
    if(USERNAME.RESERVED.has(value.toLowerCase())) {
        errors.push('nama pengguna ini tidak tersedia');
    }

    return errors;
}

function checkEmail(value: string): string[] {
    const errors: string[] = [];
    if(value.length > EMAIL.MAX) {
        errors.push(`panjang maksimal ${EMAIL.MAX} karakter`);
    }
    const at = value.lastIndexOf('@');
    if(at <= 0) {
        errors.push('format email tidak valid');
        return errors;
    }
    if(at > EMAIL.LOCAL_MAX) {
        errors.push(`bagian sebelum @ maksimal ${EMAIL.LOCAL_MAX} karakter`);
    }
    if(!EMAIL.PATTERN.test(value)) {
        errors.push('format email tidak valid');
    }
    const tld = value.split('.').pop() ?? '';
    if(!EMAIL.TLD_PATTERN.test(tld)) {
        errors.push('domain email tidak valid');
    }
    return errors;
}

function checkPassword(value: string): string[] {
    const errors: string[] = [];
    if(value.length < PASSWORD.MIN || value.length > PASSWORD.MAX) {
        errors.push(`panjang harus ${PASSWORD.MIN}-${PASSWORD.MAX} karakter`);
    }
    if(/\s/.test(value)) {
        errors.push('tidak boleh mengadung spasi');
    }
    if(!/[a-z]/.test(value)) {
        errors.push('harus mengandung minimal satu huruf kecil');
    }
    if(!/[A-Z]/.test(value)) {
        errors.push('harus mengandung minimal satu huruf besar');
    }
    if(!/[0-9]/.test(value)) {
        errors.push('harus mengandung minimal satu angka')
    }
    if(!/[^a-zA-Z0-9\s]/.test(value)) {
        errors.push('harus mengandung minimal satu simbol');
    }
    /*
    if(/(.)\1{2,}/.test(value)) {
        errors.push('tidak boleh mengandung karakter yang sama berurutan tiga kali atau lebih');
    }
    */
    const lower = value.toLowerCase();
    if(PASSWORD.COMMON.has(lower)) {
        errors.push('password terlalu umum');
    }
    /*
    if(username && lower.includes(username.toLowerCase())) {
        errors.push('tidak boleh mengandung username');
    }
    */
    /*
    const localPart = email.slice(0, email.lastIndexOf('@')).toLowerCase();
    if(localPart.length >= 3 && lower.includes(localPart)) {
        errors.push('tidak boleh mengandung bagian dari email')
    }
    */
    return errors
}

export function validateRegister(header: unknown, body: any) {

    const fail = (errors: Validation[]) => ({
        ok: false,
        errors
    })

    if(header !== 'application/json') {
        return fail([{ field: 'Content-Type', message: 'harus application/json'}])
    }

    const errors: Validation[] = [];

    for(const key of Object.keys(body)) {
        if(!ALLOWED_FIELDS.has(key)) {
            errors.push({field: key, message: 'field tidak diizinkan'})
        }
    }

    const values: Partial<Record<Field, string>> = {}

    for(const field of REQIURED_FIELDS) {
        const raw = body[field];
        if(typeof raw !== 'string') {
            errors.push({field, message: 'harus berupa string'})
            continue
        }
        if(raw.length === 0) {
            errors.push({field, message: 'tidak boleh kosong'});
            continue
        }
        values[field] = raw;
    }

    const { username, email, password } = values;

    if (username !== undefined) {
        errors.push(...checkUsername(username).map((message) => ({ field: "username", message })));
    }
    if (email !== undefined) {
        errors.push(...checkEmail(email).map((message) => ({ field: "email", message })));
    }
    if (password !== undefined) {
        errors.push(...checkPassword(password).map((message) => ({
        field: "password",
        message,
      })),
    )}

    if(errors.length > 0 || !username || !email || !password) {
        return fail(errors);
    }

    return {
        ok: true,
        data: {
            username,
            email: email.toLowerCase(),
            password
        }
    }
}