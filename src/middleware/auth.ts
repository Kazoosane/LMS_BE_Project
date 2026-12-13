const jwt = require('jsonwebtoken');

function authenticate(req: any, res: any, next: any) {
    const header = req.headers.authorization;

    if(!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({
            status: 'error',
            message: 'token tidak ditemukan'
        })
    }

    const token = header.split(' ')[1];

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch(error) {
        return res.status(401).json({
            status: 'error',
            message: 'token tidak valid atau kadaluarsa'
        })
    }
}

module.exports = { authenticate }