import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import crypto from 'crypto';
import { initDatabase, dbAll } from './config/db.js';
import { authenticateToken, requireRole } from './middleware/authMiddleware.js';
import * as authController from './controllers/authController.js';
import * as complaintController from './controllers/complaintController.js';
import * as analyticsController from './controllers/analyticsController.js';
import * as chatbotController from './controllers/chatbotController.js';
import * as notificationController from './controllers/notificationController.js';
import { startSlaChecker } from './services/slaService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const httpServer = createServer(app);
const clients = new Map();

function sendFrame(socket, payload) {
  const payloadBuffer = Buffer.from(payload);
  const len = payloadBuffer.length;
  
  let header;
  if (len <= 125) {
    header = Buffer.alloc(2);
    header[0] = 0x81;
    header[1] = len;
  } else if (len <= 65535) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  
  try {
    socket.write(Buffer.concat([header, payloadBuffer]));
  } catch (e) {
    // Socket already closed
  }
}

httpServer.on('upgrade', (req, socket, head) => {
  const acceptKey = req.headers['sec-websocket-key'];
  if (!acceptKey) {
    socket.destroy();
    return;
  }
  
  const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const userId = reqUrl.searchParams.get('userId');
  
  if (!userId) {
    socket.destroy();
    return;
  }
  
  const hash = crypto.createHash('sha1')
    .update(acceptKey + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');
  
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${hash}\r\n\r\n`
  );
  
  const uIdStr = userId.toString();
  if (!clients.has(uIdStr)) {
    clients.set(uIdStr, new Set());
  }
  clients.get(uIdStr).add(socket);
  
  socket.on('close', () => {
    const list = clients.get(uIdStr);
    if (list) {
      list.delete(socket);
      if (list.size === 0) clients.delete(uIdStr);
    }
  });
  
  socket.on('error', () => {
    const list = clients.get(uIdStr);
    if (list) {
      list.delete(socket);
      if (list.size === 0) clients.delete(uIdStr);
    }
    socket.destroy();
  });
});

app.set('sendNotification', (userId, notification) => {
  const sockets = clients.get(userId.toString());
  if (sockets) {
    for (const ws of sockets) {
      try {
        sendFrame(ws, JSON.stringify(notification));
      } catch (err) {
        // Ignored
      }
    }
  }
});

// Enable CORS for frontend requests
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Boot-up database initializations
initDatabase()
  .then(() => {
    console.log('Database system ready.');
    startSlaChecker(app);
  })
  .catch(err => {
    console.error('Critical database initialization failure:', err);
  });

// --- API ROUTES ---

// 1. Authentication Router
app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);
app.get('/api/auth/profile', authenticateToken, authController.getProfile);
app.put('/api/auth/profile', authenticateToken, authController.updateProfile);

// 2. Complaints Router
app.post('/api/complaints', authenticateToken, complaintController.createComplaint);
app.get('/api/complaints', authenticateToken, complaintController.getComplaints);
app.get('/api/complaints/:id', authenticateToken, complaintController.getComplaintById);
app.post('/api/complaints/check-duplicate', authenticateToken, complaintController.checkDuplicateGrievance);
app.patch('/api/complaints/:id/status', authenticateToken, requireRole(['officer', 'cm', 'admin']), complaintController.updateComplaintStatus);
app.post('/api/complaints/:id/feedback', authenticateToken, complaintController.addFeedback);

// 3. Analytics & Export Router
app.get('/api/dashboard/stats', authenticateToken, analyticsController.getDashboardStats);
app.get('/api/reports/export', authenticateToken, complaintController.exportReport);

// 4. Chatbot Router
app.post('/api/chatbot', chatbotController.handleChatbotMessage);

// 5. Utility Route - Get all departments (useful for forms)
app.get('/api/departments', async (req, res) => {
  try {
    const depts = await dbAll('SELECT id, name, code, description, icon FROM departments');
    res.json({ success: true, departments: depts });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to retrieve departments list.' });
  }
});

// 6. Utility Route - Get news announcements
app.get('/api/news', async (req, res) => {
  try {
    const news = await dbAll('SELECT * FROM news_updates ORDER BY created_at DESC');
    res.json({ success: true, news });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch news.' });
  }
});

// 7. Notifications Router
app.get('/api/notifications', authenticateToken, notificationController.getNotifications);
app.post('/api/notifications', authenticateToken, notificationController.createNotification);
app.put('/api/notifications/:id/read', authenticateToken, notificationController.markAsRead);
app.put('/api/notifications/read-all', authenticateToken, notificationController.markAllAsRead);
app.delete('/api/notifications/:id', authenticateToken, notificationController.deleteNotification);
app.delete('/api/notifications/clear-all', authenticateToken, notificationController.clearAll);

// Default status probe route
app.get('/', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'Delhi JanSamadhan AI Backend API',
    timestamp: new Date().toISOString()
  });
});

httpServer.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 Delhi JanSamadhan AI Backend running on port ${PORT}`);
  console.log(`🔗 API Base: http://localhost:${PORT}`);
  console.log(`=======================================================`);
});
