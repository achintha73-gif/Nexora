ALTER TABLE `orders` ADD `uploadToken` varchar(64);--> statement-breakpoint
ALTER TABLE `orders` ADD CONSTRAINT `orders_uploadToken_unique` UNIQUE(`uploadToken`);