import Phaser from 'phaser';
import { io } from 'socket.io-client';

export class LoginScene extends Phaser.Scene {
  constructor() {
    super('LoginScene');
  }

  create() {
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    this.add.rectangle(0, 0, 2560, 1440, 0x1a1a2e).setOrigin(0);

    const title = this.add.text(centerX, centerY - 200, '像素大厅', {
      fontFamily: 'Courier New',
      fontSize: '64px',
      color: '#00ff88',
      stroke: '#004422',
      strokeThickness: 4
    }).setOrigin(0.5).setScrollFactor(0);

    const subtitle = this.add.text(centerX, centerY - 130, 'PIXEL HALL', {
      fontFamily: 'Courier New',
      fontSize: '24px',
      color: '#888888'
    }).setOrigin(0.5).setScrollFactor(0);

    this.add.text(centerX, centerY - 50, '输入昵称:', {
      fontFamily: 'Courier New',
      fontSize: '20px',
      color: '#ffffff'
    }).setOrigin(0.5).setScrollFactor(0);

    const inputBg = this.add.rectangle(centerX, centerY, 300, 50, 0x333355)
      .setOrigin(0.5).setScrollFactor(0);
    inputBg.setStrokeStyle(2, 0x00ff88);

    this.usernameInput = this.add.text(centerX, centerY, '', {
      fontFamily: 'Courier New',
      fontSize: '24px',
      color: '#ffffff'
    }).setOrigin(0.5).setScrollFactor(0);

    this.username = '';
    this.input.keyboard.on('keydown', (event) => {
      if (event.key === 'Backspace') {
        this.username = this.username.slice(0, -1);
      } else if (event.key === 'Enter') {
        if (this.username.trim().length > 0) {
          this.login();
        }
      } else if (this.username.length < 12 && event.key.length === 1) {
        this.username += event.key;
      }
      this.usernameInput.setText(this.username + '_');
    });

    const loginBtn = this.add.rectangle(centerX, centerY + 80, 200, 50, 0x00aa55)
      .setOrigin(0.5).setScrollFactor(0)
      .setInteractive({ useHandCursor: true });

    this.add.text(centerX, centerY + 80, '进入大厅', {
      fontFamily: 'Courier New',
      fontSize: '20px',
      color: '#ffffff'
    }).setOrigin(0.5).setScrollFactor(0);

    loginBtn.on('pointerdown', () => {
      if (this.username.trim().length > 0) {
        this.login();
      }
    });

    this.add.text(centerX, centerY + 150, '按 Enter 或点击按钮进入', {
      fontFamily: 'Courier New',
      fontSize: '14px',
      color: '#666666'
    }).setOrigin(0.5).setScrollFactor(0);
  }

  login() {
    const socket = io('http://localhost:3001', {
      transports: ['websocket']
    });

    socket.on('connect', () => {
      socket.emit('player_join', {
        username: this.username.trim(),
        avatar: Math.floor(Math.random() * 4)
      });

      socket.on('player_joined', (data) => {
        this.scene.start('GameScene', {
          socket: socket,
          playerData: data.player,
          worldConfig: data.worldConfig,
          username: this.username.trim()
        });
      });
    });

    socket.on('connect_error', () => {
      alert('无法连接到服务器，请确保游戏服务器已启动！');
    });
  }
}
