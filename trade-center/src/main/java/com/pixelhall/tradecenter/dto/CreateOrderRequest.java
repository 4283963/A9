package com.pixelhall.tradecenter.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateOrderRequest {
    @NotBlank(message = "卖家ID不能为空")
    private String sellerId;

    @NotBlank(message = "卖家名称不能为空")
    private String sellerName;

    @NotNull(message = "道具ID不能为空")
    private Long itemId;

    @NotBlank(message = "道具名称不能为空")
    private String itemName;

    private String itemIcon;

    @NotNull(message = "价格不能为空")
    @Min(value = 1, message = "价格必须大于0")
    private Integer price;
}
