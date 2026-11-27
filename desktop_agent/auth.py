"""EchoSense Desktop Agent — Supabase Authentication."""

import logging
from supabase import create_client, Client
from config import Config

logger = logging.getLogger(__name__)


class AuthManager:
    """Manages Supabase authentication for the desktop agent."""

    def __init__(self):
        if not Config.SUPABASE_URL or not Config.SUPABASE_ANON_KEY:
            raise ValueError(
                "SUPABASE_URL and SUPABASE_ANON_KEY must be set in .env"
            )
        self.client: Client = create_client(
            Config.SUPABASE_URL, Config.SUPABASE_ANON_KEY
        )
        self._session = None
        self._user = None

    def sign_in(self, email: str = "", password: str = "") -> bool:
        """Sign in with email/password. Returns True on success."""
        email = email or Config.EMAIL
        password = password or Config.PASSWORD
        if not email or not password:
            logger.error("No email/password provided for agent login.")
            return False

        try:
            result = self.client.auth.sign_in_with_password(
                {"email": email, "password": password}
            )
            self._session = result.session
            self._user = result.user
            logger.info(f"Signed in as {self._user.email}")
            return True
        except Exception as e:
            logger.error(f"Authentication failed: {e}")
            return False

    @property
    def access_token(self) -> str | None:
        """Current JWT access token."""
        if self._session:
            return self._session.access_token
        return None

    @property
    def user_id(self) -> str | None:
        if self._user:
            return self._user.id
        return None

    def refresh_token(self) -> bool:
        """Refresh the session token."""
        try:
            result = self.client.auth.refresh_session()
            self._session = result.session
            self._user = result.user
            logger.debug("Token refreshed successfully.")
            return True
        except Exception as e:
            logger.warning(f"Token refresh failed: {e}")
            return False

    def get_auth_headers(self) -> dict:
        """Return Authorization headers for API requests."""
        token = self.access_token
        if token:
            return {"Authorization": f"Bearer {token}"}
        return {}
