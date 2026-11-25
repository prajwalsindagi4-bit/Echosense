"""Detection history routes."""

import logging
from flask import Blueprint, request, g
from app.middleware.auth import require_auth
from app.services.supabase_client import get_supabase
from app.utils.validation import paginate_params, success_response, error_response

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

        # Search
        search = request.args.get('search')
        if search:
            # Search by related sound name would require a join filter
            pass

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
        logger.error(f'Error listing detections: {e}')
        return error_response('Failed to list detections', 500)

