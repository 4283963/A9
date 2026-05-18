package com.pixelhall.tradecenter.repository;

import com.pixelhall.tradecenter.entity.PlayerInventory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PlayerInventoryRepository extends JpaRepository<PlayerInventory, Long> {
    List<PlayerInventory> findByPlayerIdOrderByAcquiredAtDesc(String playerId);
    List<PlayerInventory> findByPlayerIdAndItemId(String playerId, Long itemId);
}
