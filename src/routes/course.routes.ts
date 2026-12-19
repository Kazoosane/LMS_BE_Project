import { Router } from 'express';
import type { Request, Response } from 'express';
import pool from '../config/database.js';

import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/auth.js';

const router = Router();

router.get('/course', authenticate, async(req: Request, res: Response) => {
    try {
        const result = await pool.query(`SELECT id, title, description, created_at FROM cource ORDER BY created_at DESC`);

        return res.status(200).json({
            status: 'success',
            message: 'berhasil mengambil data',
            data: result.rows
        })
    } catch(error) {
        console.error(error);

        res.status(500).json({
            status: 'error',
            message: 'internal server error',
            error: error
        })
    }
})

export default router;