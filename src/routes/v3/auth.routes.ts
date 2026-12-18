import { Router } from 'express';
import type { Request, Response} from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../../config/database.js';

const router = Router();

router.post('/register', async(req: Request, res: Response) => {
    try {
        const { username, email, password } = req.body;

        if(!username || !email || !password) {
            res.status(400).json({
                status: 'error',
                message: 'validation error',
                error: 'username, email, and password are required'
            })
            return;
        }

        if(typeof password !== 'string' || password.length < 8) {
            res.status(400).json({
                status: 'error',
                message: 'validation error',
                error: 'password must be at least 8 characters'
            })
            return;
        }

        if(typeof email !== 'string' || typeof username !== 'string') {
            res.status(400).json({
                status: 'error',
                message: 'validation error',
                error: 'invalid input'
            })
            return;
        }

        const existingUser = await pool.query("SELECT id FROM users WHERE email=$1", [email.toLowerCase().trim()]);

        if(existingUser.rows.length > 0) {
            res.status(409).json({
                status: 'error',
                message: 'email already registered'
            })
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const result = await pool.query(`INSERT INTO users (username, email, password_hash, role) VALUES($1, $2, $3, $4) RETURNING id, username, email, role`,
            [username.trim(), email.toLocaleLowerCase().trim(), hashedPassword, 'user']
        )

        res.status(201).json({
            status: 'success',
            message: 'registration successful',
            data: result.rows[0]
        })
    } catch(error) {
        console.error(error);
        res.status(500).json({
            status: 'error',
            message: 'internal server error',
        })
    }
})

router.post('/login', async(req: Request, res: Response) => {
    try {
        const { username, email, password } = req.body;

        if(
            typeof username !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            res.status(400).json({
                status: 'error',
                message: 'validation error',
                error: 'username, email, and password are required'
            })
            return;
        }

        const result = await pool.query(`
            SELECT id, username, email, password_hash, role
            FROM users
            WHERE email=$1`,
            [email.toLowerCase().trim()]
        )

        if(result.rows.length === 0) {
            res.status(400).json({
                status: 'error',
                message: 'validation error',
                error: 'invalid username, email or password'
            })
            return
        }

        const user = result.rows[0];

        const passwordMatch = await bcrypt.compare(password, user.password_hash);

        if(!passwordMatch) {
            res.status(401).json({
                status: 'error',
                message: 'valiation error',
                error: 'invalid username, email or password'
            })
            return;
        }

        const secret = process.env.JWT_SECRET;

        if(!secret) {
            throw new Error('JWT_SECRET is not configured');
        }

        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.role
            },
            secret,
            {
                expiresIn: (process.env.JWT_EXPIRES_IN || '15m') as jwt.SignOptions['expiresIn']
            }
        )

        res.status(200).json({
            status: 'success',
            message: 'login successful',
            data: {
                user: {
                    id: user.id,
                    name: user.username,
                    email: user.email,
                    role: user.role
                },
                token
            }
        })
    } catch(error) {
        console.error(error),
        res.status(500).json({
            status: 'error',
            message: 'internal server error',
        })
    }
})

export default router;