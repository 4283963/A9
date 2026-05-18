package com.pixelhall.tradecenter.service;

import com.pixelhall.tradecenter.entity.PlayerInventory;
import com.pixelhall.tradecenter.repository.PlayerInventoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PlayerInventoryService {

    @Autowired
    private PlayerInventoryRepository playerInventoryRepository;

    public List<PlayerInventory> getPlayerInventory(String playerId) {
        return playerInventoryRepository.findByPlayerIdOrderByAcquiredAtDesc(playerId);
    }

    public PlayerInventory addItemToInventory(String playerId, String playerName, Long itemId, String itemName, String itemIcon) {
        List<PlayerInventory> existingItems = playerInventoryRepository.findByPlayerIdAndItemId(playerId, itemId);
        
        if (!existingItems.isEmpty()) {
            PlayerInventory inventory = new PlayerInventory();
            inventory.setPlayerId(playerId);
            inventory.setPlayerName(playerName);
            inventory.setItemId(itemId);
            inventory.setItemName(itemName);
            inventory.setItemIcon(itemIcon);
            inventory.setQuantity(1);
            return playerInventoryRepository.save(inventory);
        } else {
            PlayerInventory inventory = existingItems.get(0);
            inventory.setQuantity(inventory.getQuantity() + 1);
            return playerInventoryRepository.save(inventory);
        }
    }

    public void removeItemFromInventory(String playerId, Long itemId, int count) {
        List<PlayerInventory> inventoryItems = playerInventoryRepository
                .findByPlayerIdAndItemId(playerId, itemId);
        
        if (inventoryItems.isEmpty()) {
            throw new RuntimeException("背包中没有该道具");
        }

        PlayerInventory inventoryItem = inventoryItems.get(0);
        if (inventoryItem.getQuantity() < count) {
            throw new RuntimeException("道具数量不足");
        }

        inventoryItem.setQuantity(inventoryItem.getQuantity() - count);
        if (inventoryItem.getQuantity() <= 0) {
            playerInventoryRepository.delete(inventoryItem);
        } else {
            playerInventoryRepository.save(inventoryItem);
        }
    }
}
