#!/bin/bash

echo "========================================"
echo "  正在启动像素大厅游戏服务器..."
echo "========================================"

cd game-server

if [ ! -d "node_modules" ]; then
    echo "正在安装依赖..."
    npm install
fi

echo "启动状态同步服务器 (端口: 3001)"
npm run dev
