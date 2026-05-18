#!/bin/bash

echo "========================================"
echo "  正在启动像素大厅游戏客户端..."
echo "========================================"

cd game-client

if [ ! -d "node_modules" ]; then
    echo "正在安装依赖..."
    npm install
fi

echo "启动游戏客户端 (端口: 5173)"
npm run dev
