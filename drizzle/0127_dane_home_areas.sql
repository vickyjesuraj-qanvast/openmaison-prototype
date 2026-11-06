ALTER TABLE `lead_rooms` ADD `length_mm` real;--> statement-breakpoint
ALTER TABLE `lead_rooms` ADD `width_mm` real;--> statement-breakpoint
ALTER TABLE `lead_rooms` ADD `height_mm` real;--> statement-breakpoint
ALTER TABLE `lead_rooms` ADD `openings_m2` real;--> statement-breakpoint
ALTER TABLE `lead_rooms` ADD `floor_own` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `lead_rooms` ADD `wall_own` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `lead_rooms` ADD `source` text;--> statement-breakpoint
ALTER TABLE `leads` ADD `ceiling_mm` integer;--> statement-breakpoint
ALTER TABLE `leads` ADD `ceiling_levels` text;