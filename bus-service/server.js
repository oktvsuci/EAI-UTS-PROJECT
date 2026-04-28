const express    = require('express');
const cors       = require('cors');
const swaggerUi  = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const db         = require('./db');

const app = express();
app.use(express.json());
app.use(cors());

// ===== SWAGGER CONFIG =====
const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: { title: 'Bus Service API', version: '1.0.0', description: 'API untuk manajemen data bus' },
    servers: [{ url: 'http://localhost:3001' }]
  },
  apis: ['./server.js']
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

/**
 * @swagger
 * /buses:
 *   get:
 *     summary: Ambil semua data bus
 *     responses:
 *       200:
 *         description: List semua bus
 */
app.get('/buses', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM buses');
  res.json(rows);
});

/**
 * @swagger
 * /buses/{id}:
 *   get:
 *     summary: Ambil bus berdasarkan ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Data bus
 *       404:
 *         description: Bus tidak ditemukan
 */
app.get('/buses/:id', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM buses WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ message: 'Bus tidak ditemukan' });
  res.json(rows[0]);
});

/**
 * @swagger
 * /buses:
 *   post:
 *     summary: Tambah bus baru
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               bus_number: { type: string, example: "BUS-004" }
 *               capacity:   { type: integer, example: 50 }
 *               status:     { type: string, example: "active" }
 *               driver:     { type: string, example: "Sandi Putra" }
 *     responses:
 *       201:
 *         description: Bus berhasil ditambahkan
 */
app.post('/buses', async (req, res) => {
  const { bus_number, capacity, status, driver } = req.body;
  const [result] = await db.query(
    'INSERT INTO buses (bus_number, capacity, status, driver) VALUES (?, ?, ?, ?)',
    [bus_number, capacity, status || 'active', driver]
  );
  res.status(201).json({ id: result.insertId, bus_number, capacity, status, driver });
});

/**
 * @swagger
 * /buses/{id}:
 *   put:
 *     summary: Update data bus
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               bus_number: { type: string }
 *               capacity:   { type: integer }
 *               status:     { type: string }
 *               driver:     { type: string }
 *     responses:
 *       200:
 *         description: Bus berhasil diupdate
 */
app.put('/buses/:id', async (req, res) => {
  const { bus_number, capacity, status, driver } = req.body;
  await db.query(
    'UPDATE buses SET bus_number=?, capacity=?, status=?, driver=? WHERE id=?',
    [bus_number, capacity, status, driver, req.params.id]
  );
  res.json({ message: 'Bus berhasil diupdate' });
});

/**
 * @swagger
 * /buses/{id}:
 *   delete:
 *     summary: Hapus bus
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Bus berhasil dihapus
 */
app.delete('/buses/:id', async (req, res) => {
  await db.query('DELETE FROM buses WHERE id = ?', [req.params.id]);
  res.json({ message: 'Bus berhasil dihapus' });
});

app.get('/api-docs.json', (req, res) => {
  res.json(swaggerSpec);
});

app.listen(3001, () => console.log('🚌 Bus Service running on port 3001'));