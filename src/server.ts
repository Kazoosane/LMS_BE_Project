import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import courseRoutes from './routes/v3/course.routes.js';
import authRoutes from './routes/v3/auth.routes.js';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/v3', authRoutes);
app.use('/api/v3', courseRoutes);

app.use((req, res) => {
    res.status(404).json({
        status: 'error',
        message: 'endpoint not found'
    })
})

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
})