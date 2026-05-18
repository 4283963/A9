package com.pixelhall.tradecenter.service;

import com.pixelhall.tradecenter.dto.CreateOrderRequest;
import com.pixelhall.tradecenter.entity.TradeOrder;
import com.pixelhall.tradecenter.entity.PlayerInventory;
import com.pixelhall.tradecenter.repository.TradeOrderRepository;
import com.pixelhall.tradecenter.repository.PlayerInventoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class TradeService {

    @Autowired
    private TradeOrderRepository tradeOrderRepository;

    @Autowired
    private PlayerInventoryRepository playerInventoryRepository;

    public List<TradeOrder> getActiveOrders() {
        return tradeOrderRepository.findByStatusOrderByCreatedAtDesc("ACTIVE");
    }

    public List<TradeOrder> getOrdersBySeller(String sellerId) {
        return tradeOrderRepository.findBySellerIdOrderByCreatedAtDesc(sellerId);
    }

    public List<TradeOrder> getActiveOrdersBySeller(String sellerId) {
        return tradeOrderRepository.findBySellerIdAndStatusOrderByCreatedAtDesc(sellerId, "ACTIVE");
    }

    public List<TradeOrder> getOrdersByBuyer(String buyerId) {
        return tradeOrderRepository.findByBuyerIdOrderByCreatedAtDesc(buyerId);
    }

    @Transactional
    public TradeOrder createOrder(CreateOrderRequest request) {
        List<PlayerInventory> inventoryItems = playerInventoryRepository
                .findByPlayerIdAndItemId(request.getSellerId(), request.getItemId());
        
        if (inventoryItems.isEmpty()) {
            throw new RuntimeException("背包中没有该道具");
        }

        PlayerInventory inventoryItem = inventoryItems.get(0);
        if (inventoryItem.getQuantity() <= 0) {
            throw new RuntimeException("道具数量不足");
        }

        inventoryItem.setQuantity(inventoryItem.getQuantity() - 1);
        if (inventoryItem.getQuantity() <= 0) {
            playerInventoryRepository.delete(inventoryItem);
        } else {
            playerInventoryRepository.save(inventoryItem);
        }

        TradeOrder order = new TradeOrder();
        order.setSellerId(request.getSellerId());
        order.setSellerName(request.getSellerName());
        order.setItemId(request.getItemId());
        order.setItemName(request.getItemName());
        order.setItemIcon(request.getItemIcon());
        order.setPrice(request.getPrice());
        order.setStatus("ACTIVE");

        return tradeOrderRepository.save(order);
    }

    @Transactional
    public TradeOrder buyOrder(Long orderId, String buyerId, String buyerName) {
        Optional<TradeOrder> orderOpt = tradeOrderRepository.findById(orderId);
        if (orderOpt.isEmpty()) {
            throw new RuntimeException("订单不存在");
        }

        TradeOrder order = orderOpt.get();
        if (!"ACTIVE".equals(order.getStatus())) {
            throw new RuntimeException("订单已完成或已取消");
        }

        if (order.getSellerId().equals(buyerId)) {
            throw new RuntimeException("不能购买自己的订单");
        }

        order.setStatus("COMPLETED");
        order.setBuyerId(buyerId);
        order.setBuyerName(buyerName);
        order.setCompletedAt(LocalDateTime.now());
        tradeOrderRepository.save(order);

        PlayerInventory inventory = new PlayerInventory();
        inventory.setPlayerId(buyerId);
        inventory.setPlayerName(buyerName);
        inventory.setItemId(order.getItemId());
        inventory.setItemName(order.getItemName());
        inventory.setItemIcon(order.getItemIcon());
        inventory.setQuantity(1);
        playerInventoryRepository.save(inventory);

        return order;
    }

    @Transactional
    public TradeOrder cancelOrder(Long orderId, String sellerId) {
        Optional<TradeOrder> orderOpt = tradeOrderRepository.findById(orderId);
        if (orderOpt.isEmpty()) {
            throw new RuntimeException("订单不存在");
        }

        TradeOrder order = orderOpt.get();
        if (!order.getSellerId().equals(sellerId)) {
            throw new RuntimeException("只能取消自己的订单");
        }

        if (!"ACTIVE".equals(order.getStatus())) {
            throw new RuntimeException("订单已完成或已取消");
        }

        order.setStatus("CANCELLED");
        tradeOrderRepository.save(order);

        PlayerInventory inventory = new PlayerInventory();
        inventory.setPlayerId(order.getSellerId());
        inventory.setPlayerName(order.getSellerName());
        inventory.setItemId(order.getItemId());
        inventory.setItemName(order.getItemName());
        inventory.setItemIcon(order.getItemIcon());
        inventory.setQuantity(1);
        playerInventoryRepository.save(inventory);

        return order;
    }
}
