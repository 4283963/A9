#!/bin/bash

echo "========================================"
echo "  正在启动道具交易中心..."
echo "========================================"

cd trade-center

echo "请确保 MySQL 数据库已启动，并且已创建数据库 pixel_hall_trade"
echo "数据库配置文件: src/main/resources/application.yml"
echo ""

read -p "是否继续启动? (y/n) " -n 1 -r
echo ""
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 1
fi

echo "启动交易中心 (端口: 8080)"
mvn spring-boot:run
