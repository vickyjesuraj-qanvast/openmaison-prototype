ALTER TABLE `contracts` ADD `countersign_due_at` integer;--> statement-breakpoint
ALTER TABLE `contracts` ADD `countersigned_by` text;--> statement-breakpoint
ALTER TABLE `contracts` ADD `countersigned_at` integer;--> statement-breakpoint
ALTER TABLE `price_book_items` ADD `markup_follows_trade` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `quote_items` ADD `qty_text` text;--> statement-breakpoint
ALTER TABLE `quote_items` ADD `markup_pct` real;--> statement-breakpoint
ALTER TABLE `quote_items` ADD `markup_from` text;--> statement-breakpoint
ALTER TABLE `quote_items` ADD `cost_gst` text;--> statement-breakpoint
ALTER TABLE `quotes` ADD `countersign_due_at` integer;--> statement-breakpoint
ALTER TABLE `quotes` ADD `countersigned_by` text;--> statement-breakpoint
ALTER TABLE `quotes` ADD `countersigned_at` integer;--> statement-breakpoint
ALTER TABLE `quotes` ADD `approver_id` text;--> statement-breakpoint
ALTER TABLE `quotes` ADD `submit_note` text;