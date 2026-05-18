package com.pixelhall.tradecenter.repository;

import com.pixelhall.tradecenter.entity.Stall;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StallRepository extends JpaRepository<Stall, Long> {
    Optional<Stall> findByStallId(String stallId);
    Optional<Stall> findByOwnerIdAndStatus(String ownerId, String status);
    List<Stall> findByStatusOrderByCreatedAtDesc(String status);
    List<Stall> findByOwnerIdOrderByCreatedAtDesc(String ownerId);
}
