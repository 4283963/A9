class Stall {
  constructor(id, ownerId, ownerName, x, y, stallName = '我的摊位') {
    this.id = id;
    this.ownerId = ownerId;
    this.ownerName = ownerName;
    this.x = x;
    this.y = y;
    this.stallName = stallName;
    this.items = [];
    this.isOpen = true;
    this.createdAt = Date.now();
  }

  addItem(item) {
    this.items.push(item);
  }

  removeItem(itemId) {
    this.items = this.items.filter(i => i.id !== itemId);
  }

  toggleOpen() {
    this.isOpen = !this.isOpen;
  }

  toJSON() {
    return {
      id: this.id,
      ownerId: this.ownerId,
      ownerName: this.ownerName,
      x: Math.round(this.x),
      y: Math.round(this.y),
      stallName: this.stallName,
      items: this.items,
      isOpen: this.isOpen,
      createdAt: this.createdAt
    };
  }

  toPublicJSON() {
    return {
      id: this.id,
      ownerId: this.ownerId,
      ownerName: this.ownerName,
      x: Math.round(this.x),
      y: Math.round(this.y),
      stallName: this.stallName,
      itemCount: this.items.length,
      isOpen: this.isOpen
    };
  }
}

module.exports = { Stall };
