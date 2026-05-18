package com.pixelhall.tradecenter.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import java.util.List;

@Data
public class CreateStallRequest {
    @NotBlank(message = "摊位ID不能为空")
    private String stallId;

    @NotBlank(message = "摊主ID不能为空")
    private String ownerId;

    @NotBlank(message = "摊主名称不能为空")
    private String ownerName;

    private Integer x;

    private Integer y;

    private String stallName;

    private List<StallItemRequest> items;

    @Data
    public static class StallItemRequest {
        private Long inventoryId;
        private Long itemId;
        private String itemName;
        private String itemIcon;
        private java.math.BigDecimal price;
    }
}
