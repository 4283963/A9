package com.pixelhall.tradecenter.repository;

import com.pixelhall.tradecenter.entity.Item;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ItemRepository extends JpaRepository<Item, Long> {
    List<Item> findByCategory(String category);
    List<Item> findByRarity(Integer rarity);
}
