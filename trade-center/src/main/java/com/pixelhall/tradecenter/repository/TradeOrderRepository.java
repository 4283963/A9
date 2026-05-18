package com.pixelhall.tradecenter.repository;

import com.pixelhall.tradecenter.entity.TradeOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TradeOrderRepository extends JpaRepository<TradeOrder, Long> {
    List<TradeOrder> findByStatusOrderByCreatedAtDesc(String status);
    List<TradeOrder> findBySellerIdOrderByCreatedAtDesc(String sellerId);
    List<TradeOrder> findBySellerIdAndStatusOrderByCreatedAtDesc(String sellerId, String status);
    List<TradeOrder> findByBuyerIdOrderByCreatedAtDesc(String buyerId);
}
