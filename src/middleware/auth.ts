import jwt from 'jsonwebtoken';

function authenticate(req: any, res: any, next: any) {
    const JWT_SECRET = process.env.JWT_SECRET;
    const token = req.cookies?.token;
    const header = req.headers.authorization;

    if(!token || !header) {
        return res.status(401).json({
            status: 'error',
            message: 'token tidak ditemukan'
        })
    }

    const tokenHeader = header.split(' ')[1];

    if (token !== tokenHeader) {
        return res.status(401).json({
            status: 'error',
            message: 'token tidak valid'
        })
    }

    if (!JWT_SECRET) {
        throw new Error('JWT_SECRET tidak ditemukan di file .env');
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
