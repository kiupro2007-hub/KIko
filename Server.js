// server.js
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const port = 3000;

// Servir carpeta 'public' con el HTML y recursos
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Estado del cubo (posición, velocidad, rotación)
let cubeState = null;

wss.on('connection', (ws) => {
  console.log('Cliente conectado');

  // Enviar estado actual al nuevo cliente
  if (cubeState) {
    ws.send(JSON.stringify({ type: 'state', data: cubeState }));
  }

  ws.on('message', (message) => {
    try {
      const msg = JSON.parse(message);

      if (msg.type === 'update') {
        cubeState = msg.data;

        // Reenviar estado a todos menos al que lo envió
        wss.clients.forEach((client) => {
          if (client !== ws && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({ type: 'state', data: cubeState }));
          }
        });
      }
    } catch (e) {
      console.error('Error procesando mensaje', e);
    }
  });

  ws.on('close', () => {
    console.log('Cliente desconectado');
  });
});

server.listen(port, () => {
  console.log(`Servidor corriendo en http://localhost:${port}`);
});
