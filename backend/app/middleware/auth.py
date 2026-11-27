"""Authentication middleware for Flask routes."""

import os
import logging
from functools import wraps
from flask import request, jsonify, g
import jwt
from app.services.supabase_client import get_supabase

logger = logging.getLogger(__name__)


def require_auth(f):
    """Decorator that validates the Supabase JWT token and sets g.user_id."""
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization', '')

        if not auth_header.startswith('Bearer '):
            return jsonify({'error': 'Missing or invalid authorization header'}), 401

        token = auth_header.split(' ', 1)[1]
        jwt_secret = os.getenv('SUPABASE_JWT_SECRET', '')

        if jwt_secret:
            try:
                payload = jwt.decode(
                    token,
                    jwt_secret,
                    algorithms=['HS256'],
                    audience='authenticated',
                )
                user_id = payload.get('sub')
                if not user_id:
                    return jsonify({'error': 'Invalid token: no subject'}), 401

                g.user_id = user_id
                g.user_email = payload.get('email', '')
                g.user_role = payload.get('role', '')
            except jwt.ExpiredSignatureError:
                return jsonify({'error': 'Token has expired'}), 401
            except jwt.InvalidTokenError as e:
                logger.warning(f'Invalid token: {e}')
                return jsonify({'error': 'Invalid authentication token'}), 401
        else:
            # Fallback: verify JWT directly via Supabase Auth API when SUPABASE_JWT_SECRET is unset
            try:
                supabase = get_supabase()
                user_resp = supabase.auth.get_user(token)
                user = getattr(user_resp, 'user', None)
                if not user or not getattr(user, 'id', None):
                    return jsonify({'error': 'Invalid authentication token'}), 401

                g.user_id = user.id
                g.user_email = getattr(user, 'email', '') or ''
                g.user_role = getattr(user, 'role', '') or 'authenticated'
            except ConnectionError:
                logger.warning('Supabase not configured for auth verification')
                return jsonify({'error': 'Server authentication not configured'}), 500
            except Exception as e:
                logger.warning(f'Supabase token verification failed: {e}')
                return jsonify({'error': 'Invalid or expired authentication token'}), 401

        return f(*args, **kwargs)

    return decorated
