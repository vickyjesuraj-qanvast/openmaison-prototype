CREATE TABLE `quote_payment_changes` (
	`id` text PRIMARY KEY NOT NULL,
	`quote_id` text NOT NULL,
	`kind` text NOT NULL,
	`status` text NOT NULL,
	`rows_json` text NOT NULL,
	`prev_json` text,
	`split_id` text,
	`note` text,
	`by_id` text,
	`at` integer NOT NULL,
	`answered_by` text,
	`answered_at` integer,
	`answer_note` text,
	FOREIGN KEY (`quote_id`) REFERENCES `quotes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `quote_payment_changes_quote_idx` ON `quote_payment_changes` (`quote_id`,`status`);--> statement-breakpoint
ALTER TABLE `payment_templates` ADD `under_minor` integer;--> statement-breakpoint
ALTER TABLE `payment_templates` ADD `under_basis` text;--> statement-breakpoint
ALTER TABLE `quotes` ADD `link_sent_at` integer;