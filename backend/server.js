const fs = require('fs');
const path = require('path');
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const { port, allowedOrigins } = require('./config/env');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const meetingRoutes = require('./routes/meetings');
const attachLocationSocket = require('./sockets/locationSocket');

const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: allowedOrigins, methods: ['GET', 'POST', 'PATCH', 'OPTIONS'] }));
app.use(express.json({ limit: '100kb' }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST']
  }
});

app.set('io', io);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', name: 'GeoMeet' });
});

app.get('/api/docs', (req, res) => {
  const file = path.join(__dirname, 'docs', 'openapi.yaml');
  fs.readFile(file, 'utf8', (error, content) => {
    if (error) {
      return res.status(404).json({ message: 'Documentation indisponible.' });
    }
    return res.type('application/yaml').send(content);
  });
});

app.use('/api', authRoutes);
app.use('/api', userRoutes);
app.use('/api', meetingRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Route introuvable.' });
});

app.use((error, req, res, next) => {
  const status = Number.isInteger(error.status) ? error.status : 500;
  res.status(status).json({
    message: status === 500 ? 'Erreur interne du serveur.' : error.message
  });
});

attachLocationSocket(io);

server.listen(port, '0.0.0.0', () => {
  console.log(`GeoMeet API lancée sur le port ${port}`);
});
