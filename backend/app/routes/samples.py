"""Sound sample routes."""

import logging
import os
import uuid
from flask import Blueprint, request, g
from app.middleware.auth import require_auth
from app.services.supabase_client import get_supabase
from app.utils.validation import success_response, error_response

logger = logging.getLogger(__name__)
samples_bp = Blueprint('samples', __name__)


@samples_bp.route('/sounds/<sound_id>/samples', methods=['GET'])
@require_auth
def list_samples(sound_id):
    """List all samples for a sound profile."""
    try:
        supabase = get_supabase()

        # Verify sound ownership
        sound = supabase.table('sound_profiles') \
            .select('id') \
            .eq('id', sound_id) \
            .eq('user_id', g.user_id) \
            .execute()

        if not sound.data:
            return error_response('Sound profile not found', 404)

        result = supabase.table('sound_samples') \
            .select('*') \
            .eq('sound_profile_id', sound_id) \
            .eq('user_id', g.user_id) \
            .order('created_at') \
            .execute()

        return success_response(result.data)

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error listing samples: {e}')
        return error_response('Failed to list samples', 500)


@samples_bp.route('/sounds/<sound_id>/samples', methods=['POST'])
@require_auth
def upload_sample(sound_id):
    """Upload a new audio sample for a sound profile."""
    try:
        supabase = get_supabase()

        # Verify sound ownership
        sound = supabase.table('sound_profiles') \
            .select('id, status') \
            .eq('id', sound_id) \
            .eq('user_id', g.user_id) \
            .execute()

        if not sound.data:
            return error_response('Sound profile not found', 404)

        # Check for audio file
        if 'audio' not in request.files:
            return error_response('No audio file provided')

        audio_file = request.files['audio']
        if audio_file.filename == '':
            return error_response('No audio file selected')

        # Generate secure storage path
        file_ext = os.path.splitext(audio_file.filename)[1] or '.webm'
        storage_path = f'{g.user_id}/{sound_id}/{uuid.uuid4()}{file_ext}'

        # Read file data
        audio_data = audio_file.read()
        duration = 0

        # Try to get metadata from form
        import json
        metadata_str = request.form.get('metadata', '{}')
        try:
            metadata = json.loads(metadata_str)
            duration = metadata.get('duration', 0)
        except json.JSONDecodeError:
            pass

        # Store locally for now (Supabase Storage integration can be added)
        upload_dir = os.path.join(
            os.getenv('UPLOAD_FOLDER', 'uploads'),
            g.user_id, sound_id
        )
        os.makedirs(upload_dir, exist_ok=True)
        local_path = os.path.join(upload_dir, f'{uuid.uuid4()}{file_ext}')

        with open(local_path, 'wb') as f:
            f.write(audio_data)

        # Save sample record
        result = supabase.table('sound_samples').insert({
            'user_id': g.user_id,
            'sound_profile_id': sound_id,
            'storage_path': storage_path,
            'duration': duration,
            'sample_format': file_ext.lstrip('.'),
        }).execute()

        # Update sound status to recording_saved if it was draft
        if sound.data[0].get('status') == 'draft':
            supabase.table('sound_profiles') \
                .update({'status': 'recording_saved'}) \
                .eq('id', sound_id) \
                .eq('user_id', g.user_id) \
                .execute()

        if result.data:
            return success_response(result.data[0], 'Sample uploaded', 201)
        return error_response('Failed to save sample', 500)

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error uploading sample: {e}')
        return error_response('Failed to upload sample', 500)


@samples_bp.route('/samples/<sample_id>', methods=['DELETE'])
@require_auth
def delete_sample(sample_id):
    """Delete a sound sample."""
    try:
        supabase = get_supabase()

        # Verify ownership
        existing = supabase.table('sound_samples') \
            .select('id, storage_path') \
            .eq('id', sample_id) \
            .eq('user_id', g.user_id) \
            .execute()

        if not existing.data:
            return error_response('Sample not found', 404)

        # Delete from database
        supabase.table('sound_samples') \
            .delete() \
            .eq('id', sample_id) \
            .eq('user_id', g.user_id) \
            .execute()

        return success_response(message='Sample deleted')

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error deleting sample: {e}')
        return error_response('Failed to delete sample', 500)





# Enrollment endpoints are part of samples blueprint for simplicity
@samples_bp.route('/sounds/<sound_id>/enrollment', methods=['POST'])
@require_auth
def start_enrollment(sound_id):
    """Start the enrollment process for a sound profile.
    This sets the status to awaiting_processing for the ML service to pick up."""
    try:
        supabase = get_supabase()

        # Verify ownership
        sound = supabase.table('sound_profiles') \
            .select('id, status') \
            .eq('id', sound_id) \
            .eq('user_id', g.user_id) \
            .execute()

        if not sound.data:
            return error_response('Sound profile not found', 404)

        # Check if there are samples
        samples = supabase.table('sound_samples') \
            .select('id', count='exact') \
            .eq('sound_profile_id', sound_id) \
            .eq('user_id', g.user_id) \
            .execute()

        if not samples.data:
            return error_response('No samples found. Record at least one sample before enrollment.', 400)

        # Update status to awaiting_processing
        result = supabase.table('sound_profiles') \
            .update({'status': 'awaiting_processing'}) \
            .eq('id', sound_id) \
            .eq('user_id', g.user_id) \
            .execute()

        return success_response({
            'sound_id': sound_id,
            'status': 'awaiting_processing',
            'message': 'Enrollment queued. The ML service will process this when available.',
        })

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error starting enrollment: {e}')
        return error_response('Failed to start enrollment', 500)


@samples_bp.route('/sounds/<sound_id>/enrollment-status', methods=['GET'])
@require_auth
def get_enrollment_status(sound_id):
    """Get the enrollment/processing status for a sound profile."""
    try:
        supabase = get_supabase()

        result = supabase.table('sound_profiles') \
            .select('id, status, updated_at') \
            .eq('id', sound_id) \
            .eq('user_id', g.user_id) \
            .single() \
            .execute()

        if not result.data:
            return error_response('Sound profile not found', 404)

        return success_response({
            'sound_id': sound_id,
            'status': result.data['status'],
            'last_updated': result.data['updated_at'],
        })

    except ConnectionError:
        return error_response('Database not configured', 503)
    except Exception as e:
        logger.error(f'Error fetching enrollment status: {e}')
        return error_response('Failed to fetch enrollment status', 500)

