const express      = require('express');
const cors         = require('cors');
const axios        = require('axios');
const swaggerUi    = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const db           = require('./db');

const app = express();
app.use(express.json());
app.use(cors());

const BUS_SERVICE_URL = 'http://localhost:3001';

// ===== SWAGGER CONFIG =====
const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: { title: 'Route Service API', version: '1.0.0', description: 'API untuk manajemen rute dan jadwal bus' },
    servers: [{ url: 'http://localhost:3002' }]
  },
  apis: ['./server.js']
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ===== ROUTES =====

/**
 * @swagger
 * /routes:
 *   get:
 *     summary: Ambil semua rute beserta detail bus-nya
 *     responses:
 *       200:
 *         description: List rute lengkap dengan data bus dari bus-service
 */
app.get('/routes', async (req, res) => {
  const [routes] = await db.query('SELECT * FROM routes');

  // Enrichment: ambil detail bus dari bus-service
  const enriched = await Promise.all(routes.map(async (route) => {
    try {
      const busRes = await axios.get(`${BUS_SERVICE_URL}/buses/${route.bus_id}`);
      return { ...route, bus_detail: busRes.data };
    } catch {
      return { ...route, bus_detail: null };
    }
  }));

  res.json(enriched);
});

/**
 * @swagger
 * /routes/{id}:
 *   get:
 *     summary: Ambil rute berdasarkan ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Data rute + detail bus
 *       404:
 *         description: Rute tidak ditemukan
 */
app.get('/routes/:id', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM routes WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ message: 'Rute tidak ditemukan' });

  const route = rows[0];
  try {
    const busRes = await axios.get(`${BUS_SERVICE_URL}/buses/${route.bus_id}`);
    route.bus_detail = busRes.data;
  } catch {
    route.bus_detail = null;
  }
  res.json(route);
});

/**
 * @swagger
 * /routes:
 *   post:
 *     summary: Tambah rute baru
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               route_name:  { type: string, example: "Rute C" }
 *               origin:      { type: string, example: "Dago" }
 *               destination: { type: string, example: "Soekarno Hatta" }
 *               distance_km: { type: number, example: 15.5 }
 *               bus_id:      { type: integer, example: 1 }
 *     responses:
 *       201:
 *         description: Rute berhasil ditambahkan
 *       404:
 *         description: Bus tidak ditemukan di bus-service
 */
app.post('/routes', async (req, res) => {
  const { route_name, origin, destination, distance_km, bus_id } = req.body;

  // Validasi: cek bus_id ke bus-service sebelum simpan
  try {
    await axios.get(`${BUS_SERVICE_URL}/buses/${bus_id}`);
  } catch {
    return res.status(404).json({ message: `Bus dengan ID ${bus_id} tidak ditemukan di bus-service` });
  }

  const [result] = await db.query(
    'INSERT INTO routes (route_name, origin, destination, distance_km, bus_id) VALUES (?, ?, ?, ?, ?)',
    [route_name, origin, destination, distance_km, bus_id]
  );
  res.status(201).json({ id: result.insertId, route_name, origin, destination, distance_km, bus_id });
});

/**
 * @swagger
 * /routes/{id}:
 *   put:
 *     summary: Update data rute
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
 *     responses:
 *       200:
 *         description: Rute berhasil diupdate
 */
app.put('/routes/:id', async (req, res) => {
  const { route_name, origin, destination, distance_km, bus_id } = req.body;
  await db.query(
    'UPDATE routes SET route_name=?, origin=?, destination=?, distance_km=?, bus_id=? WHERE id=?',
    [route_name, origin, destination, distance_km, bus_id, req.params.id]
  );
  res.json({ message: 'Rute berhasil diupdate' });
});

/**
 * @swagger
 * /routes/{id}:
 *   delete:
 *     summary: Hapus rute
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Rute berhasil dihapus
 */
app.delete('/routes/:id', async (req, res) => {
  await db.query('DELETE FROM routes WHERE id = ?', [req.params.id]);
  res.json({ message: 'Rute berhasil dihapus' });
});

// ===== SCHEDULES =====

/**
 * @swagger
 * /schedules:
 *   get:
 *     summary: Ambil semua jadwal
 *     responses:
 *       200:
 *         description: List semua jadwal
 */
app.get('/schedules', async (req, res) => {
  const [rows] = await db.query(`
    SELECT s.*, r.route_name, r.origin, r.destination
    FROM schedules s
    JOIN routes r ON s.route_id = r.id
  `);
  res.json(rows);
});

/**
 * @swagger
 * /schedules:
 *   post:
 *     summary: Tambah jadwal baru
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               route_id:    { type: integer, example: 1 }
 *               depart_time: { type: string, example: "08:00" }
 *               arrive_time: { type: string, example: "09:00" }
 *               days:        { type: string, example: "Senin-Jumat" }
 *     responses:
 *       201:
 *         description: Jadwal berhasil ditambahkan
 */
app.post('/schedules', async (req, res) => {
  const { route_id, depart_time, arrive_time, days } = req.body;
  const [result] = await db.query(
    'INSERT INTO schedules (route_id, depart_time, arrive_time, days) VALUES (?, ?, ?, ?)',
    [route_id, depart_time, arrive_time, days]
  );
  res.status(201).json({ id: result.insertId, route_id, depart_time, arrive_time, days });
});

app.get('/api-docs.json', (req, res) => {
  res.json(swaggerSpec);
});

app.listen(3002, () => console.log('🗺️ Route Service running on port 3002'));