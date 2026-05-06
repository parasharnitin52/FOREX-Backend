import { ApiError } from "../utils/apierror.js";

 const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Internal Server Error';

    // Log the error for debugging
    console.error('Error Stack:', err.stack);

    // If the error is an instance of ApiError, format it properly
    if (err instanceof ApiError) {
        return res.status(statusCode).json({
            success: false,
            message,
            statusCode,
            errors: err.errors || [],
            data: null,
        });
    }

    // For other unhandled errors, send a generic response
    res.status(statusCode).json({
        success: false,
        message,
        statusCode,
        errors: [],
        data: null,
    });
};

export { errorHandler };
