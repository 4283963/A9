const config = require('../config');

class Player {
  constructor(id, username, avatar, x, y) {
    this.id = id;
    this.username = username;
    this.avatar = avatar;
    this.x = x;
    this.y = y;
    this.direction = 'down';
    this.speed = 3;
    this.lastUpdate = Date.now();
  }

  move(x, y, direction) {
    this.x = Math.max(0, Math.min(config.world.width, x));
    this.y = Math.max(0, Math.min(config.world.height, y));
    this.direction = direction || this.direction;
    this.lastUpdate = Date.now();
  }

  toJSON() {
    return {
      id: this.id,
      username: this.username,
      avatar: this.avatar,
      x: Math.round(this.x),
      y: Math.round(this.y),
      direction: this.direction,
      lastUpdate: this.lastUpdate
    };
  }

  toPublicJSON() {
    return {
      id: this.id,
      username: this.username,
      avatar: this.avatar,
      x: Math.round(this.x),
      y: Math.round(this.y),
      direction: this.direction
    };
  }
}

module.exports = { Player };
