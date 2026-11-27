ALTER TABLE `cartItems` DROP INDEX `cartItems_cart_product_unique`;--> statement-breakpoint
ALTER TABLE `cartItems` ADD `color` varchar(80) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `orderItems` ADD `color` varchar(80);--> statement-breakpoint
ALTER TABLE `cartItems` ADD CONSTRAINT `cartItems_cart_product_color_unique` UNIQUE(`cartId`,`productId`,`color`);