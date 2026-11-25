import os
from supabase import create_client, Client
from flask import current_app
import logging

logger = logging.getLogger(__name__)

_supabase_client: Client | None = None


def get_supabase() -> Client:
    """Get or create a Supabase client using service role key."""
    global _supabase_client

    if _supabase_client is None:
        url = os.getenv('SUPABASE_URL', '')
        key = os.getenv('SUPABASE_SERVICE_KEY', '')

        if not url or not key:
            logger.warning(
                'Supabase credentials not configured. '
                'Set SUPABASE_URL and SUPABASE_SERVICE_KEY in your .env file.'
            )
            raise ConnectionError('Supabase not configured')

        _supabase_client = create_client(url, key)

    return _supabase_client


def get_supabase_admin() -> Client:
    """Get Supabase client with service role (admin) privileges.
    Use this for operations that need to bypass RLS."""
    return get_supabase()

