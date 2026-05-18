package com.pixelhall.tradecenter.entity;

import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.fasterxml.jackson.databind.ser.std.ToStringSerializer;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "trade_orders")
public class TradeOrder {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @JsonSerialize(using = ToStringSerializer.class)
    private Long id;

    @Column(name = "seller_id", nullable = false, length = 64)
    private String sellerId;

    @Column(name = "seller_name", nullable = false, length = 50)
    private String sellerName;

    @Column(name = "item_id", nullable = false)
    @JsonSerialize(using = ToStringSerializer.class)
    private Long itemId;

    @Column(name = "item_name", nullable = false, length = 100)
    private String itemName;

    @Column(name = "item_icon")
    private String itemIcon;

    @Column(nullable = false)
    private Integer price;

    @Column(nullable = false, length = 20)
    private String status = "ACTIVE";

    @Column(name = "buyer_id", length = 64)
    private String buyerId;

    @Column(name = "buyer_name", length = 50)
    private String buyerName;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
