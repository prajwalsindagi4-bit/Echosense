"""Desktop device routes."""

import logging
from flask import Blueprint, request, g
from app.middleware.auth import require_auth
from app.services.supabase_client import get_supabase
from app.utils.validation import validate_required, success_response, error_response

logger = logging.getLogger(__name__)
devices_bp = Blueprint('devices', __name__)


@devices_bp.route('/devices', methods=['GET'])
@require_auth
def list_devices():
    """List all registered desktop devices for the user."""
    try:
        supabase = get_supabase()
        result = supabase.table('desktop_devices') \
            .select('*') \
            .eq('user_id', g.user_id) \
            .order('created_at', desc=True) \
            .execute()

        return success_response(result.data)

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error listing devices: {e}')
        return error_response('Failed to list devices', 500)


@devices_bp.route('/devices/register', methods=['POST'])
@require_auth
def register_device():
    """Register a new desktop agent device."""
    try:
        data = request.get_json()
        if not data:
            return error_response('No data provided')

        err = validate_required(data, ['device_name', 'operating_system', 'agent_version'])
        if err:
            return err

        supabase = get_supabase()
        result = supabase.table('desktop_devices').insert({
            'user_id': g.user_id,
            'device_name': data['device_name'],
            'operating_system': data['operating_system'],
            'agent_version': data['agent_version'],
            'connection_status': 'connected',
            'selected_microphone': data.get('selected_microphone'),
        }).execute()

        if result.data:
            return success_response(result.data[0], 'Device registered', 201)
        return error_response('Failed to register device', 500)

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error registering device: {e}')
        return error_response('Failed to register device', 500)


@devices_bp.route('/devices/heartbeat', methods=['POST'])
@require_auth
def device_heartbeat():
    """Update device heartbeat and status."""
    try:
        data = request.get_json()
        if not data:
            return error_response('No data provided')

        device_id = data.get('device_id')
        if not device_id:
            return error_response('device_id is required')

        supabase = get_supabase()

        # Verify ownership
        existing = supabase.table('desktop_devices') \
            .select('id') \
            .eq('id', device_id) \
            .eq('user_id', g.user_id) \
            .execute()

        if not existing.data:
            return error_response('Device not found', 404)

        from datetime import datetime, timezone
        update_data = {
            'last_heartbeat': datetime.now(timezone.utc).isoformat(),
            'connection_status': data.get('status', 'connected'),
        }

        if 'selected_microphone' in data:
            update_data['selected_microphone'] = data['selected_microphone']

        result = supabase.table('desktop_devices') \
            .update(update_data) \
            .eq('id', device_id) \
            .eq('user_id', g.user_id) \
            .execute()

        return success_response({'status': 'ok'}, 'Heartbeat received')

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error processing heartbeat: {e}')
        return error_response('Failed to process heartbeat', 500)


@devices_bp.route('/devices/<device_id>/status', methods=['GET'])
@require_auth
def get_device_status(device_id):
    """Get device connection status."""
    try:
        supabase = get_supabase()
        result = supabase.table('desktop_devices') \
            .select('*') \
            .eq('id', device_id) \
            .eq('user_id', g.user_id) \
            .single() \
            .execute()

        if result.data:
            return success_response(result.data)
        return error_response('Device not found', 404)

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error fetching device status: {e}')
        return error_response('Failed to fetch device status', 500)

