import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET

function authenticate(req: any, res: any, next: any) {
    const header = req.headers.authorization;

    if(!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({
            status: 'error',
            message: 'token tidak ditemukan'
        })
    }

    const token: string = header.split(' ')[1];

    if(!JWT_SECRET) {
        throw new Error('JWT_SECRET belum dikonfigurasi');
    }

    try {
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch(error) {
        return res.status(401).json({
            status: 'error',
            message: 'token tidak valid atau kadaluarsa'
        })
    }
}

export { authenticate }