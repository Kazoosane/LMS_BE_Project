import jwt from 'jsonwebtoken'

function authenticate(req: any, res: any, next: any) {
    const JWT_SECRET = process.env.JWT_SECRET;
    
    if (!JWT_SECRET) {
        throw new Error('JWT_SECRET tidak ditemukan di file .env');
    }

    const header = req.headers.authorization;

    if(!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({
            status: 'error',
            message: 'token tidak ditemukan'
        })
    }

    const token: string = header.split(' ')[1];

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