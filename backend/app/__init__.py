import os
import logging
from flask import Flask
from flask_cors import CORS
from config.settings import config


def create_app(config_name=None):
    """Application factory."""
    if config_name is None:
        config_name = os.getenv('FLASK_ENV', 'development')

    app = Flask(__name__)
    app.config.from_object(config.get(config_name, config['default']))

    # Setup CORS
    CORS(app, origins=app.config.get('CORS_ORIGINS', ['http://localhost:5173']),
         supports_credentials=True,
         allow_headers=['Content-Type', 'Authorization'],
         methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'])

    # Setup logging
    logging.basicConfig(
        level=getattr(logging, app.config.get('LOG_LEVEL', 'INFO')),
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )

    # Register blueprints
    from app.routes.profile import profile_bp
    from app.routes.sounds import sounds_bp
    from app.routes.samples import samples_bp
    from app.routes.actions import actions_bp
    from app.routes.detections import detections_bp
    from app.routes.devices import devices_bp
    from app.routes.preferences import preferences_bp

    app.register_blueprint(profile_bp, url_prefix='/api')
    app.register_blueprint(sounds_bp, url_prefix='/api')
    app.register_blueprint(samples_bp, url_prefix='/api')
    app.register_blueprint(actions_bp, url_prefix='/api')
    app.register_blueprint(detections_bp, url_prefix='/api')
    app.register_blueprint(devices_bp, url_prefix='/api')
    app.register_blueprint(preferences_bp, url_prefix='/api')

    # Health check
    @app.route('/api/health')
    def health():
        return {'status': 'ok', 'service': 'echosense-api'}

    return app

