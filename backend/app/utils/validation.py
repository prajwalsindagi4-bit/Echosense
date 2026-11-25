"""Validation utilities."""
import re
from flask import jsonify


def validate_required(data: dict, fields: list[str]) -> tuple | None:
    """Validate that required fields are present and non-empty.
    Returns a (response, status_code) tuple on failure, or None on success."""
    missing = [f for f in fields if not data.get(f)]
    if missing:
        return jsonify({
            'error': f'Missing required fields: {", ".join(missing)}'
        }), 400
    return None


def validate_email(email: str) -> bool:
    """Basic email format validation."""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))


def validate_enum(value: str, allowed: list[str], field_name: str) -> tuple | None:
    """Validate that value is in the allowed list.
    Returns a (response, status_code) tuple on failure, or None on success."""
    if value not in allowed:
        return jsonify({
            'error': f'Invalid {field_name}. Must be one of: {", ".join(allowed)}'
        }), 400
    return None


def paginate_params(request_args) -> tuple[int, int]:
    """Extract and validate pagination parameters."""
    try:
        page = max(1, int(request_args.get('page', 1)))
        per_page = min(100, max(1, int(request_args.get('per_page', 20))))
    except (ValueError, TypeError):
        page, per_page = 1, 20
    return page, per_page


def success_response(data=None, message=None, status_code=200):
    """Create a standardized success response."""
    response = {}
    if data is not None:
        response['data'] = data
    if message:
        response['message'] = message
    return jsonify(response), status_code


def error_response(message: str, status_code: int = 400):
    """Create a standardized error response."""
    return jsonify({'error': message}), status_code

