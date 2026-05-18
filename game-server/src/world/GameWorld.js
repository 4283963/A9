const config = require('../config');
const { Stall } = require('./Stall');

class GameWorld {
  constructor(width, height, tileSize) {
    this.width = width;
    this.height = height;
    this.tileSize = tileSize;
    this.gridCols = Math.ceil(width / tileSize);
    this.gridRows = Math.ceil(height / tileSize);
    this.players = new Map();
    this.stalls = new Map();
    this.stallCounter = 0;
    this.aoiRadius = config.world.aoiRadius;
  }

  getTile(x, y) {
    const col = Math.floor(x / this.tileSize);
    const row = Math.floor(y / this.tileSize);
    return { col, row };
  }

  addPlayer(player) {
    this.players.set(player.id, player);
  }

  removePlayer(playerId) {
    this.players.delete(playerId);
  }

  getPlayer(playerId) {
    return this.players.get(playerId);
  }

  getPlayerCount() {
    return this.players.size;
  }

  getAllPlayersPublic() {
    return Array.from(this.players.values()).map(p => p.toPublicJSON());
  }

  getPlayersInAOI(centerX, centerY) {
    const centerTile = this.getTile(centerX, centerY);
    const playersInAOI = [];

    for (let dRow = -this.aoiRadius; dRow <= this.aoiRadius; dRow++) {
      for (let dCol = -this.aoiRadius; dCol <= this.aoiRadius; dCol++) {
        const col = centerTile.col + dCol;
        const row = centerTile.row + dRow;

        if (col >= 0 && col < this.gridCols && row >= 0 && row < this.gridRows) {
          for (const player of this.players.values()) {
            const playerTile = this.getTile(player.x, player.y);
            if (playerTile.col === col && playerTile.row === row) {
              playersInAOI.push(player.toPublicJSON());
            }
          }
        }
      }
    }

    return playersInAOI;
  }

  getAOIUpdates() {
    const updates = new Map();

    for (const [playerId, player] of this.players) {
      const playersInView = this.getPlayersInAOI(player.x, player.y)
        .filter(p => p.id !== playerId);
      updates.set(playerId, playersInView);
    }

    return updates;
  }

  createStall(ownerId, ownerName, x, y, stallName) {
    if (this.getStallByOwner(ownerId)) {
      throw new Error('您已经有一个摊位了');
    }

    this.stallCounter++;
    const stallId = `stall_${this.stallCounter}`;
    const stall = new Stall(stallId, ownerId, ownerName, x, y, stallName);
    this.stalls.set(stallId, stall);
    return stall;
  }

  removeStall(stallId) {
    this.stalls.delete(stallId);
  }

  getStall(stallId) {
    return this.stalls.get(stallId);
  }

  getStallByOwner(ownerId) {
    for (const stall of this.stalls.values()) {
      if (stall.ownerId === ownerId) {
        return stall;
      }
    }
    return null;
  }

  getAllStalls() {
    return Array.from(this.stalls.values()).map(s => s.toPublicJSON());
  }

  getStallsInAOI(centerX, centerY) {
    const centerTile = this.getTile(centerX, centerY);
    const stallsInAOI = [];

    for (let dRow = -this.aoiRadius; dRow <= this.aoiRadius; dRow++) {
      for (let dCol = -this.aoiRadius; dCol <= this.aoiRadius; dCol++) {
        const col = centerTile.col + dCol;
        const row = centerTile.row + dRow;

        if (col >= 0 && col < this.gridCols && row >= 0 && row < this.gridRows) {
          for (const stall of this.stalls.values()) {
            const stallTile = this.getTile(stall.x, stall.y);
            if (stallTile.col === col && stallTile.row === row) {
              stallsInAOI.push(stall.toPublicJSON());
            }
          }
        }
      }
    }

    return stallsInAOI;
  }

  getStallAOIUpdates() {
    const updates = new Map();

    for (const [playerId, player] of this.players) {
      const stallsInView = this.getStallsInAOI(player.x, player.y);
      updates.set(playerId, stallsInView);
    }

    return updates;
  }
}

module.exports = { GameWorld };
