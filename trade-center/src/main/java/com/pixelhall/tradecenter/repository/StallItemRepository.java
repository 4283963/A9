package com.pixelhall.tradecenter.repository;

import com.pixelhall.tradecenter.entity.StallItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StallItemRepository extends JpaRepository<StallItem, Long> {
    List<StallItem> findByStallId(Long stallId);
    List<StallItem> findByStallIdAndStatus(Long stallId, String status);
    void deleteByStallId(Long stallId);
}
