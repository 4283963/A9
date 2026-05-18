package com.pixelhall.tradecenter.controller;

import com.pixelhall.tradecenter.dto.ApiResponse;
import com.pixelhall.tradecenter.dto.BuyOrderRequest;
import com.pixelhall.tradecenter.dto.CreateOrderRequest;
import com.pixelhall.tradecenter.entity.TradeOrder;
import com.pixelhall.tradecenter.service.TradeService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/trade")
public class TradeController {

    @Autowired
    private TradeService tradeService;

    @GetMapping("/orders")
    public ApiResponse<List<TradeOrder>> getActiveOrders() {
        return ApiResponse.success(tradeService.getActiveOrders());
    }

    @GetMapping("/orders/seller/{sellerId}")
    public ApiResponse<List<TradeOrder>> getOrdersBySeller(@PathVariable String sellerId) {
        return ApiResponse.success(tradeService.getOrdersBySeller(sellerId));
    }

    @GetMapping("/orders/seller/{sellerId}/active")
    public ApiResponse<List<TradeOrder>> getActiveOrdersBySeller(@PathVariable String sellerId) {
        return ApiResponse.success(tradeService.getActiveOrdersBySeller(sellerId));
    }

    @GetMapping("/orders/buyer/{buyerId}")
    public ApiResponse<List<TradeOrder>> getOrdersByBuyer(@PathVariable String buyerId) {
        return ApiResponse.success(tradeService.getOrdersByBuyer(buyerId));
    }

    @PostMapping("/orders")
    public ApiResponse<TradeOrder> createOrder(@Valid @RequestBody CreateOrderRequest request) {
        try {
            TradeOrder order = tradeService.createOrder(request);
            return ApiResponse.success("挂单成功", order);
        } catch (RuntimeException e) {
            return ApiResponse.error(e.getMessage());
        }
    }

    @PostMapping("/orders/{orderId}/buy")
    public ApiResponse<TradeOrder> buyOrder(
            @PathVariable Long orderId,
            @Valid @RequestBody BuyOrderRequest request) {
        try {
            TradeOrder order = tradeService.buyOrder(orderId, request.getBuyerId(), request.getBuyerName());
            return ApiResponse.success("购买成功", order);
        } catch (RuntimeException e) {
            return ApiResponse.error(e.getMessage());
        }
    }

    @PostMapping("/orders/{orderId}/cancel")
    public ApiResponse<TradeOrder> cancelOrder(
            @PathVariable Long orderId,
            @RequestParam String sellerId) {
        try {
            TradeOrder order = tradeService.cancelOrder(orderId, sellerId);
            return ApiResponse.success("取消成功", order);
        } catch (RuntimeException e) {
            return ApiResponse.error(e.getMessage());
        }
    }
}
