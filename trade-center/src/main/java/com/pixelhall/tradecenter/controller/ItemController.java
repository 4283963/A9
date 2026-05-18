package com.pixelhall.tradecenter.controller;

import com.pixelhall.tradecenter.dto.ApiResponse;
import com.pixelhall.tradecenter.entity.Item;
import com.pixelhall.tradecenter.service.ItemService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/items")
public class ItemController {

    @Autowired
    private ItemService itemService;

    @GetMapping
    public ApiResponse<List<Item>> getAllItems() {
        return ApiResponse.success(itemService.getAllItems());
    }

    @GetMapping("/{id}")
    public ApiResponse<Item> getItemById(@PathVariable Long id) {
        Optional<Item> item = itemService.getItemById(id);
        if (item.isPresent()) {
            return ApiResponse.success(item.get());
        } else {
            return ApiResponse.error("道具不存在");
        }
    }

    @GetMapping("/category/{category}")
    public ApiResponse<List<Item>> getItemsByCategory(@PathVariable String category) {
        return ApiResponse.success(itemService.getItemsByCategory(category));
    }

    @GetMapping("/rarity/{rarity}")
    public ApiResponse<List<Item>> getItemsByRarity(@PathVariable Integer rarity) {
        return ApiResponse.success(itemService.getItemsByRarity(rarity));
    }

    @PostMapping
    public ApiResponse<Item> createItem(@RequestBody Item item) {
        Item created = itemService.createItem(item);
        return ApiResponse.success("道具创建成功", created);
    }
}
