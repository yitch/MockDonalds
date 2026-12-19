CREATE TABLE `quotas` (
	`slot` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`until` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `until` ON `quotas` (`until`);--> statement-breakpoint
CREATE TABLE `rooms` (
	`id` text PRIMARY KEY NOT NULL,
	`invite` text,
	`host` text NOT NULL,
	`guest` text,
	`rev` integer NOT NULL,
	`expires` integer NOT NULL,
	`state` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rooms_invite_unique` ON `rooms` (`invite`);--> statement-breakpoint
CREATE INDEX `expiry` ON `rooms` (`expires`);