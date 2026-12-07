CREATE TABLE `payroll` (
	`id` int AUTO_INCREMENT NOT NULL,
	`employeeId` int NOT NULL,
	`payMonth` varchar(7) NOT NULL,
	`baseSalary` int NOT NULL,
	`allowance` int NOT NULL DEFAULT 0,
	`deduction` int NOT NULL DEFAULT 0,
	`status` enum('draft','paid','void') NOT NULL DEFAULT 'draft',
	`note` varchar(240),
	`paidAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `payroll_id` PRIMARY KEY(`id`),
	CONSTRAINT `payroll_employee_month_unique` UNIQUE(`employeeId`,`payMonth`)
);
--> statement-breakpoint
ALTER TABLE `payroll` ADD CONSTRAINT `payroll_employeeId_employees_id_fk` FOREIGN KEY (`employeeId`) REFERENCES `employees`(`id`) ON DELETE no action ON UPDATE no action;