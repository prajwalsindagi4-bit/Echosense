"""Action configuration routes."""

import logging
from flask import Blueprint, request, g
from app.middleware.auth import require_auth
from app.services.supabase_client import get_supabase
from app.utils.validation import (
    validate_required, validate_enum,
    success_response, error_response
)

logger = logging.getLogger(__name__)
actions_bp = Blueprint('actions', __name__)

VALID_ACTION_TYPES = [
    'reduce_volume', 'pause_audio', 'desktop_notification',
    'play_alert', 'wearable_notification'
]


@actions_bp.route('/actions', methods=['GET'])
@require_auth
def list_actions():
    """List all action configurations for the user."""
    try:
        supabase = get_supabase()
        result = supabase.table('detection_settings') \
            .select('*, sound_profiles(sound_name, category)') \
            .eq('user_id', g.user_id) \
            .order('created_at', desc=True) \
            .execute()

        return success_response(result.data)

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error listing actions: {e}')
        return error_response('Failed to list actions', 500)


@actions_bp.route('/actions', methods=['POST'])
@require_auth
def create_action():
    """Create a new action configuration."""
    try:
        data = request.get_json()
        if not data:
            return error_response('No data provided')

        err = validate_required(data, ['sound_profile_id', 'action_type'])
        if err:
            return err

        err = validate_enum(data['action_type'], VALID_ACTION_TYPES, 'action_type')
        if err:
            return err

        supabase = get_supabase()

        # Verify sound ownership
        sound = supabase.table('sound_profiles') \
            .select('id') \
            .eq('id', data['sound_profile_id']) \
            .eq('user_id', g.user_id) \
            .execute()

        if not sound.data:
            return error_response('Sound profile not found', 404)

        # Validate target_volume if action is reduce_volume
        target_volume = data.get('target_volume')
        if data['action_type'] == 'reduce_volume':
            if target_volume is None:
                target_volume = 20
            target_volume = max(0, min(100, int(target_volume)))

        result = supabase.table('detection_settings').insert({
            'user_id': g.user_id,
            'sound_profile_id': data['sound_profile_id'],
            'action_type': data['action_type'],
            'target_volume': target_volume,
            'is_enabled': data.get('is_enabled', True),
        }).execute()

        if result.data:
            return success_response(result.data[0], 'Action created', 201)
        return error_response('Failed to create action', 500)

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error creating action: {e}')
        return error_response('Failed to create action', 500)


@actions_bp.route('/actions/<action_id>', methods=['PUT'])
@require_auth
def update_action(action_id):
    """Update an action configuration."""
    try:
        data = request.get_json()
        if not data:
            return error_response('No data provided')

        supabase = get_supabase()

        # Verify ownership
        existing = supabase.table('detection_settings') \
            .select('id') \
            .eq('id', action_id) \
            .eq('user_id', g.user_id) \
            .execute()

        if not existing.data:
            return error_response('Action not found', 404)

        allowed_fields = ['action_type', 'target_volume', 'is_enabled']
        update_data = {k: v for k, v in data.items() if k in allowed_fields}

        if 'action_type' in update_data:
            err = validate_enum(update_data['action_type'], VALID_ACTION_TYPES, 'action_type')
            if err:
                return err

        if 'target_volume' in update_data:
            update_data['target_volume'] = max(0, min(100, int(update_data['target_volume'])))

        result = supabase.table('detection_settings') \
            .update(update_data) \
            .eq('id', action_id) \
            .eq('user_id', g.user_id) \
            .execute()

        if result.data:
            return success_response(result.data[0], 'Action updated')
        return error_response('Failed to update action', 500)

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error updating action: {e}')
        return error_response('Failed to update action', 500)


@actions_bp.route('/actions/<action_id>', methods=['DELETE'])
@require_auth
def delete_action(action_id):
    """Delete an action configuration."""
    try:
        supabase = get_supabase()

        existing = supabase.table('detection_settings') \
            .select('id') \
            .eq('id', action_id) \
            .eq('user_id', g.user_id) \
            .execute()

        if not existing.data:
            return error_response('Action not found', 404)

        supabase.table('detection_settings') \
            .delete() \
            .eq('id', action_id) \
            .eq('user_id', g.user_id) \
            .execute()

        return success_response(message='Action deleted')

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error deleting action: {e}')
        return error_response('Failed to delete action', 500)

