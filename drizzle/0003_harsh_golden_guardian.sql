CREATE TABLE `ai_daily_usage` (
	`usageDay` varchar(10) NOT NULL,
	`requestCount` int NOT NULL DEFAULT 0,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `ai_daily_usage_usageDay` PRIMARY KEY(`usageDay`)
);
