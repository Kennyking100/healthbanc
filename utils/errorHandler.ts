import { useLogger } from '@/context/LogtailProvider';
import { Alert } from 'react-native';

// Error types
export enum ErrorType {
    Network = 'NETWORK_ERROR',
    Authentication = 'AUTH_ERROR',
    Validation = 'VALIDATION_ERROR',
    Server = 'SERVER_ERROR',
    Client = 'CLIENT_ERROR',
    Unknown = 'UNKNOWN_ERROR'
}

// Error severity levels
export enum ErrorSeverity {
    Low = 'LOW',
    Medium = 'MEDIUM',
    High = 'HIGH',
    Critical = 'CRITICAL'
}

interface ErrorMetadata {
    type: ErrorType;
    severity: ErrorSeverity;
    context?: Record<string, any>;
    shouldAlert?: boolean;
}

class GlobalErrorHandler {
    private static instance: GlobalErrorHandler;
    private logger: ReturnType<typeof useLogger>;

    private constructor(logger: ReturnType<typeof useLogger>) {
        this.logger = logger;
    }

    public static initialize(logger: ReturnType<typeof useLogger>): GlobalErrorHandler {
        if (!GlobalErrorHandler.instance) {
            GlobalErrorHandler.instance = new GlobalErrorHandler(logger);
        }
        return GlobalErrorHandler.instance;
    }

    public handleError(error: Error, metadata: ErrorMetadata): void {
        const errorInfo = this.extractErrorInfo(error);

        // Log the error with context using Logtail
        this.logger.log(errorInfo.message, 'error', {
            type: metadata.type,
            severity: metadata.severity,
            stack: errorInfo.stack,
            timestamp: new Date().toISOString(),
            ...metadata.context,
        });

        // Show alert if needed
        if (metadata.shouldAlert) {
            this.showErrorAlert(errorInfo.message);
        }
    }

    public handleApiError(error: any): void {
        let errorType = ErrorType.Network;
        let severity = ErrorSeverity.Medium;
        let message = 'An unexpected error occurred';
        let shouldAlert = true;

        if (error.response) {
            const status = error.response.status;

            // Handle different HTTP status codes
            if (status === 401 || status === 403) {
                errorType = ErrorType.Authentication;
                severity = ErrorSeverity.High;
                message = 'Authentication error. Please log in again.';
            } else if (status === 400) {
                errorType = ErrorType.Validation;
                severity = ErrorSeverity.Low;
                message = error.response.data?.message || 'Invalid request';
            } else if (status >= 500) {
                errorType = ErrorType.Server;
                severity = ErrorSeverity.High;
                message = 'Server error. Please try again later.';
            }
        } else if (error.request) {
            errorType = ErrorType.Network;
            severity = ErrorSeverity.Medium;
            message = 'Network error. Please check your connection.';
        } else {
            errorType = ErrorType.Unknown;
            severity = ErrorSeverity.High;
            message = error.message || 'An unexpected error occurred';
        }

        this.handleError(new Error(message), {
            type: errorType,
            severity,
            context: {
                originalError: error,
                response: error.response?.data,
                status: error.response?.status,
                url: error.config?.url,
                method: error.config?.method,
            },
            shouldAlert,
        });
    }

    private extractErrorInfo(error: Error): { message: string; stack?: string } {
        return {
            message: error.message || 'An unexpected error occurred',
            stack: error.stack,
        };
    }

    private showErrorAlert(message: string): void {
        Alert.alert(
            'Alert',
            message,
            [{ text: 'OK', onPress: () => { } }],
            { cancelable: false }
        );
    }
}

export const useGlobalErrorHandler = () => {
    const logger = useLogger();
    return GlobalErrorHandler.initialize(logger);
};

// Example usage:
/*
const errorHandler = useGlobalErrorHandler();

try {
    // Your code here
} catch (error) {
    errorHandler.handleError(error, {
        type: ErrorType.Client,
        severity: ErrorSeverity.Medium,
        context: { additionalInfo: 'Some context' },
        shouldAlert: true,
    });
}
*/ 