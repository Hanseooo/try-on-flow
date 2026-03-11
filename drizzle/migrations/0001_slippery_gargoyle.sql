ALTER TABLE `avatars` ADD `is_validated` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `avatars` ADD `validation_reason` text;--> statement-breakpoint
ALTER TABLE `avatars` ADD `validated_at` text;