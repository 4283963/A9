package com.pixelhall.tradecenter.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class BuyOrderRequest {
    @NotBlank(message = "买家ID不能为空")
    private String buyerId;

    @NotBlank(message = "买家名称不能为空")
    private String buyerName;
}
