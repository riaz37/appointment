/**
 * Custom API errors for consistent error handling
 */

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public code?: string
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      error: this.message,
      code: this.code,
      statusCode: this.statusCode,
    };
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message: string = "Unauthorized") {
    super(message, 401, "UNAUTHORIZED");
  }
}

export class ForbiddenError extends ApiError {
  constructor(message: string = "Forbidden") {
    super(message, 403, "FORBIDDEN");
  }
}

export class NotFoundError extends ApiError {
  constructor(message: string = "Not found") {
    super(message, 404, "NOT_FOUND");
  }
}

export class SubscriptionRequiredError extends ApiError {
  constructor(
    message: string = "Subscription required",
    public requiredTier?: string
  ) {
    super(message, 402, "SUBSCRIPTION_REQUIRED");
  }
}

export class PaymentRequiredError extends ApiError {
  constructor(message: string = "Payment required") {
    super(message, 402, "PAYMENT_REQUIRED");
  }
}

export class LimitExceededError extends ApiError {
  constructor(message: string = "Limit exceeded") {
    super(message, 429, "LIMIT_EXCEEDED");
  }
}

export class ValidationError extends ApiError {
  constructor(message: string = "Validation error", public fields?: Record<string, string>) {
    super(message, 400, "VALIDATION_ERROR");
  }
}

/**
 * Handle API errors and return appropriate response
 */
export function handleApiError(error: unknown): { status: number; body: any } {
  if (error instanceof ApiError) {
    return {
      status: error.statusCode,
      body: error.toJSON(),
    };
  }

  if (error instanceof Error) {
    // Handle known error types
    if (error.message === "Unauthorized") {
      return {
        status: 401,
        body: { error: "Unauthorized", code: "UNAUTHORIZED" },
      };
    }

    if (error.message === "Forbidden") {
      return {
        status: 403,
        body: { error: "Forbidden", code: "FORBIDDEN" },
      };
    }

    if (error.message.includes("subscription")) {
      return {
        status: 402,
        body: { error: error.message, code: "SUBSCRIPTION_REQUIRED" },
      };
    }

    return {
      status: 500,
      body: { error: error.message || "Internal server error" },
    };
  }

  return {
    status: 500,
    body: { error: "Internal server error" },
  };
}

