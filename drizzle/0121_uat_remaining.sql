ALTER TABLE `project_milestones` ADD `variation_id` text;--> statement-breakpoint
ALTER TABLE `supplier_bills` ADD `check_of` text;--> statement-breakpoint
ALTER TABLE `supplier_bills` ADD `check_asked_by` text;--> statement-breakpoint
ALTER TABLE `supplier_bills` ADD `check_asked_at` integer;--> statement-breakpoint
ALTER TABLE `supplier_bills` ADD `check_note` text;--> statement-breakpoint
ALTER TABLE `supplier_bills` ADD `check_state` text;--> statement-breakpoint
ALTER TABLE `supplier_bills` ADD `check_answered_at` integer;--> statement-breakpoint
ALTER TABLE `supplier_bills` ADD `check_remark` text;--> statement-breakpoint
ALTER TABLE `supplier_bills` ADD `check_from_minor` integer;--> statement-breakpoint
ALTER TABLE `supplier_bills` ADD `check_log` text;