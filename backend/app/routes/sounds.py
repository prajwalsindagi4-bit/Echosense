"""Sound profile routes."""

import logging
from flask import Blueprint, request, g
from app.middleware.auth import require_auth
from app.services.supabase_client import get_supabase
from app.utils.validation import (
    validate_required, validate_enum, paginate_params,
    success_response, error_response
)

logger = logging.getLogger(__name__)
sounds_bp = Blueprint('sounds', __name__)

VALID_SOUND_TYPES = ['predefined', 'personalized']
VALID_STATUSES = ['draft', 'recording_saved', 'awaiting_processing',
                  'processing', 'ready', 'processing_failed']


@sounds_bp.route('/sounds', methods=['GET'])
@require_auth
def list_sounds():
    """List all sound profiles for the authenticated user."""
    try:
        supabase = get_supabase()
        page, per_page = paginate_params(request.args)

        query = supabase.table('sound_profiles') \
            .select('*', count='exact') \
            .eq('user_id', g.user_id) \
            .order('created_at', desc=True)

        # Apply filters
        sound_type = request.args.get('sound_type')
        if sound_type and sound_type in VALID_SOUND_TYPES:
            query = query.eq('sound_type', sound_type)

        category = request.args.get('category')
        if category:
            query = query.eq('category', category)

        search = request.args.get('search')
        if search:
            query = query.ilike('sound_name', f'%{search}%')

        # Pagination
        start = (page - 1) * per_page
        end = start + per_page - 1
        query = query.range(start, end)

        result = query.execute()

        total = result.count or 0
        return success_response({
            'data': result.data,
            'total': total,
            'page': page,
            'per_page': per_page,
            'total_pages': (total + per_page - 1) // per_page if total > 0 else 0,
        })

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error listing sounds: {e}')
        return error_response('Failed to list sounds', 500)


@sounds_bp.route('/sounds', methods=['POST'])
@require_auth
def create_sound():
    """Create a new sound profile."""
    try:
        data = request.get_json()
        if not data:
            return error_response('No data provided')

        # Validate required fields
        err = validate_required(data, ['sound_name', 'sound_type', 'category'])
        if err:
            return err

        err = validate_enum(data['sound_type'], VALID_SOUND_TYPES, 'sound_type')
        if err:
            return err

        supabase = get_supabase()
        result = supabase.table('sound_profiles').insert({
            'user_id': g.user_id,
            'sound_name': data['sound_name'].strip(),
            'description': data.get('description', '').strip(),
            'sound_type': data['sound_type'],
            'category': data['category'].strip(),
            'status': 'draft',
            'is_enabled': True,
        }).execute()

        if result.data:
            return success_response(result.data[0], 'Sound profile created', 201)
        return error_response('Failed to create sound profile', 500)

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error creating sound: {e}')
        return error_response('Failed to create sound profile', 500)


@sounds_bp.route('/sounds/<sound_id>', methods=['GET'])
@require_auth
def get_sound(sound_id):
    """Get a specific sound profile."""
    try:
        supabase = get_supabase()
        result = supabase.table('sound_profiles') \
            .select('*') \
            .eq('id', sound_id) \
            .eq('user_id', g.user_id) \
            .single() \
            .execute()

        if result.data:
            return success_response(result.data)
        return error_response('Sound profile not found', 404)

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error fetching sound: {e}')
        return error_response('Failed to fetch sound profile', 500)


@sounds_bp.route('/sounds/<sound_id>', methods=['PUT'])
@require_auth
def update_sound(sound_id):
    """Update a sound profile."""
    try:
        data = request.get_json()
        if not data:
            return error_response('No data provided')

        allowed_fields = ['sound_name', 'description', 'category', 'is_enabled']
        update_data = {k: v for k, v in data.items() if k in allowed_fields}

        if not update_data:
            return error_response('No valid fields to update')

        supabase = get_supabase()

        # Verify ownership
        existing = supabase.table('sound_profiles') \
            .select('id') \
            .eq('id', sound_id) \
            .eq('user_id', g.user_id) \
            .execute()

        if not existing.data:
            return error_response('Sound profile not found', 404)

        result = supabase.table('sound_profiles') \
            .update(update_data) \
            .eq('id', sound_id) \
            .eq('user_id', g.user_id) \
            .execute()

        if result.data:
            return success_response(result.data[0], 'Sound profile updated')
        return error_response('Failed to update sound profile', 500)

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error updating sound: {e}')
        return error_response('Failed to update sound profile', 500)


@sounds_bp.route('/sounds/<sound_id>', methods=['DELETE'])
@require_auth
def delete_sound(sound_id):
    """Delete a sound profile."""
    try:
        supabase = get_supabase()

        # Verify ownership and check if it's not a system-defined sound
        existing = supabase.table('sound_profiles') \
            .select('id, sound_type') \
            .eq('id', sound_id) \
            .eq('user_id', g.user_id) \
            .execute()

        if not existing.data:
            return error_response('Sound profile not found', 404)

        # Delete associated samples first
        supabase.table('sound_samples') \
            .delete() \
            .eq('sound_profile_id', sound_id) \
            .eq('user_id', g.user_id) \
            .execute()

        # Delete associated actions
        supabase.table('detection_settings') \
            .delete() \
            .eq('sound_profile_id', sound_id) \
            .eq('user_id', g.user_id) \
            .execute()

        # Delete the sound profile
        supabase.table('sound_profiles') \
            .delete() \
            .eq('id', sound_id) \
            .eq('user_id', g.user_id) \
            .execute()

        return success_response(message='Sound profile deleted')

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error deleting sound: {e}')
        return error_response('Failed to delete sound profile', 500)

