import jwt from 'jsonwebtoken';

function authenticate(req: any, res: any, next: any) {
    const JWT_SECRET = process.env.JWT_SECRET;
    const headerToken = req.headers['authorization'];

    if(!headerToken || !headerToken.startsWith('Bearer ')) {
        return res.status(401).json({
            status: 'error',
            message: 'authentikasi gagal',
            error: 'token tidak ditemukan'
        })
    }

    const token = headerToken.split(' ')[1];

    if (!JWT_SECRET) {
        throw new Error('JWT_SECRET tidak ditemukan di file .env');
    }

    try {
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch(error) {
        return res.status(401).json({
            status: 'error',
            message: 'authentikasi gagal',
            error: 'token tidak valid atau kadaluarsa'
        })
    }
}

function authorize(role: string) {
    return (req: any, res: any, next: any) => {
        if(req.user.role !== role) {
            return res.status(403).json({
                status: 'error',
                message: 'authorisasi gagal',
                error: 'akses ditolak'
            })
        }
        next();
    }
}

export { authenticate, authorize }
