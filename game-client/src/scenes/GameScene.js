import Phaser from 'phaser';

const AVATAR_COLORS = [0xff6b6b, 0x4ecdc4, 0x45b7d1, 0xf9ca24, 0xa55eea, 0x26de81];

const TRADE_API_BASE = 'http://localhost:8080/api';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
    this.otherPlayers = new Map();
    this.stalls = new Map();
    this.stallSprites = new Map();
    this.chatMessages = [];
    this.isTradeOpen = false;
    this.isChatOpen = false;
    this.isStallPanelOpen = false;
    this.currentPlayerId = '';
    this.currentUsername = '';
    this.hasStall = false;
    this.myStall = null;
    this.marketOrders = [];
    this.myOrders = [];
    this.myInventory = [];
    this.marketStalls = [];
  }

  init(data) {
    this.socket = data.socket;
    this.playerData = data.playerData;
    this.worldConfig = data.worldConfig;
    this.username = data.username;
    this.currentPlayerId = data.playerData.id;
    this.currentUsername = data.username;
  }

  create() {
    this.createWorld();
    this.createPlayer();
    this.createCamera();
    this.setupControls();
    this.setupSocketEvents();
    this.createUI();
    
    this.socket.emit('get_players');
    this.socket.emit('get_stalls');
  }

  createWorld() {
    const { width, height } = this.worldConfig;
    
    const ground = this.add.rectangle(width / 2, height / 2, width, height, 0x2d3436);
    ground.setScrollFactor(0);

    const gridGraphics = this.add.graphics();
    gridGraphics.lineStyle(1, 0x4a5568, 0.3);
    for (let x = 0; x <= width; x += 40) {
      gridGraphics.lineBetween(x, 0, x, height);
    }
    for (let y = 0; y <= height; y += 40) {
      gridGraphics.lineBetween(0, y, width, y);
    }

    this.add.rectangle(200, 200, 100, 100, 0x74b9ff);
    this.add.text(170, 190, '商店', {
      fontFamily: 'Courier New',
      fontSize: '16px',
      color: '#ffffff'
    });

    this.add.rectangle(width - 200, 200, 100, 100, 0xfd79a8);
    this.add.text(width - 230, 190, '交易所', {
      fontFamily: 'Courier New',
      fontSize: '16px',
      color: '#ffffff'
    });

    this.add.rectangle(width / 2, 150, 150, 60, 0x00b894);
    this.add.text(width / 2 - 30, 135, '喷泉广场', {
      fontFamily: 'Courier New',
      fontSize: '18px',
      color: '#ffffff'
    });

    for (let i = 0; i < 20; i++) {
      const x = Phaser.Math.Between(50, width - 50);
      const y = Phaser.Math.Between(250, height - 50);
      this.add.rectangle(x, y, 16, 16, 0x6c5ce7);
    }
  }

  createPlayer() {
    this.player = this.add.rectangle(
      this.playerData.x,
      this.playerData.y,
      24,
      32,
      AVATAR_COLORS[this.playerData.avatar % AVATAR_COLORS.length]
    );
    this.player.setStrokeStyle(2, 0xffffff);

    this.playerName = this.add.text(
      this.playerData.x,
      this.playerData.y - 25,
      this.username,
      {
        fontFamily: 'Courier New',
        fontSize: '12px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 2
      }
    ).setOrigin(0.5);

    this.physics.add.existing(this.player);
    this.player.body.setCollideWorldBounds(true);
    this.player.body.setBoundsRectangle(
      new Phaser.Geom.Rectangle(0, 0, this.worldConfig.width, this.worldConfig.height)
    );

    this.keys = this.input.keyboard.addKeys({
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      e: Phaser.Input.Keyboard.KeyCodes.E,
      f: Phaser.Input.Keyboard.KeyCodes.F,
      enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
      escape: Phaser.Input.Keyboard.KeyCodes.ESC
    });
  }

  createCamera() {
    this.cameras.main.setBounds(0, 0, this.worldConfig.width, this.worldConfig.height);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.setZoom(1);
  }

  setupControls() {
    this.input.keyboard.on('keydown-E', () => {
      if (!this.isChatOpen && !this.isStallPanelOpen) {
        this.toggleTradePanel();
      }
    });

    this.input.keyboard.on('keydown-F', () => {
      if (!this.isChatOpen && !this.isTradeOpen) {
        this.toggleStallPanel();
      }
    });

    this.input.keyboard.on('keydown-ENTER', () => {
      if (this.isChatOpen) {
        this.sendChatMessage();
      } else {
        this.openChatInput();
      }
    });

    this.input.keyboard.on('keydown-ESC', () => {
      if (this.isTradeOpen) {
        this.toggleTradePanel();
      }
      if (this.isStallPanelOpen) {
        this.toggleStallPanel();
      }
      if (this.isChatOpen) {
        this.closeChatInput();
      }
    });

    this.moveDirection = { x: 0, y: 0 };
    this.speed = 150;
  }

  setupSocketEvents() {
    this.socket.on('state_update', (data) => {
      this.updateOtherPlayers(data.players);
      if (data.stalls) {
        this.updateStalls(data.stalls);
      }
    });

    this.socket.on('player_list', (players) => {
      this.updatePlayerList(players);
    });

    this.socket.on('player_left', (data) => {
      this.removeOtherPlayer(data.playerId);
    });

    this.socket.on('chat_message', (data) => {
      this.addChatMessage(data);
    });

    this.socket.on('stall_list', (stalls) => {
      this.updateAllStalls(stalls);
    });

    this.socket.on('stall_created', (data) => {
      if (data.stall.ownerId === this.currentPlayerId) {
        this.hasStall = true;
        this.myStall = data.stall;
      }
      this.addStall(data.stall);
    });

    this.socket.on('stall_closed', (data) => {
      if (this.myStall && this.myStall.id === data.stallId) {
        this.hasStall = false;
        this.myStall = null;
      }
      this.removeStall(data.stallId);
    });

    this.socket.on('stall_error', (data) => {
      alert(`操作失败: ${data.message}`);
    });
  }

  updateOtherPlayers(players) {
    const currentIds = new Set(players.map(p => p.id));

    for (const [id, playerObj] of this.otherPlayers) {
      if (!currentIds.has(id)) {
        playerObj.sprite.destroy();
        playerObj.name.destroy();
        this.otherPlayers.delete(id);
      }
    }

    for (const playerData of players) {
      if (playerData.id === this.socket.id) continue;

      let playerObj = this.otherPlayers.get(playerData.id);
      if (!playerObj) {
        const sprite = this.add.rectangle(
          playerData.x,
          playerData.y,
          24,
          32,
          AVATAR_COLORS[playerData.avatar % AVATAR_COLORS.length]
        );
        const name = this.add.text(
          playerData.x,
          playerData.y - 25,
          playerData.username,
          {
            fontFamily: 'Courier New',
            fontSize: '12px',
            color: '#aaaaaa',
            stroke: '#000000',
            strokeThickness: 2
          }
        ).setOrigin(0.5);

        this.otherPlayers.set(playerData.id, { sprite, name });
      } else {
        playerObj.sprite.setPosition(playerData.x, playerData.y);
        playerObj.name.setPosition(playerData.x, playerData.y - 25);
      }
    }
  }

  removeOtherPlayer(playerId) {
    const playerObj = this.otherPlayers.get(playerId);
    if (playerObj) {
      playerObj.sprite.destroy();
      playerObj.name.destroy();
      this.otherPlayers.delete(playerId);
    }
  }

  updatePlayerList(players) {
    const playerCount = players.length;
    if (this.onlineCountText) {
      this.onlineCountText.setText(`在线: ${playerCount}`);
    }
  }

  updateAllStalls(stalls) {
    const currentIds = new Set(stalls.map(s => s.id));

    for (const [id, spriteObj] of this.stallSprites) {
      if (!currentIds.has(id)) {
        spriteObj.container.destroy();
        this.stallSprites.delete(id);
        this.stalls.delete(id);
      }
    }

    for (const stall of stalls) {
      if (!this.stallSprites.has(stall.id)) {
        this.addStall(stall);
      }
    }
  }

  updateStalls(stalls) {
    const currentIds = new Set(stalls.map(s => s.id));

    for (const [id, spriteObj] of this.stallSprites) {
      if (!currentIds.has(id)) {
        spriteObj.container.destroy();
        this.stallSprites.delete(id);
        this.stalls.delete(id);
      }
    }

    for (const stall of stalls) {
      if (!this.stallSprites.has(stall.id)) {
        this.addStall(stall);
      } else {
        const spriteObj = this.stallSprites.get(stall.id);
        spriteObj.container.setPosition(stall.x, stall.y);
        spriteObj.nameText.setPosition(stall.x, stall.y - 50);
      }
    }
  }

  addStall(stall) {
    this.stalls.set(stall.id, stall);

    const container = this.add.container(stall.x, stall.y);
    
    const building = this.add.rectangle(0, 0, 64, 64, 0xff6b6b);
    building.setStrokeStyle(3, 0xffffff);
    container.add(building);

    const roof = this.add.rectangle(0, -40, 80, 20, 0xe74c3c);
    container.add(roof);

    const sign = this.add.rectangle(0, 15, 50, 20, 0xf1c40f);
    container.add(sign);

    const signText = this.add.text(0, 15, '出售', {
      fontFamily: 'Courier New',
      fontSize: '12px',
      color: '#000000'
    }).setOrigin(0.5);
    container.add(signText);

    const nameText = this.add.text(stall.x, stall.y - 50, stall.stallName, {
      fontFamily: 'Courier New',
      fontSize: '12px',
      color: '#ffd700',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5);

    const ownerText = this.add.text(stall.x, stall.y + 45, stall.ownerName, {
      fontFamily: 'Courier New',
      fontSize: '10px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5);

    container.setSize(64, 64);
    container.setInteractive({ useHandCursor: true });

    container.on('pointerdown', () => {
      this.openStallDetail(stall);
    });

    this.stallSprites.set(stall.id, { container, nameText, ownerText, stall });
  }

  removeStall(stallId) {
    const spriteObj = this.stallSprites.get(stallId);
    if (spriteObj) {
      spriteObj.container.destroy();
      spriteObj.nameText.destroy();
      spriteObj.ownerText.destroy();
      this.stallSprites.delete(stallId);
      this.stalls.delete(stallId);
    }
  }

  createUI() {
    this.add.rectangle(80, 30, 160, 50, 0x000000, 0.7).setScrollFactor(0);
    this.onlineCountText = this.add.text(20, 20, '在线: 1', {
      fontFamily: 'Courier New',
      fontSize: '16px',
      color: '#00ff88'
    }).setScrollFactor(0);

    this.add.rectangle(this.cameras.main.width - 80, 30, 160, 50, 0x000000, 0.7).setScrollFactor(0);
    this.add.text(this.cameras.main.width - 155, 20, '[E] 交易所', {
      fontFamily: 'Courier New',
      fontSize: '14px',
      color: '#ffd700'
    }).setScrollFactor(0);

    this.add.rectangle(this.cameras.main.width - 80, 70, 160, 50, 0x000000, 0.7).setScrollFactor(0);
    this.add.text(this.cameras.main.width - 155, 60, '[Enter] 聊天', {
      fontFamily: 'Courier New',
      fontSize: '14px',
      color: '#87ceeb'
    }).setScrollFactor(0);

    this.add.rectangle(this.cameras.main.width - 80, 110, 160, 50, 0x000000, 0.7).setScrollFactor(0);
    this.add.text(this.cameras.main.width - 155, 100, '[F] 摆摊', {
      fontFamily: 'Courier New',
      fontSize: '14px',
      color: '#ff6b6b'
    }).setScrollFactor(0);

    this.add.rectangle(100, this.cameras.main.height - 30, 200, 40, 0x000000, 0.7).setScrollFactor(0);
    this.add.text(20, this.cameras.main.height - 42, 'WASD 移动', {
      fontFamily: 'Courier New',
      fontSize: '14px',
      color: '#ffffff'
    }).setScrollFactor(0);

    this.chatContainer = this.add.container(20, this.cameras.main.height - 200).setScrollFactor(0);
    this.chatBackground = this.add.rectangle(0, 0, 350, 150, 0x000000, 0.8).setOrigin(0, 0);
    this.chatContainer.add(this.chatBackground);
    this.chatTexts = [];

    this.createTradePanel();
    this.createChatInput();
    this.createStallPanel();
    this.createStallDetailPanel();
  }

  createChatInput() {
    this.chatInputBg = this.add.rectangle(
      this.cameras.main.width / 2,
      this.cameras.main.height - 40,
      500,
      40,
      0x000000,
      0.9
    ).setScrollFactor(0).setVisible(false);

    this.chatInputText = this.add.text(
      this.cameras.main.width / 2 - 240,
      this.cameras.main.height - 50,
      '',
      {
        fontFamily: 'Courier New',
        fontSize: '16px',
        color: '#ffffff'
      }
    ).setScrollFactor(0).setVisible(false);
  }

  openChatInput() {
    this.isChatOpen = true;
    this.chatInputBg.setVisible(true);
    this.chatInputText.setVisible(true);
    this.chatInputContent = '';

    this.chatInputHandler = (event) => {
      if (event.key === 'Backspace') {
        this.chatInputContent = this.chatInputContent.slice(0, -1);
      } else if (event.key.length === 1 && this.chatInputContent.length < 50) {
        this.chatInputContent += event.key;
      }
      this.chatInputText.setText(this.chatInputContent + '_');
    };

    this.input.keyboard.on('keydown', this.chatInputHandler);
  }

  closeChatInput() {
    this.isChatOpen = false;
    this.chatInputBg.setVisible(false);
    this.chatInputText.setVisible(false);
    this.input.keyboard.off('keydown', this.chatInputHandler);
  }

  sendChatMessage() {
    if (this.chatInputContent && this.chatInputContent.trim()) {
      this.socket.emit('player_chat', { message: this.chatInputContent.trim() });
    }
    this.closeChatInput();
  }

  addChatMessage(data) {
    this.chatMessages.push(data);
    if (this.chatMessages.length > 5) {
      this.chatMessages.shift();
    }
    this.updateChatDisplay();
  }

  updateChatDisplay() {
    this.chatTexts.forEach(t => t.destroy());
    this.chatTexts = [];

    this.chatMessages.forEach((msg, index) => {
      const text = this.add.text(
        10,
        10 + index * 25,
        `${msg.username}: ${msg.message}`,
        {
          fontFamily: 'Courier New',
          fontSize: '12px',
          color: '#ffffff'
        }
      ).setOrigin(0, 0);
      this.chatContainer.add(text);
      this.chatTexts.push(text);
    });
  }

  createTradePanel() {
    this.tradePanel = this.add.container(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2
    ).setScrollFactor(0).setVisible(false);

    this.tradeBg = this.add.rectangle(0, 0, 600, 500, 0x1a1a2e, 0.95);
    this.tradeBg.setStrokeStyle(3, 0xffd700);
    this.tradePanel.add(this.tradeBg);

    this.tradeTitle = this.add.text(0, -220, '🏪 道具交易中心', {
      fontFamily: 'Courier New',
      fontSize: '24px',
      color: '#ffd700'
    }).setOrigin(0.5);
    this.tradePanel.add(this.tradeTitle);

    this.tradeCloseBtn = this.add.rectangle(260, -220, 40, 40, 0xe74c3c)
      .setInteractive({ useHandCursor: true });
    this.tradePanel.add(this.tradeCloseBtn);
    this.tradeCloseBtn.on('pointerdown', () => this.toggleTradePanel());

    this.closeBtnText = this.add.text(260, -220, 'X', {
      fontFamily: 'Courier New',
      fontSize: '20px',
      color: '#ffffff'
    }).setOrigin(0.5);
    this.tradePanel.add(this.closeBtnText);

    this.tabs = ['市场', '我的挂单', '上架道具'];
    this.tabButtons = [];
    this.tabs.forEach((tab, index) => {
      const btn = this.add.rectangle(-200 + index * 200, -160, 180, 40, 0x3498db)
        .setInteractive({ useHandCursor: true });
      const text = this.add.text(-200 + index * 200, -160, tab, {
        fontFamily: 'Courier New',
        fontSize: '14px',
        color: '#ffffff'
      }).setOrigin(0.5);
      this.tradePanel.add(btn);
      this.tradePanel.add(text);
      this.tabButtons.push({ btn, text, tab });

      btn.on('pointerdown', () => this.switchTab(tab));
    });

    this.tabContent = this.add.container(0, 0);
    this.tradePanel.add(this.tabContent);

    this.switchTab('市场');
  }

  switchTab(tabName) {
    this.tabContent.removeAll(true);
    this.currentTab = tabName;

    this.tabButtons.forEach(({ btn, text }) => {
      if (text.text === tabName) {
        btn.fillColor = 0x27ae60;
      } else {
        btn.fillColor = 0x3498db;
      }
    });

    if (tabName === '市场') {
      this.renderMarketTab();
    } else if (tabName === '我的挂单') {
      this.renderMyOrdersTab();
    } else if (tabName === '上架道具') {
      this.renderSellTab();
    }
  }

  renderMarketTab() {
    if (this.marketOrders.length === 0) {
      const emptyText = this.add.text(0, 0, '暂无出售中的道具', {
        fontFamily: 'Courier New',
        fontSize: '18px',
        color: '#95a5a6'
      }).setOrigin(0.5);
      this.tabContent.add(emptyText);
      return;
    }

    const displayOrders = this.marketOrders.slice(0, 6);
    displayOrders.forEach((order, index) => {
      const y = -100 + index * 60;
      
      const itemBg = this.add.rectangle(0, y, 500, 50, 0x2c3e50);
      this.tabContent.add(itemBg);

      const itemIcon = this.add.rectangle(-220, y, 32, 32, 0x9b59b6);
      this.tabContent.add(itemIcon);

      const itemName = this.add.text(-170, y, order.itemName, {
        fontFamily: 'Courier New',
        fontSize: '14px',
        color: '#ffffff'
      }).setOrigin(0, 0.5);
      this.tabContent.add(itemName);

      const sellerName = this.add.text(-170, y + 15, `卖家: ${order.sellerName}`, {
        fontFamily: 'Courier New',
        fontSize: '10px',
        color: '#95a5a6'
      }).setOrigin(0, 0.5);
      this.tabContent.add(sellerName);

      const priceText = this.add.text(100, y, `${order.price} 金币`, {
        fontFamily: 'Courier New',
        fontSize: '16px',
        color: '#f1c40f'
      }).setOrigin(0, 0.5);
      this.tabContent.add(priceText);

      const buyBtn = this.add.rectangle(200, y, 80, 30, 0x27ae60)
        .setInteractive({ useHandCursor: true });
      this.tabContent.add(buyBtn);
      
      const buyText = this.add.text(200, y, '购买', {
        fontFamily: 'Courier New',
        fontSize: '12px',
        color: '#ffffff'
      }).setOrigin(0.5);
      this.tabContent.add(buyText);

      buyBtn.on('pointerdown', async () => {
        const result = await this.buyOrder(order.id);
        if (result.code === 200) {
          alert(`购买 ${order.itemName} 成功！`);
          this.loadTradeData();
        } else {
          alert(`购买失败: ${result.message}`);
        }
      });
    });
  }

  renderMyOrdersTab() {
    if (this.myOrders.length === 0) {
      const emptyText = this.add.text(0, 0, '暂无挂单', {
        fontFamily: 'Courier New',
        fontSize: '18px',
        color: '#95a5a6'
      }).setOrigin(0.5);
      this.tabContent.add(emptyText);
      return;
    }

    const statusMap = {
      'ACTIVE': '出售中',
      'COMPLETED': '已售出',
      'CANCELLED': '已取消'
    };

    const displayOrders = this.myOrders.slice(0, 6);
    displayOrders.forEach((order, index) => {
      const y = -100 + index * 60;
      
      const itemBg = this.add.rectangle(0, y, 500, 50, 0x2c3e50);
      this.tabContent.add(itemBg);

      const itemIcon = this.add.rectangle(-220, y, 32, 32, 0xe67e22);
      this.tabContent.add(itemIcon);

      const itemName = this.add.text(-170, y, order.itemName, {
        fontFamily: 'Courier New',
        fontSize: '14px',
        color: '#ffffff'
      }).setOrigin(0, 0.5);
      this.tabContent.add(itemName);

      const statusDisplay = statusMap[order.status] || order.status;
      const statusText = this.add.text(-170, y + 15, statusDisplay, {
        fontFamily: 'Courier New',
        fontSize: '10px',
        color: order.status === 'ACTIVE' ? '#27ae60' : '#95a5a6'
      }).setOrigin(0, 0.5);
      this.tabContent.add(statusText);

      const priceText = this.add.text(100, y, `${order.price} 金币`, {
        fontFamily: 'Courier New',
        fontSize: '16px',
        color: '#f1c40f'
      }).setOrigin(0, 0.5);
      this.tabContent.add(priceText);

      if (order.status === 'ACTIVE') {
        const cancelBtn = this.add.rectangle(200, y, 80, 30, 0xe74c3c)
          .setInteractive({ useHandCursor: true });
        this.tabContent.add(cancelBtn);
        
        const cancelText = this.add.text(200, y, '取消', {
          fontFamily: 'Courier New',
          fontSize: '12px',
          color: '#ffffff'
        }).setOrigin(0.5);
        this.tabContent.add(cancelText);

        cancelBtn.on('pointerdown', async () => {
          const result = await this.cancelOrder(order.id);
          if (result.code === 200) {
            alert('取消成功');
            this.loadTradeData();
          } else {
            alert(`取消失败: ${result.message}`);
          }
        });
      }
    });
  }

  renderSellTab() {
    const title = this.add.text(0, -120, '选择要上架的道具', {
      fontFamily: 'Courier New',
      fontSize: '18px',
      color: '#ffffff'
    }).setOrigin(0.5);
    this.tabContent.add(title);

    if (this.myInventory.length === 0) {
      const emptyText = this.add.text(0, 0, '背包为空', {
        fontFamily: 'Courier New',
        fontSize: '16px',
        color: '#95a5a6'
      }).setOrigin(0.5);
      this.tabContent.add(emptyText);
      return;
    }

    const displayItems = this.myInventory.slice(0, 5);
    displayItems.forEach((item, index) => {
      const y = -60 + index * 50;
      
      const itemBg = this.add.rectangle(0, y, 400, 40, 0x34495e)
        .setInteractive({ useHandCursor: true });
      this.tabContent.add(itemBg);

      const itemIcon = this.add.rectangle(-170, y, 24, 24, 0x1abc9c);
      this.tabContent.add(itemIcon);

      const itemName = this.add.text(-130, y, item.itemName, {
        fontFamily: 'Courier New',
        fontSize: '14px',
        color: '#ffffff'
      }).setOrigin(0, 0.5);
      this.tabContent.add(itemName);

      const quantityText = this.add.text(80, y, `x${item.quantity}`, {
        fontFamily: 'Courier New',
        fontSize: '12px',
        color: '#95a5a6'
      }).setOrigin(0, 0.5);
      this.tabContent.add(quantityText);

      itemBg.on('pointerdown', async () => {
        const price = prompt('请输入出售价格:', '100');
        if (price && !isNaN(price) && parseInt(price) > 0) {
          const result = await this.createOrder(item, parseInt(price));
          if (result.code === 200) {
            alert(`已上架 ${item.itemName}，价格: ${price} 金币`);
            this.loadTradeData();
          } else {
            alert(`上架失败: ${result.message}`);
          }
        }
      });
    });
  }

  async fetchMarketOrders() {
    try {
      const response = await fetch(`${TRADE_API_BASE}/trade/orders`);
      const data = await response.json();
      if (data.code === 200) {
        this.marketOrders = data.data;
      }
    } catch (error) {
      console.error('获取市场订单失败:', error);
      this.marketOrders = [];
    }
  }

  async fetchMyOrders() {
    try {
      const response = await fetch(`${TRADE_API_BASE}/trade/orders/seller/${this.currentPlayerId}`);
      const data = await response.json();
      if (data.code === 200) {
        this.myOrders = data.data;
      }
    } catch (error) {
      console.error('获取我的订单失败:', error);
      this.myOrders = [];
    }
  }

  async fetchMyInventory() {
    try {
      const response = await fetch(`${TRADE_API_BASE}/inventory/${this.currentPlayerId}`);
      const data = await response.json();
      if (data.code === 200) {
        this.myInventory = data.data;
      }
    } catch (error) {
      console.error('获取背包数据失败:', error);
      this.myInventory = [];
    }
  }

  async createOrder(item, price) {
    try {
      const response = await fetch(`${TRADE_API_BASE}/trade/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sellerId: this.currentPlayerId,
          sellerName: this.currentUsername,
          itemId: item.itemId,
          itemName: item.itemName,
          itemIcon: item.itemIcon,
          price: price
        })
      });
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('创建订单失败:', error);
      return { code: 500, message: '网络错误' };
    }
  }

  async buyOrder(orderId) {
    try {
      const response = await fetch(`${TRADE_API_BASE}/trade/orders/${orderId}/buy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          buyerId: this.currentPlayerId,
          buyerName: this.currentUsername
        })
      });
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('购买订单失败:', error);
      return { code: 500, message: '网络错误' };
    }
  }

  async cancelOrder(orderId) {
    try {
      const response = await fetch(`${TRADE_API_BASE}/trade/orders/${orderId}/cancel?sellerId=${this.currentPlayerId}`, {
        method: 'POST'
      });
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('取消订单失败:', error);
      return { code: 500, message: '网络错误' };
    }
  createStallPanel() {
    this.stallPanel = this.add.container(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2
    ).setScrollFactor(0).setVisible(false);

    this.stallBg = this.add.rectangle(0, 0, 500, 400, 0x1a1a2e, 0.95);
    this.stallBg.setStrokeStyle(3, 0xff6b6b);
    this.stallPanel.add(this.stallBg);

    this.stallTitle = this.add.text(0, -160, '🏪 摆摊管理', {
      fontFamily: 'Courier New',
      fontSize: '24px',
      color: '#ff6b6b'
    }).setOrigin(0.5);
    this.stallPanel.add(this.stallTitle);

    this.stallCloseBtn = this.add.rectangle(210, -160, 40, 40, 0xe74c3c)
      .setInteractive({ useHandCursor: true });
    this.stallPanel.add(this.stallCloseBtn);
    this.stallCloseBtn.on('pointerdown', () => this.toggleStallPanel());

    this.stallCloseText = this.add.text(210, -160, 'X', {
      fontFamily: 'Courier New',
      fontSize: '20px',
      color: '#ffffff'
    }).setOrigin(0.5);
    this.stallPanel.add(this.stallCloseText);

    this.stallContent = this.add.container(0, 0);
    this.stallPanel.add(this.stallContent);
  }

  renderStallPanel() {
    this.stallContent.removeAll(true);

    if (this.hasStall && this.myStall) {
      const infoText = this.add.text(0, -80, `您的摊位: ${this.myStall.stallName}`, {
        fontFamily: 'Courier New',
        fontSize: '18px',
        color: '#ffffff'
      }).setOrigin(0.5);
      this.stallContent.add(infoText);

      const posText = this.add.text(0, -40, `位置: (${this.myStall.x}, ${this.myStall.y})`, {
        fontFamily: 'Courier New',
        fontSize: '14px',
        color: '#95a5a6'
      }).setOrigin(0.5);
      this.stallContent.add(posText);

      const itemCountText = this.add.text(0, 0, `商品数量: ${this.myStall.itemCount || 0}`, {
        fontFamily: 'Courier New',
        fontSize: '14px',
        color: '#f1c40f'
      }).setOrigin(0.5);
      this.stallContent.add(itemCountText);

      const closeBtn = this.add.rectangle(0, 60, 200, 50, 0xe74c3c)
        .setInteractive({ useHandCursor: true });
      this.stallContent.add(closeBtn);

      const closeText = this.add.text(0, 60, '收摊', {
        fontFamily: 'Courier New',
        fontSize: '18px',
        color: '#ffffff'
      }).setOrigin(0.5);
      this.stallContent.add(closeText);

      closeBtn.on('pointerdown', async () => {
        if (confirm('确定要收摊吗？所有未售出的商品将退回背包。')) {
          this.socket.emit('close_stall');
          this.toggleStallPanel();
        }
      });
    } else {
      const infoText = this.add.text(0, -80, '您还没有摊位', {
        fontFamily: 'Courier New',
        fontSize: '18px',
        color: '#95a5a6'
      }).setOrigin(0.5);
      this.stallContent.add(infoText);

      const hintText = this.add.text(0, -40, '移动到合适位置后点击下方按钮摆摊', {
        fontFamily: 'Courier New',
        fontSize: '12px',
        color: '#7f8c8d'
      }).setOrigin(0.5);
      this.stallContent.add(hintText);

      const stallNameLabel = this.add.text(-180, 20, '摊位名称:', {
        fontFamily: 'Courier New',
        fontSize: '14px',
        color: '#ffffff'
      }).setOrigin(0, 0.5);
      this.stallContent.add(stallNameLabel);

      this.stallNameInputBg = this.add.rectangle(20, 20, 200, 40, 0x34495e);
      this.stallContent.add(this.stallNameInputBg);

      this.stallNameValue = '';
      this.stallNameText = this.add.text(20, 20, '点击输入名称', {
        fontFamily: 'Courier New',
        fontSize: '14px',
        color: '#95a5a6'
      }).setOrigin(0.5);
      this.stallContent.add(this.stallNameText);

      this.stallNameInputBg.setInteractive({ useHandCursor: true });
      this.stallNameInputBg.on('pointerdown', () => {
        const name = prompt('请输入摊位名称:', `${this.currentUsername}的摊位`);
        if (name) {
          this.stallNameValue = name;
          this.stallNameText.setText(name);
          this.stallNameText.setColor('#ffffff');
        }
      });

      const createBtn = this.add.rectangle(0, 90, 200, 50, 0x27ae60)
        .setInteractive({ useHandCursor: true });
      this.stallContent.add(createBtn);

      const createText = this.add.text(0, 90, '在此处摆摊', {
        fontFamily: 'Courier New',
        fontSize: '18px',
        color: '#ffffff'
      }).setOrigin(0.5);
      this.stallContent.add(createText);

      createBtn.on('pointerdown', () => {
        this.socket.emit('create_stall', {
          stallName: this.stallNameValue || `${this.currentUsername}的摊位`
        });
        this.toggleStallPanel();
      });
    }
  }

  toggleStallPanel() {
    this.isStallPanelOpen = !this.isStallPanelOpen;
    this.stallPanel.setVisible(this.isStallPanelOpen);
    if (this.isStallPanelOpen) {
      this.renderStallPanel();
    }
  }

  createStallDetailPanel() {
    this.stallDetailPanel = this.add.container(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2
    ).setScrollFactor(0).setVisible(false);

    this.stallDetailBg = this.add.rectangle(0, 0, 550, 500, 0x1a1a2e, 0.95);
    this.stallDetailBg.setStrokeStyle(3, 0xf1c40f);
    this.stallDetailPanel.add(this.stallDetailBg);

    this.stallDetailCloseBtn = this.add.rectangle(240, -210, 40, 40, 0xe74c3c)
      .setInteractive({ useHandCursor: true });
    this.stallDetailPanel.add(this.stallDetailCloseBtn);
    this.stallDetailCloseBtn.on('pointerdown', () => this.closeStallDetail());

    this.stallDetailCloseText = this.add.text(240, -210, 'X', {
      fontFamily: 'Courier New',
      fontSize: '20px',
      color: '#ffffff'
    }).setOrigin(0.5);
    this.stallDetailPanel.add(this.stallDetailCloseText);

    this.stallDetailContent = this.add.container(0, 0);
    this.stallDetailPanel.add(this.stallDetailContent);
  }

  async openStallDetail(stall) {
    this.stallDetailContent.removeAll(true);

    const titleText = this.add.text(0, -180, stall.stallName, {
      fontFamily: 'Courier New',
      fontSize: '24px',
      color: '#f1c40f'
    }).setOrigin(0.5);
    this.stallDetailContent.add(titleText);

    const ownerText = this.add.text(0, -140, `摊主: ${stall.ownerName}`, {
      fontFamily: 'Courier New',
      fontSize: '14px',
      color: '#95a5a6'
    }).setOrigin(0.5);
    this.stallDetailContent.add(ownerText);

    const loadingText = this.add.text(0, 0, '加载商品中...', {
      fontFamily: 'Courier New',
      fontSize: '16px',
      color: '#95a5a6'
    }).setOrigin(0.5);
    this.stallDetailContent.add(loadingText);

    this.stallDetailPanel.setVisible(true);

    try {
      const response = await fetch(`${TRADE_API_BASE}/market/stalls/${stall.id}`);
      const data = await response.json();
      
      this.stallDetailContent.removeAll(true);
      
      const title = this.add.text(0, -180, stall.stallName, {
        fontFamily: 'Courier New',
        fontSize: '24px',
        color: '#f1c40f'
      }).setOrigin(0.5);
      this.stallDetailContent.add(title);

      const owner = this.add.text(0, -140, `摊主: ${stall.ownerName}`, {
        fontFamily: 'Courier New',
        fontSize: '14px',
        color: '#95a5a6'
      }).setOrigin(0.5);
      this.stallDetailContent.add(owner);

      if (data.code === 200 && data.data.items && data.data.items.length > 0) {
        const items = data.data.items.slice(0, 6);
        items.forEach((item, index) => {
          const y = -80 + index * 55;
          
          const itemBg = this.add.rectangle(0, y, 450, 45, 0x2c3e50);
          this.stallDetailContent.add(itemBg);

          const itemIcon = this.add.rectangle(-190, y, 28, 28, 0x9b59b6);
          this.stallDetailContent.add(itemIcon);

          const itemName = this.add.text(-150, y, item.itemName, {
            fontFamily: 'Courier New',
            fontSize: '14px',
            color: '#ffffff'
          }).setOrigin(0, 0.5);
          this.stallDetailContent.add(itemName);

          const priceText = this.add.text(80, y, `${item.price} 金币`, {
            fontFamily: 'Courier New',
            fontSize: '16px',
            color: '#f1c40f'
          }).setOrigin(0, 0.5);
          this.stallDetailContent.add(priceText);

          const buyBtn = this.add.rectangle(180, y, 70, 30, 0x27ae60)
            .setInteractive({ useHandCursor: true });
          this.stallDetailContent.add(buyBtn);
          
          const buyText = this.add.text(180, y, '购买', {
            fontFamily: 'Courier New',
            fontSize: '12px',
            color: '#ffffff'
          }).setOrigin(0.5);
          this.stallDetailContent.add(buyText);

          buyBtn.on('pointerdown', async () => {
            try {
              const response = await fetch(`${TRADE_API_BASE}/market/stalls/items/${item.id}/buy`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                  buyerId: this.currentPlayerId,
                  buyerName: this.currentUsername
                })
              });
              const result = await response.json();
              if (result.code === 200) {
                alert('购买成功！');
                this.openStallDetail(stall);
              } else {
                alert(`购买失败: ${result.message}`);
              }
            } catch (e) {
              alert('购买失败，请稍后重试');
            }
          });
        });
      } else {
        const emptyText = this.add.text(0, 0, '摊主还没有上架商品', {
          fontFamily: 'Courier New',
          fontSize: '16px',
          color: '#95a5a6'
        }).setOrigin(0.5);
        this.stallDetailContent.add(emptyText);
      }
    } catch (e) {
      this.stallDetailContent.removeAll(true);
      const errorText = this.add.text(0, 0, '加载失败，请稍后重试', {
        fontFamily: 'Courier New',
        fontSize: '16px',
        color: '#e74c3c'
      }).setOrigin(0.5);
      this.stallDetailContent.add(errorText);
    }
  }

  closeStallDetail() {
    this.stallDetailPanel.setVisible(false);
  }

  toggleTradePanel() {
    this.isTradeOpen = !this.isTradeOpen;
    this.tradePanel.setVisible(this.isTradeOpen);
    if (this.isTradeOpen) {
      this.loadTradeData();
    }
  }

  async loadTradeData() {
    await Promise.all([
      this.fetchMarketOrders(),
      this.fetchMyOrders(),
      this.fetchMyInventory()
    ]);
    this.switchTab(this.currentTab || '市场');
  }

  update() {
    if (this.isTradeOpen || this.isChatOpen || this.isStallPanelOpen) {
      this.player.body.setVelocity(0, 0);
      return;
    }

    let velocityX = 0;
    let velocityY = 0;
    let direction = this.playerData.direction;

    if (this.keys.w.isDown) {
      velocityY = -this.speed;
      direction = 'up';
    }
    if (this.keys.s.isDown) {
      velocityY = this.speed;
      direction = 'down';
    }
    if (this.keys.a.isDown) {
      velocityX = -this.speed;
      direction = 'left';
    }
    if (this.keys.d.isDown) {
      velocityX = this.speed;
      direction = 'right';
    }

    this.player.body.setVelocity(velocityX, velocityY);
    this.playerName.setPosition(this.player.x, this.player.y - 25);

    if (velocityX !== 0 || velocityY !== 0) {
      this.socket.emit('player_move', {
        x: this.player.x,
        y: this.player.y,
        direction: direction
      });
    }
  }
}
