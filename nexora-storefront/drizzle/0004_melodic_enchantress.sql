ALTER TABLE `orders` MODIFY COLUMN `paymentMethod` enum('cod','bank_transfer','card') NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `shippingProvider` enum('sl_post','domex');