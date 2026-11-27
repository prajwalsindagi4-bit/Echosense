"""Detection history routes."""

import logging
from datetime import datetime, timezone
from flask import Blueprint, request, g
from app.middleware.auth import require_auth
from app.services.supabase_client import get_supabase
from app.utils.validation import (
    paginate_params, validate_required,
    success_response, error_response
)

logger = logging.getLogger(__name__)
detections_bp = Blueprint('detections', __name__)


@detections_bp.route('/detections', methods=['GET'])
@require_auth
def list_detections():
    """List detection events for the authenticated user."""
    try:
        supabase = get_supabase()
        page, per_page = paginate_params(request.args)

        query = supabase.table('detection_events') \
            .select('*, sound_profiles(sound_name, category)', count='exact') \
            .eq('user_id', g.user_id) \
            .order('detected_at', desc=True)

        # Date filters
        start_date = request.args.get('start_date')
        if start_date:
            query = query.gte('detected_at', start_date)

        end_date = request.args.get('end_date')
        if end_date:
            query = query.lte('detected_at', end_date)

        # Pagination
        start = (page - 1) * per_page
        end = start + per_page - 1
        query = query.range(start, end)

        result = query.execute()
        total = result.count or 0

        # Flatten sound_name onto each detection event for frontend convenience
        events = []
        for row in (result.data or []):
            profile = row.get('sound_profiles') or {}
            if isinstance(profile, dict) and not row.get('sound_name'):
                row['sound_name'] = profile.get('sound_name')
            events.append(row)

        return success_response({
            'data': events,
            'total': total,
            'page': page,
            'per_page': per_page,
            'total_pages': (total + per_page - 1) // per_page if total > 0 else 0,
        })

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error listing detections: {e}')
        return error_response('Failed to list detections', 500)


@detections_bp.route('/detections', methods=['POST'])
@require_auth
def create_detection():
    """Record a new sound detection event from the desktop agent."""
    try:
        data = request.get_json()
        if not data:
            return error_response('No data provided')

        err = validate_required(data, ['sound_profile_id', 'confidence', 'action_performed'])
        if err:
            return err

        confidence = float(data['confidence'])
        if confidence < 0 or confidence > 1:
            return error_response('confidence must be between 0 and 1')

        supabase = get_supabase()

        # Verify sound profile belongs to user
        sound = supabase.table('sound_profiles') \
            .select('id') \
            .eq('id', data['sound_profile_id']) \
            .eq('user_id', g.user_id) \
            .execute()

        if not sound.data:
            return error_response('Sound profile not found', 404)

        payload = {
            'user_id': g.user_id,
            'sound_profile_id': data['sound_profile_id'],
            'confidence': confidence,
            'action_performed': data['action_performed'],
            'detected_at': data.get('detected_at') or datetime.now(timezone.utc).isoformat(),
        }
        if data.get('device_id'):
            payload['device_id'] = data['device_id']

        result = supabase.table('detection_events').insert(payload).execute()

        if result.data:
            return success_response(result.data[0], 'Detection recorded', 201)
        return error_response('Failed to record detection', 500)

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error recording detection: {e}')
        return error_response('Failed to record detection', 500)
