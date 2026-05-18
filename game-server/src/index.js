const express = require('express');
const http = require('http');
const https = require('https');
const { Server } = require('socket.io');
const cors = require('cors');

const config = require('./config');
const { GameWorld } = require('./world/GameWorld');
const { Player } = require('./world/Player');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const gameWorld = new GameWorld(config.world.width, config.world.height, config.world.tileSize);

function notifyJavaBackend(endpoint, data) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(data);
    const options = {
      hostname: 'localhost',
      port: 8080,
      path: `/api${endpoint}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => responseData += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(responseData));
        } catch (e) {
          resolve(responseData);
        }
      });
    });

    req.on('error', (e) => {
      console.error(`[BACKEND_NOTIFY] Error: ${e.message}`);
      reject(e);
    });

    req.write(postData);
    req.end();
  });
}

setInterval(() => {
  const playerUpdates = gameWorld.getAOIUpdates();
  const stallUpdates = gameWorld.getStallAOIUpdates();

  if (playerUpdates.size > 0 || stallUpdates.size > 0) {
    for (const [playerId, playersInView] of playerUpdates) {
      const socket = io.sockets.sockets.get(playerId);
      if (socket) {
        const stallsInView = stallUpdates.get(playerId) || [];
        socket.emit('state_update', {
          timestamp: Date.now(),
          players: playersInView,
          stalls: stallsInView
        });
      }
    }
  }
}, 1000 / config.server.tickRate);

io.on('connection', (socket) => {
  console.log(`[SERVER] Player connected: ${socket.id}`);

  socket.on('player_join', (data) => {
    const playerId = socket.id;
    const player = new Player(
      playerId,
      data.username || `Player_${playerId.slice(0, 6)}`,
      data.avatar || 0,
      config.world.spawnX,
      config.world.spawnY
    );

    gameWorld.addPlayer(player);

    socket.emit('player_joined', {
      playerId: playerId,
      player: player.toJSON(),
      worldConfig: {
        width: config.world.width,
        height: config.world.height,
        tileSize: config.world.tileSize
      }
    });

    io.emit('player_list', gameWorld.getAllPlayersPublic());
  });

  socket.on('player_move', (data) => {
    const player = gameWorld.getPlayer(socket.id);
    if (player) {
      player.move(data.x, data.y, data.direction);
    }
  });

  socket.on('player_chat', (data) => {
    const player = gameWorld.getPlayer(socket.id);
    if (player) {
      io.emit('chat_message', {
        playerId: socket.id,
        username: player.username,
        message: data.message,
        timestamp: Date.now()
      });
    }
  });

  socket.on('create_stall', async (data) => {
    const player = gameWorld.getPlayer(socket.id);
    if (!player) {
      socket.emit('stall_error', { message: '玩家不存在' });
      return;
    }

    try {
      const stall = gameWorld.createStall(
        socket.id,
        player.username,
        player.x,
        player.y,
        data.stallName || `${player.username}的摊位`
      );

      socket.emit('stall_created', { stall: stall.toJSON() });
      io.emit('stall_list', gameWorld.getAllStalls());

      try {
        await notifyJavaBackend('/market/stalls/create', {
          stallId: stall.id,
          ownerId: stall.ownerId,
          ownerName: stall.ownerName,
          x: stall.x,
          y: stall.y,
          stallName: stall.stallName,
          items: data.items || []
        });
        console.log(`[STALL] Notified Java backend for stall ${stall.id}`);
      } catch (e) {
        console.error(`[STALL] Failed to notify Java backend: ${e.message}`);
      }

    } catch (e) {
      socket.emit('stall_error', { message: e.message });
    }
  });

  socket.on('close_stall', async () => {
    const stall = gameWorld.getStallByOwner(socket.id);
    if (!stall) {
      socket.emit('stall_error', { message: '您没有摊位' });
      return;
    }

    gameWorld.removeStall(stall.id);
    socket.emit('stall_closed', { stallId: stall.id });
    io.emit('stall_list', gameWorld.getAllStalls());

    try {
      await notifyJavaBackend('/market/stalls/close', {
        stallId: stall.id,
        ownerId: stall.ownerId
      });
    } catch (e) {
      console.error(`[STALL] Failed to notify Java backend on close: ${e.message}`);
    }
  });

  socket.on('get_stalls', () => {
    socket.emit('stall_list', gameWorld.getAllStalls());
  });

  socket.on('disconnect', async () => {
    console.log(`[SERVER] Player disconnected: ${socket.id}`);
    
    const stall = gameWorld.getStallByOwner(socket.id);
    if (stall) {
      gameWorld.removeStall(stall.id);
      io.emit('stall_list', gameWorld.getAllStalls());
      
      try {
        await notifyJavaBackend('/market/stalls/close', {
          stallId: stall.id,
          ownerId: stall.ownerId
        });
      } catch (e) {
        console.error(`[STALL] Failed to notify backend on disconnect: ${e.message}`);
      }
    }

    gameWorld.removePlayer(socket.id);
    io.emit('player_left', { playerId: socket.id });
    io.emit('player_list', gameWorld.getAllPlayersPublic());
  });
});

app.get('/status', (req, res) => {
  res.json({
    status: 'running',
    onlinePlayers: gameWorld.getPlayerCount(),
    activeStalls: gameWorld.stalls.size,
    tickRate: config.server.tickRate
  });
});

server.listen(config.server.port, () => {
  console.log(`[SERVER] Pixel Hall Server running on port ${config.server.port}`);
  console.log(`[SERVER] Tick rate: ${config.server.tickRate}Hz (AOI broadcast)`);
});
