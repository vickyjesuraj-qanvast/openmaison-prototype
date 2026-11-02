CREATE TABLE `lead_rooms` (
	`id` text PRIMARY KEY NOT NULL,
	`lead_id` text NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`name` text NOT NULL,
	`level` text,
	`floor_m2` real,
	`wall_m2` real,
	`extra_json` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`lead_id`) REFERENCES `leads`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `lead_rooms_lead_idx` ON `lead_rooms` (`lead_id`);--> statement-breakpoint
ALTER TABLE `leads` ADD `area_measures` text;--> statement-breakpoint
ALTER TABLE `leads` ADD `area_rooms` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `price_book_items` ADD `lines_json` text;--> statement-breakpoint
ALTER TABLE `quote_items` ADD `qty_ref` text;