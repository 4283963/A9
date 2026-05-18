package com.pixelhall.tradecenter.controller;

import com.pixelhall.tradecenter.dto.ApiResponse;
import com.pixelhall.tradecenter.entity.PlayerInventory;
import com.pixelhall.tradecenter.service.PlayerInventoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/inventory")
public class InventoryController {

    @Autowired
    private PlayerInventoryService playerInventoryService;

    @GetMapping("/{playerId}")
    public ApiResponse<List<PlayerInventory>> getPlayerInventory(@PathVariable String playerId) {
        return ApiResponse.success(playerInventoryService.getPlayerInventory(playerId));
    }

    @PostMapping("/{playerId}")
    public ApiResponse<PlayerInventory> addItem(
            @PathVariable String playerId,
            @RequestParam String playerName,
            @RequestParam Long itemId,
            @RequestParam String itemName,
            @RequestParam(required = false) String itemIcon) {
        PlayerInventory inventory = playerInventoryService.addItemToInventory(
                playerId, playerName, itemId, itemName, itemIcon);
        return ApiResponse.success("道具添加成功", inventory);
    }

    @DeleteMapping("/{playerId}/{itemId}")
    public ApiResponse<Void> removeItem(
            @PathVariable String playerId,
            @PathVariable Long itemId,
            @RequestParam(defaultValue = "1") int count) {
        try {
            playerInventoryService.removeItemFromInventory(playerId, itemId, count);
            return ApiResponse.success("道具移除成功", null);
        } catch (RuntimeException e) {
            return ApiResponse.error(e.getMessage());
        }
    }
}
