CREATE TABLE `employee_accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`employeeId` int NOT NULL,
	`username` varchar(64) NOT NULL,
	`passwordHash` varchar(255) NOT NULL,
	`mustChangePassword` int NOT NULL DEFAULT 1,
	`isActive` int NOT NULL DEFAULT 1,
	`lastLoginAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `employee_accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `employee_accounts_employeeId_unique` UNIQUE(`employeeId`),
	CONSTRAINT `employee_accounts_username_unique` UNIQUE(`username`)
);
--> statement-breakpoint
CREATE TABLE `employee_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountId` int NOT NULL,
	`tokenHash` varchar(64) NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`revokedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `employee_sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `employee_sessions_tokenHash_unique` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
CREATE TABLE `hr_settings` (
	`id` int NOT NULL,
	`workStartTime` varchar(5) NOT NULL DEFAULT '09:00',
	`lateGraceMinutes` int NOT NULL DEFAULT 15,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `hr_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `attendance` ADD `checkInAt` timestamp;--> statement-breakpoint
ALTER TABLE `attendance` ADD `checkOutAt` timestamp;--> statement-breakpoint
ALTER TABLE `attendance` ADD `checkInLat` double;--> statement-breakpoint
ALTER TABLE `attendance` ADD `checkInLng` double;--> statement-breakpoint
ALTER TABLE `attendance` ADD `checkOutLat` double;--> statement-breakpoint
ALTER TABLE `attendance` ADD `checkOutLng` double;--> statement-breakpoint
ALTER TABLE `attendance` ADD `accuracyM` double;--> statement-breakpoint
ALTER TABLE `attendance` ADD `source` enum('manual','android') DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE `employee_accounts` ADD CONSTRAINT `employee_accounts_employeeId_employees_id_fk` FOREIGN KEY (`employeeId`) REFERENCES `employees`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `employee_sessions` ADD CONSTRAINT `employee_sessions_accountId_employee_accounts_id_fk` FOREIGN KEY (`accountId`) REFERENCES `employee_accounts`(`id`) ON DELETE no action ON UPDATE no action;