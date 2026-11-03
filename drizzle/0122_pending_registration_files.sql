CREATE TABLE `studio_registration_files` (
	`id` text PRIMARY KEY NOT NULL,
	`registration` text NOT NULL,
	`name` text NOT NULL,
	`mime` text NOT NULL,
	`size_bytes` integer NOT NULL,
	`data` text NOT NULL,
	`added_by` text,
	`added_at` integer NOT NULL,
	`removed_at` integer,
	`removed_by` text
);
--> statement-breakpoint
CREATE INDEX `studio_registration_files_reg_idx` ON `studio_registration_files` (`registration`,`removed_at`);