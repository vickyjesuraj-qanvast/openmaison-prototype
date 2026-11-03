CREATE TABLE `member_permission_exceptions` (
	`id` text PRIMARY KEY NOT NULL,
	`member_id` text NOT NULL,
	`perm_key` text NOT NULL,
	`allowed` integer NOT NULL,
	`updated_by` text,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `member_permission_exceptions_member_perm_idx` ON `member_permission_exceptions` (`member_id`,`perm_key`);--> statement-breakpoint
CREATE TABLE `quote_link_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`browser` text NOT NULL,
	`quote_id` text NOT NULL,
	`phone` text,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `quote_link_sessions_browser_idx` ON `quote_link_sessions` (`browser`,`quote_id`);--> statement-breakpoint
CREATE TABLE `role_permissions` (
	`id` text PRIMARY KEY NOT NULL,
	`role_key` text NOT NULL,
	`perm_key` text NOT NULL,
	`allowed` integer NOT NULL,
	`updated_by` text,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `role_permissions_role_perm_idx` ON `role_permissions` (`role_key`,`perm_key`);--> statement-breakpoint
CREATE TABLE `studio_roles` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`base_role` text NOT NULL,
	`copied_from` text,
	`created_by` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `members` ADD `custom_role_id` text;--> statement-breakpoint
ALTER TABLE `members` ADD `marketing_opt_in` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `members` ADD `marketing_opt_in_at` integer;--> statement-breakpoint
ALTER TABLE `price_book_items` ADD `sku` text;--> statement-breakpoint
ALTER TABLE `price_book_items` ADD `sub_category` text;--> statement-breakpoint
ALTER TABLE `price_book_items` ADD `internal_note` text;--> statement-breakpoint
ALTER TABLE `quote_items` ADD `discount_mode` text DEFAULT 'pct' NOT NULL;--> statement-breakpoint
ALTER TABLE `quote_items` ADD `discount_minor` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `quote_items` ADD `rate_e4` integer;--> statement-breakpoint
ALTER TABLE `quotes` ADD `total_round_step` integer;--> statement-breakpoint
ALTER TABLE `quotes` ADD `total_round_mode` text;--> statement-breakpoint
ALTER TABLE `quotes` ADD `trade_vendors_json` text;