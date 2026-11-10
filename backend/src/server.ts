import http from 'http';
import { app } from './app';
import { env } from './config/env';
import { initSocketServer } from './websocket/socket';
import { startShiftTransitionScheduler } from './websocket/shiftScheduler';

process.env.TZ = env.TZ;

const httpServer = http.createServer(app);

// Inicializa o servidor Socket.IO em tempo real
initSocketServer(httpServer);

// Inicializa o motor agendador de viradas de turno da UNIFIO (19:15, 20:55, 21:10, 22:50)
startShiftTransitionScheduler();

httpServer.listen(env.PORT, () => {
  console.log('==============================================================');
  console.log('🚀 UNIFIO Occupancy System - Backend em Execução');
  console.log(`📡 API REST:    http://localhost:${env.PORT}/api/v1`);
  console.log(`⚡ Socket.IO:   ws://localhost:${env.PORT}`);
  console.log(`🕒 Timezone:    ${env.TZ}`);
  console.log('==============================================================');
});

