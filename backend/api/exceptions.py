from fastapi import Request
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from backend.physics.logger import logger
import traceback

async def global_http_exception_handler(request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": str(exc.detail),
            "code": "HTTP_EXCEPTION",
            "details": {}
        }
    )

async def global_validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    # Simple formatting of errors
    formatted_errors = {
        (".".join(str(loc) for loc in err["loc"])): err["msg"] for err in errors
    }
    
    return JSONResponse(
        status_code=422,
        content={
            "error": "Validation Error",
            "code": "VALIDATION_FAILED",
            "details": formatted_errors
        }
    )

async def global_internal_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled Exception: {str(exc)}\n{traceback.format_exc()}")
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal Server Error",
            "code": "INTERNAL_ERROR",
            "details": {"reason": str(exc)}
        }
    )
