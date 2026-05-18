# 像素大厅 - Pixel Hall

一个完整的像素风格虚拟大厅游戏项目，包含多人实时在线、状态同步和道具交易功能。

## 项目架构

```
pixel-hall-game/
├── game-server/          # Node.js + Socket.io 状态同步服务器
├── game-client/          # Phaser.js 游戏前端
├── trade-center/         # Java Spring Boot 道具交易中心
└── README.md             # 项目说明文档
```

## 功能特性

### 🎮 游戏前端 (Phaser.js)
- 像素风格的虚拟大厅场景
- WASD 键盘控制角色移动
- 实时显示其他在线玩家
- 聊天系统 (Enter 键打开)
- 道具交易所面板 (E 键打开)
- 相机跟随玩家

### 🔄 状态同步服务器 (Node.js + Socket.io)
- 45Hz 高频状态同步
- 九宫格 (AOI) 区域广播算法
- 玩家加入/离开管理
- 实时聊天消息广播
- 玩家坐标维护

### 🏪 道具交易中心 (Java Spring Boot + MySQL)
- 道具市场浏览
- 挂单出售功能
- 购买道具功能
- 订单管理 (出售中/已完成/已取消)
- 玩家背包系统
- RESTful API 接口

## 快速开始

### 环境要求
- Node.js >= 16
- Java >= 17
- MySQL >= 8.0
- Maven >= 3.8

### 1. 启动状态同步服务器

```bash
cd game-server
npm install
npm run dev
```
服务器将在 `http://localhost:3001` 启动

### 2. 启动游戏客户端

```bash
cd game-client
npm install
npm run dev
```
客户端将在 `http://localhost:5173` 启动

### 3. 启动道具交易中心

#### 配置数据库
创建 MySQL 数据库：
```sql
CREATE DATABASE pixel_hall_trade DEFAULT CHARACTER SET utf8mb4;
```

修改 `trade-center/src/main/resources/application.yml` 中的数据库连接信息。

#### 启动服务
```bash
cd trade-center
mvn spring-boot:run
```
API 将在 `http://localhost:8080/api` 启动

## 使用说明

### 游戏操作
- **W/A/S/D**: 控制角色上下左右移动
- **Enter**: 打开/发送聊天消息
- **E**: 打开/关闭道具交易所
- **ESC**: 关闭当前面板

### 交易中心 API

#### 获取市场订单
```
GET /api/trade/orders
```

#### 创建挂单
```
POST /api/trade/orders
Content-Type: application/json

{
  "sellerId": "player123",
  "sellerName": "玩家A",
  "itemId": 1,
  "itemName": "像素木桌",
  "price": 100
}
```

#### 购买订单
```
POST /api/trade/orders/{orderId}/buy
Content-Type: application/json

{
  "buyerId": "player456",
  "buyerName": "玩家B"
}
```

#### 取消订单
```
POST /api/trade/orders/{orderId}/cancel?sellerId=player123
```

#### 获取玩家背包
```
GET /api/inventory/{playerId}
```

#### 获取所有道具
```
GET /api/items
```

## 技术细节

### AOI 九宫格算法
游戏世界被划分为 100x100 像素的网格，每个玩家只能看到周围 5x5 网格内的其他玩家，有效减少了网络传输数据量。

### 状态同步频率
服务器以 45Hz 的频率向所有客户端广播 AOI 区域内的玩家状态，确保移动流畅性。

### 数据持久化
交易中心使用 JPA/Hibernate 进行 ORM 映射，支持自动建表和数据迁移。

## 项目结构

### game-server/
```
src/
├── index.js          # 服务器入口
├── config.js         # 配置文件
└── world/
    ├── GameWorld.js  # 游戏世界管理
    └── Player.js     # 玩家实体
```

### game-client/
```
src/
├── main.js           # 游戏入口
└── scenes/
    ├── LoginScene.js # 登录场景
    └── GameScene.js  # 游戏主场景
```

### trade-center/
```
src/main/java/com/pixelhall/tradecenter/
├── TradeCenterApplication.java
├── controller/       # REST 控制器
├── service/          # 业务逻辑
├── repository/       # 数据访问
├── entity/           # 实体类
└── dto/              # 数据传输对象
```

## 开发计划

- [ ] 添加角色动画和精灵图
- [ ] 实现好友系统
- [ ] 添加房间系统
- [ ] 实现道具穿戴和展示
- [ ] 添加音效和背景音乐
- [ ] 移动端适配

## License

MIT License
