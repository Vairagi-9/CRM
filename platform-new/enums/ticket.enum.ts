// enums/ticket.enum.ts

// Ticket Status Enum (matches DB ticket_status)
export enum TicketStatus {
    OPEN = "open",
    IN_PROGRESS = "in_progress",
    ON_HOLD = "on_hold",
    RESOLVED = "resolved",
    CLOSED = "closed"
}

// Ticket Priority Enum (matches DB ticket_priority)
export enum TicketPriority {
    LOW = "low",
    MEDIUM = "medium",
    HIGH = "high",
    URGENT = "urgent"
}

// Department Enum (matches DB department_enum)
export enum Department {
    SALES = "sales",
    INSTALLATION = "installation",
    TECHNICAL = "technical",
    AFTER_SALES_SUPPORT = "after_sales_support",
    ACCOUNT_FINANCE = "account_finance",
    MANAGEMENT = "management",
    OTHER = "other"
}
