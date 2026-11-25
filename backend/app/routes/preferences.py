"""User preferences routes."""

import logging
from flask import Blueprint, request, g
from app.middleware.auth import require_auth
from app.services.supabase_client import get_supabase
from app.utils.validation import success_response, error_response

logger = logging.getLogger(__name__)
preferences_bp = Blueprint('preferences', __name__)


@preferences_bp.route('/preferences', methods=['GET'])
@require_auth
def get_preferences():
    """Get user preferences."""
    try:
        supabase = get_supabase()
        result = supabase.table('user_preferences') \
            .select('*') \
            .eq('user_id', g.user_id) \
            .single() \
            .execute()

        if result.data:
            return success_response(result.data)

        # Return defaults if no preferences exist
        return success_response({
            'user_id': g.user_id,
            'preferences': {
                'cloud_backup': False,
                'recording_storage': 'local',
                'desktop_notifications': True,
                'detection_alerts': True,
                'preferred_microphone': None,
                'default_volume_reduction': 20,
            },
        })

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error fetching preferences: {e}')
        return error_response('Failed to fetch preferences', 500)


@preferences_bp.route('/preferences', methods=['PUT'])
@require_auth
def update_preferences():
    """Update user preferences."""
    try:
        data = request.get_json()
        if not data:
            return error_response('No data provided')

        supabase = get_supabase()
        result = supabase.table('user_preferences') \
            .upsert({
                'user_id': g.user_id,
                'preferences': data.get('preferences', {}),
            }) \
            .execute()

        if result.data:
            return success_response(result.data[0], 'Preferences updated')
        return error_response('Failed to update preferences', 500)

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error updating preferences: {e}')
        return error_response('Failed to update preferences', 500)

