package com.pixelhall.tradecenter.controller;

import com.pixelhall.tradecenter.dto.ApiResponse;
import com.pixelhall.tradecenter.dto.BuyOrderRequest;
import com.pixelhall.tradecenter.dto.CreateStallRequest;
import com.pixelhall.tradecenter.entity.Stall;
import com.pixelhall.tradecenter.entity.StallItem;
import com.pixelhall.tradecenter.service.StallService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/market/stalls")
public class StallController {

    @Autowired
    private StallService stallService;

    @GetMapping
    public ApiResponse<List<Map<String, Object>>> getActiveStalls() {
        List<Stall> stalls = stallService.getActiveStalls();
        List<Map<String, Object>> result = stalls.stream().map(stall -> {
            Map<String, Object> map = new HashMap<>();
            map.put("stallId", stall.getStallId());
            map.put("ownerId", stall.getOwnerId());
            map.put("ownerName", stall.getOwnerName());
            map.put("x", stall.getX());
            map.put("y", stall.getY());
            map.put("stallName", stall.getStallName());
            map.put("status", stall.getStatus());
            map.put("itemCount", stall.getItems().size());
            map.put("createdAt", stall.getCreatedAt());
            return map;
        }).collect(Collectors.toList());
        return ApiResponse.success(result);
    }

    @GetMapping("/{stallId}")
    public ApiResponse<Map<String, Object>> getStallDetail(@PathVariable String stallId) {
        return stallService.getStallByStallId(stallId)
                .map(stall -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("stallId", stall.getStallId());
                    map.put("ownerId", stall.getOwnerId());
                    map.put("ownerName", stall.getOwnerName());
                    map.put("x", stall.getX());
                    map.put("y", stall.getY());
                    map.put("stallName", stall.getStallName());
                    map.put("status", stall.getStatus());
                    map.put("createdAt", stall.getCreatedAt());
                    
                    List<StallItem> items = stallService.getStallItems(stall.getId());
                    List<Map<String, Object>> itemList = items.stream().map(item -> {
                        Map<String, Object> itemMap = new HashMap<>();
                        itemMap.put("id", item.getId());
                        itemMap.put("itemId", item.getItemId());
                        itemMap.put("itemName", item.getItemName());
                        itemMap.put("itemIcon", item.getItemIcon());
                        itemMap.put("price", item.getPrice());
                        return itemMap;
                    }).collect(Collectors.toList());
                    map.put("items", itemList);
                    
                    return ApiResponse.success(map);
                })
                .orElse(ApiResponse.error("摊位不存在"));
    }

    @GetMapping("/owner/{ownerId}")
    public ApiResponse<List<Stall>> getStallsByOwner(@PathVariable String ownerId) {
        return ApiResponse.success(stallService.getStallsByOwner(ownerId));
    }

    @PostMapping("/create")
    public ApiResponse<Stall> createStall(@Valid @RequestBody CreateStallRequest request) {
        try {
            Stall stall = stallService.createStall(request);
            return ApiResponse.success("摊位创建成功", stall);
        } catch (RuntimeException e) {
            return ApiResponse.error(e.getMessage());
        }
    }

    @PostMapping("/close")
    public ApiResponse<Stall> closeStall(@RequestBody Map<String, String> request) {
        String stallId = request.get("stallId");
        String ownerId = request.get("ownerId");
        try {
            Stall stall = stallService.closeStall(stallId, ownerId);
            return ApiResponse.success("摊位关闭成功", stall);
        } catch (RuntimeException e) {
            return ApiResponse.error(e.getMessage());
        }
    }

    @PostMapping("/items/{itemId}/buy")
    public ApiResponse<StallItem> purchaseStallItem(
            @PathVariable Long itemId,
            @Valid @RequestBody BuyOrderRequest request) {
        try {
            StallItem item = stallService.purchaseStallItem(
                    itemId,
                    request.getBuyerId(),
                    request.getBuyerName()
            );
            return ApiResponse.success("购买成功", item);
        } catch (RuntimeException e) {
            return ApiResponse.error(e.getMessage());
        }
    }
}
