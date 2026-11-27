CREATE TABLE `categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(180) NOT NULL,
	`name` varchar(120) NOT NULL,
	`isActive` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `categories_id` PRIMARY KEY(`id`),
	CONSTRAINT `categories_slug_unique` UNIQUE(`slug`),
	CONSTRAINT `categories_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
ALTER TABLE `products` ADD `brand` varchar(120);--> statement-breakpoint
ALTER TABLE `products` ADD `sku` varchar(120);--> statement-breakpoint
ALTER TABLE `products` ADD `imagesJson` text;--> statement-breakpoint
ALTER TABLE `products` ADD `variantsJson` text;--> statement-breakpoint
ALTER TABLE `products` ADD `tagsJson` text;--> statement-breakpoint
ALTER TABLE `products` ADD `featured` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `bestSeller` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `newArrival` int DEFAULT 0 NOT NULL;