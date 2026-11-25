"""Profile routes."""

import logging
from flask import Blueprint, request, g
from app.middleware.auth import require_auth
from app.services.supabase_client import get_supabase
from app.utils.validation import success_response, error_response

logger = logging.getLogger(__name__)
profile_bp = Blueprint('profile', __name__)


@profile_bp.route('/profile', methods=['GET'])
@require_auth
def get_profile():
    """Get the authenticated user's profile."""
    try:
        supabase = get_supabase()
        result = supabase.table('profiles') \
            .select('*') \
            .eq('id', g.user_id) \
            .single() \
            .execute()

        if result.data:
            return success_response(result.data)
        else:
            # Profile might not exist yet, return basic info
            return success_response({
                'id': g.user_id,
                'email': g.user_email,
                'full_name': '',
                'created_at': None,
                'updated_at': None,
            })

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error fetching profile: {e}')
        return error_response('Failed to fetch profile', 500)


@profile_bp.route('/profile', methods=['PUT'])
@require_auth
def update_profile():
    """Update the authenticated user's profile."""
    try:
        data = request.get_json()
        if not data:
            return error_response('No data provided')

        allowed_fields = ['full_name']
        update_data = {k: v for k, v in data.items() if k in allowed_fields}

        if not update_data:
            return error_response('No valid fields to update')

        supabase = get_supabase()
        result = supabase.table('profiles') \
            .upsert({
                'id': g.user_id,
                **update_data,
            }) \
            .execute()

        return success_response(result.data[0] if result.data else update_data,
                                'Profile updated successfully')

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error updating profile: {e}')
        return error_response('Failed to update profile', 500)

