const express = require('express');
const axios = require('axios');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const BUS_URL   = 'http://localhost:3001';
const ROUTE_URL = 'http://localhost:3002';

app.get('/', (req, res) => {
  res.json({
    message: '🚌 Transport Tracker API Gateway',
    services: {
      buses:     'http://localhost:4000/api/buses',
      routes:    'http://localhost:4000/api/routes',
      schedules: 'http://localhost:4000/api/schedules'
    }
  });
});

// ===== BUSES =====
app.get('/api/buses', async (req, res) => {
  const response = await axios.get(`${BUS_URL}/buses`);
  res.json(response.data);
});

app.get('/api/buses/:id', async (req, res) => {
  const response = await axios.get(`${BUS_URL}/buses/${req.params.id}`);
  res.json(response.data);
});

app.post('/api/buses', async (req, res) => {
  const response = await axios.post(`${BUS_URL}/buses`, req.body);
  res.json(response.data);
});

app.put('/api/buses/:id', async (req, res) => {
  const response = await axios.put(`${BUS_URL}/buses/${req.params.id}`, req.body);
  res.json(response.data);
});

app.delete('/api/buses/:id', async (req, res) => {
  const response = await axios.delete(`${BUS_URL}/buses/${req.params.id}`);
  res.json(response.data);
});

// ===== ROUTES =====
app.get('/api/routes', async (req, res) => {
  const response = await axios.get(`${ROUTE_URL}/routes`);
  res.json(response.data);
});

app.get('/api/routes/:id', async (req, res) => {
  const response = await axios.get(`${ROUTE_URL}/routes/${req.params.id}`);
  res.json(response.data);
});

app.post('/api/routes', async (req, res) => {
  const response = await axios.post(`${ROUTE_URL}/routes`, req.body);
  res.json(response.data);
});

app.put('/api/routes/:id', async (req, res) => {
  const response = await axios.put(`${ROUTE_URL}/routes/${req.params.id}`, req.body);
  res.json(response.data);
});

app.delete('/api/routes/:id', async (req, res) => {
  const response = await axios.delete(`${ROUTE_URL}/routes/${req.params.id}`);
  res.json(response.data);
});

// ===== SCHEDULES =====
app.get('/api/schedules', async (req, res) => {
  const response = await axios.get(`${ROUTE_URL}/schedules`);
  res.json(response.data);
});

app.post('/api/schedules', async (req, res) => {
  const response = await axios.post(`${ROUTE_URL}/schedules`, req.body);
  res.json(response.data);
});

app.get('/api-docs.json', (req, res) => {
  res.json(swaggerSpec);
});

app.listen(4000, () => console.log('🔀 API Gateway running on port 4000'));