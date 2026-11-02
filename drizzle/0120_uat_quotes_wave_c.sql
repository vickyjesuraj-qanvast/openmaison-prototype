ALTER TABLE `quote_items` ADD `cost2_minor` integer;--> statement-breakpoint
ALTER TABLE `quote_items` ADD `markup2_minor` integer;--> statement-breakpoint
ALTER TABLE `quote_items` ADD `markup2_pct` real;--> statement-breakpoint
ALTER TABLE `quotes` ADD `grades_json` text;--> statement-breakpoint
ALTER TABLE `quotes` ADD `grade_pick` integer;--> statement-breakpoint
ALTER TABLE `quotes` ADD `grade_picked_at` integer;--> statement-breakpoint
ALTER TABLE `quotes` ADD `grade_picked_by` text;--> statement-breakpoint
ALTER TABLE `quotes` ADD `grade_marked_by` text;--> statement-breakpoint
ALTER TABLE `quotes` ADD `amount2_minor` integer;