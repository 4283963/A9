package com.pixelhall.tradecenter.service;

import com.pixelhall.tradecenter.dto.CreateStallRequest;
import com.pixelhall.tradecenter.entity.PlayerInventory;
import com.pixelhall.tradecenter.entity.Stall;
import com.pixelhall.tradecenter.entity.StallItem;
import com.pixelhall.tradecenter.repository.PlayerInventoryRepository;
import com.pixelhall.tradecenter.repository.StallItemRepository;
import com.pixelhall.tradecenter.repository.StallRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class StallService {

    @Autowired
    private StallRepository stallRepository;

    @Autowired
    private StallItemRepository stallItemRepository;

    @Autowired
    private PlayerInventoryRepository playerInventoryRepository;

    @Transactional
    public Stall createStall(CreateStallRequest request) {
        Optional<Stall> existingStall = stallRepository.findByOwnerIdAndStatus(request.getOwnerId(), "ACTIVE");
        if (existingStall.isPresent()) {
            throw new RuntimeException("您已经有一个活跃的摊位");
        }

        Stall stall = new Stall();
        stall.setStallId(request.getStallId());
        stall.setOwnerId(request.getOwnerId());
        stall.setOwnerName(request.getOwnerName());
        stall.setX(request.getX() != null ? request.getX() : 0);
        stall.setY(request.getY() != null ? request.getY() : 0);
        stall.setStallName(request.getStallName() != null ? request.getStallName() : request.getOwnerName() + "的摊位");
        stall.setStatus("ACTIVE");

        stall = stallRepository.save(stall);

        if (request.getItems() != null && !request.getItems().isEmpty()) {
            for (CreateStallRequest.StallItemRequest itemReq : request.getItems()) {
                if (itemReq.getInventoryId() != null) {
                    Optional<PlayerInventory> inventoryOpt = playerInventoryRepository.findById(itemReq.getInventoryId());
                    if (inventoryOpt.isPresent()) {
                        PlayerInventory inventory = inventoryOpt.get();
                        if (inventory.getQuantity() > 0) {
                            inventory.setQuantity(inventory.getQuantity() - 1);
                            if (inventory.getQuantity() <= 0) {
                                playerInventoryRepository.delete(inventory);
                            } else {
                                playerInventoryRepository.save(inventory);
                            }

                            StallItem stallItem = new StallItem();
                            stallItem.setStall(stall);
                            stallItem.setInventoryId(itemReq.getInventoryId());
                            stallItem.setItemId(itemReq.getItemId() != null ? itemReq.getItemId() : inventory.getItemId());
                            stallItem.setItemName(itemReq.getItemName() != null ? itemReq.getItemName() : inventory.getItemName());
                            stallItem.setItemIcon(itemReq.getItemIcon() != null ? itemReq.getItemIcon() : inventory.getItemIcon());
                            stallItem.setPrice(itemReq.getPrice() != null ? itemReq.getPrice() : java.math.BigDecimal.ZERO);
                            stallItem.setStatus("FROZEN");
                            stallItemRepository.save(stallItem);
                        }
                    }
                }
            }
        }

        return stall;
    }

    @Transactional
    public Stall closeStall(String stallId, String ownerId) {
        Optional<Stall> stallOpt = stallRepository.findByStallId(stallId);
        if (stallOpt.isEmpty()) {
            throw new RuntimeException("摊位不存在");
        }

        Stall stall = stallOpt.get();
        if (!stall.getOwnerId().equals(ownerId)) {
            throw new RuntimeException("只能关闭自己的摊位");
        }
        if (!"ACTIVE".equals(stall.getStatus())) {
            throw new RuntimeException("摊位已关闭");
        }

        List<StallItem> stallItems = stallItemRepository.findByStallIdAndStatus(stall.getId(), "FROZEN");
        for (StallItem stallItem : stallItems) {
            PlayerInventory inventory = new PlayerInventory();
            inventory.setPlayerId(stall.getOwnerId());
            inventory.setPlayerName(stall.getOwnerName());
            inventory.setItemId(stallItem.getItemId());
            inventory.setItemName(stallItem.getItemName());
            inventory.setItemIcon(stallItem.getItemIcon());
            inventory.setQuantity(1);
            playerInventoryRepository.save(inventory);

            stallItem.setStatus("RETURNED");
            stallItemRepository.save(stallItem);
        }

        stall.setStatus("CLOSED");
        stall.setClosedAt(LocalDateTime.now());
        return stallRepository.save(stall);
    }

    public List<Stall> getActiveStalls() {
        return stallRepository.findByStatusOrderByCreatedAtDesc("ACTIVE");
    }

    public Optional<Stall> getStallByStallId(String stallId) {
        return stallRepository.findByStallId(stallId);
    }

    public List<Stall> getStallsByOwner(String ownerId) {
        return stallRepository.findByOwnerIdOrderByCreatedAtDesc(ownerId);
    }

    public List<StallItem> getStallItems(Long stallId) {
        return stallItemRepository.findByStallIdAndStatus(stallId, "FROZEN");
    }

    @Transactional
    public StallItem purchaseStallItem(Long stallItemId, String buyerId, String buyerName) {
        Optional<StallItem> itemOpt = stallItemRepository.findById(stallItemId);
        if (itemOpt.isEmpty()) {
            throw new RuntimeException("商品不存在");
        }

        StallItem stallItem = itemOpt.get();
        if (!"FROZEN".equals(stallItem.getStatus())) {
            throw new RuntimeException("商品已售出或已下架");
        }

        Stall stall = stallItem.getStall();
        if (!"ACTIVE".equals(stall.getStatus())) {
            throw new RuntimeException("摊位已关闭");
        }

        PlayerInventory inventory = new PlayerInventory();
        inventory.setPlayerId(buyerId);
        inventory.setPlayerName(buyerName);
        inventory.setItemId(stallItem.getItemId());
        inventory.setItemName(stallItem.getItemName());
        inventory.setItemIcon(stallItem.getItemIcon());
        inventory.setQuantity(1);
        playerInventoryRepository.save(inventory);

        stallItem.setStatus("SOLD");
        return stallItemRepository.save(stallItem);
    }
}
