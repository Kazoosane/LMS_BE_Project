import "dotenv/config";
import express, {type Express} from "express";
import bcrypt from "bcrypt";
import cors from "cors";
import { Pool } from "pg";
import  { validateRegister} from './validators/register.js'

const app: Express = express();
const PORT: number = Number(process.env.PORT) || 3000;

const pool: Pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1
});

app.use(cors());
app.use(express.urlencoded({extended: true}));
app.use(express.json());

// Ambil semua produk dari database
app.get("/api/cource", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, title, description, created_at FROM cource"
    );

    if(!result || result.rowCount === 0) {
        return res.status(404).json({
            status: 'error',
            message: 'data tidak ditemukan',
            data: result.rows
        })
    }

    return res.status(200).json({
        status: 'success',
        message: 'berhasil mengambil data kursus',
        data: result.rows
    });
  } catch (error) {
    console.error("Gagal mengambil data kursus:", error);
    return res.status(500).json({
        status: "error",
        message: "gagal mengambil data kursus",
    });
  }
});

app.post("/api/login", async(_req, res) => {
    try {
        const { username, email, password } = _req.body;
        let errors: string[] = [];

        if(typeof username !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
            errors.push('input wajib berupa teks/string');
            return res.status(400).json({
                message: 'login gagal',
                errors: errors
            })
        }

        if(username === '' || username === undefined) {
            errors.push('nama pengguna wajib diisi')
            return res.status(400).json({
                message: 'login gagal',
                errors: errors
            })
        } else if(email === '' || email === undefined) {
            errors.push('email wajib diisi')
            return res.status(400).json({
                message: 'login gagal',
                errors: errors
            })
        }

        const existing = await pool.query("SELECT password_hash FROM users WHERE username=$1 AND email=$2 LIMIT 1", [username, email])

        if(existing.rows.length > 0) {
            const row = existing.rows[0]

            const isEqualPassword = await bcrypt.compare(password, row.password_hash);

            if(!isEqualPassword) {
                return res.status(401).json({
                    status: 'success',
                    message: 'login gagal',
                })
            }
            return res.status(200).json({
                status: 'success',
                message: 'login berhasil',
            })
        }
    } catch(error) {
        console.error('Gagal login: ', error);
        return res.status(500).json({
            status: "gagal",
            message: "gagal login"
        })
    }
})

app.post("/api/register", async(_req, res) => {
    try {
        const { errors, values } = validateRegister(_req.body)

        if(errors.length > 0) {
            return res.status(422).json({
                status: 'error',
                message: 'validasi gagal',
                errors: errors
            })
        }

        const existing = await pool.query(
            "SELECT username, email FROM users WHERE username=$1 OR email=$2 LIMIT 1",
            [values.username, values.email]
        )

        if(existing.rows.length > 0) {
            return res.status(409).json({
                status: 'error',
                message: 'gagal mendaftarkan akun',
                error: 'nama pengguna atau email sudah digunakan'
            })
        }

        const passwordHash = await bcrypt.hash(values.password, 10)

        const result = await pool.query('INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email', [values.username, values.email, passwordHash]
        )

        return res
            .status(201)
            .location('/api/cource')
            .json({
                status: 'success',
                message: 'berhasil mendaftarkan akun',
                data: result.rows[0]
            })
    } catch(error) {
        console.error('gagal register: ', error)
        return res.status(500).json({
            status: 'error',
            message: 'terjadi kesalahan pada server'
        })
    }
})

app.post("/api/cource", async(_req, res) => {
    try {
        const { title, description } = _req.body;

        if(!title || typeof title !== "string") {
            return res.status(400).json({
                status: "error",
                message: "gagal menambahkan kursus",
                errors: "judul wajib diisi"
            });
        }

        const result = await pool.query(
            "INSERT INTO cource (title, description) VALUES($1, $2) RETURNING id, title, description, created_at", [title, description ?? null]
        )

        return res.status(201).json({
            status: "success",
            message: "berhasil menambahkan kursus",
            data: result.rows[0]
        });
    } catch(error) {
        console.error('Gagal menambah post: ', error);
        res.status(500).json({
            status: "error",
            message: "terjadi kesalahan pada server"
        });
    }
})

app.get('/api/posts/:id', async(_req, res) => {
    try {
        const id: number = Number(_req.params.id);

        const result = await pool.query(
            "SELECT title, description, created_at FROM post WHERE id=$1",
            [id]
        )

        if(!id || typeof id !== 'number' || id < 1) {
            return res.status(400).json({
                status: "error",
                message: "id tidak valid."
            })
        }

        if(!result || result.rowCount === 0) {
            return res.status(404).json({
                status: "error",
                message: "kursus tidak ditemukan.",
                data: result.rows
            })
        }
        
        return res.json({
            status: "success",
            message: "berhasil melihat detail kursus.",
            data: result.rows[0]
        })
    } catch(error) {
        console.error("Gagal melihat detail kursus.");
        res.status(500).json({
            message: "gagal melihat detail kursus"
        })

    }
})

app.put('/api/posts/:id', async(_req, res) => {
    try {
        const id = Number(_req.params.id);
        const { title, description } = _req.body;
        
        if(!id || typeof id !== 'number' || id < 1) {
            res.status(400).json({
                message: "id tidak valid."
            });
        }
        
        const result = await pool.query(
            "SELECT id, title, description FROM post WHERE id=$1",
            [id]
        )

        if(!result || result.rowCount === 0) {
            res.status(404).json({
                message: "kursus tidak ditemukan."
            })
        }

        const insert = await pool.query(
            "UPDATE post SET title=$1, description=$2 WHERE id=$3",
            [title, description, id]
        )

        res.json({
            message: "berhasil mengubah data kursus",
            data: result.rows[0]
        })
    } catch(error) {
        console.error('Gagal melihat detail kursus');
        res.status(500).json({
            message: "gagal mengubah kursus"
        })
    }
})

if(!process.env.VERCEL) {
    app.listen(PORT, () => {
      console.log(`Server berjalan di http://localhost:${PORT}`)
    });
}

export default app;