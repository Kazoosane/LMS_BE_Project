import { Router } from 'express';
import type { Request, Response} from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import pool from '../config/database.js';
import { validateRegister } from '../validators/register.test.js';
import { validateLogin } from '../validators/login.test.js';

const router = Router();

router.post('/register', async(req: Request, res: Response) => {
    try {
        const result: any = validateRegister(req.headers['content-type'], req.body);

        if(!result.ok) {
            return res.status(400).json({
                status: 'error',
                message: 'validasi gagal',
                errors: result.errors
            })
        }

        const { username, email, password } = result.data;

        const existingUser = await pool.query("SELECT id FROM users WHERE  username=$1", [username.trim()]);

        if(existingUser.rows.length > 0) {
            return res.status(409).json({
                status: 'error',
                message: 'username sudah digunakan'
            })
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const insert = await pool.query(`INSERT INTO users (username, email, password_hash, role) VALUES($1, $2, $3, $4) RETURNING id, username, email, role`,
            [username.trim(), email.toLowerCase().trim(), hashedPassword, 'user']
        )

        const newData = insert;

        return res.status(201).json({
            status: 'success',
            message: 'registrasi berhasil',
            data: newData.rows[0]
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
        const validate: any = validateLogin(req.headers['content-type'], req.body)

        if(!validate.ok) {
            return res.status(400).json({
                status: 'error',
                message: 'validasi gagal',
                errors: validate.errors
            })
        }

        const { username, email, password } = validate.data;

        const getData = await pool.query(`SELECT id, username, email, password_hash, role FROM users WHERE username=$1 AND email=$2`, [username, email.toLowerCase().trim()])

        if(!getData || getData.rows.length === 0 || getData.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'login gagal',
                error: 'akun tidak ditemukan'
            })
        }

        const user = getData.rows[0];

        const passwordMatch = await bcrypt.compare(password, user.password_hash);

        if(!passwordMatch) {
            return res.status(400).json({
                status: 'error',
                message: 'validasi gagal',
                error: 'invalid username, email or password'
            })
        }

        const secret = process.env.JWT_SECRET;

        if(!secret) {
            throw new Error('JWT_SECRET is not configured');
        }

        const payload = {
            id: user.id,
            email: user.email,
            role: user.role
        };

        const options: SignOptions = {
            expiresIn: '1d'
        };

        const token = jwt.sign(
            payload,
            secret,
            options
        );

        res.cookie(token, token);

        return res.status(200).json({
            status: 'success',
            message: 'login berhasil',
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
        return;
    }
})

export default router;