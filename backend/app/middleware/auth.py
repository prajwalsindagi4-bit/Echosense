"""Authentication middleware for Flask routes."""

import os
import logging
from functools import wraps
from flask import request, jsonify, g
import jwt

logger = logging.getLogger(__name__)


def require_auth(f):
    """Decorator that validates the Supabase JWT token and sets g.user_id."""
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization', '')

        if not auth_header.startswith('Bearer '):
            return jsonify({'error': 'Missing or invalid authorization header'}), 401

        token = auth_header.split(' ', 1)[1]

        try:
            jwt_secret = os.getenv('SUPABASE_JWT_SECRET', '')
            if not jwt_secret:
                logger.warning('SUPABASE_JWT_SECRET not configured')
                return jsonify({'error': 'Server authentication not configured'}), 500

            # Decode and validate the JWT
            payload = jwt.decode(
                token,
                jwt_secret,
                algorithms=['HS256'],
                audience='authenticated',
            )

            user_id = payload.get('sub')
            if not user_id:
                return jsonify({'error': 'Invalid token: no subject'}), 401

            # Set user_id on Flask's g object for route handlers
            g.user_id = user_id
            g.user_email = payload.get('email', '')
            g.user_role = payload.get('role', '')

        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Token has expired'}), 401
        except jwt.InvalidTokenError as e:
            logger.warning(f'Invalid token: {e}')
            return jsonify({'error': 'Invalid authentication token'}), 401

        return f(*args, **kwargs)

    return decorated

