from flask import Flask
from flask_cors import CORS
from routes.auth_routes import auth_bp
from routes.alarm_routes import alarm_bp
from routes.profile_routes import profile_bp
from routes.alarm_event_routes import alarm_event_bp
from routes.game_routes import game_bp

app = Flask(__name__)
CORS(app)

app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(alarm_bp, url_prefix="/api/alarms")
app.register_blueprint(profile_bp, url_prefix="/api/users")
app.register_blueprint(alarm_event_bp, url_prefix="/api/alarm-events")
app.register_blueprint(game_bp, url_prefix="/api/games")

if __name__ == "__main__":
    app.run(debug=True)
