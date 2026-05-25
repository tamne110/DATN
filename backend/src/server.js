import http from 'http';
import { app } from './app.js';
import { env } from './config/env.js';
import { setupSocketServer } from './config/socket-server.js';

const server = http.createServer(app);
setupSocketServer(server);

server.listen(env.port, () => {
  console.log(`Backend API is running at http://localhost:${env.port}`);
});
