from flask import Flask
from flask_cors import CORS

from routes.auth_routes import auth_bp
from routes.alarm_routes import alarm_bp
from routes.alarm_sound_routes import alarm_sound_bp
from routes.profile_routes import profile_bp
from routes.alarm_event_routes import alarm_event_bp
from routes.game_routes import game_bp



app = Flask(__name__)

CORS(
    app,
    resources={r"/api/*": {"origins": "*"}},
    methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(alarm_bp, url_prefix="/api/alarms")
app.register_blueprint(alarm_sound_bp, url_prefix="/api/alarm-sounds")
app.register_blueprint(profile_bp, url_prefix="/api/users")
app.register_blueprint(alarm_event_bp, url_prefix="/api/alarm-events")
app.register_blueprint(game_bp, url_prefix="/api/games")


@app.route("/")
def health_check():
    return {"success": True, "message": "Wake-Up Quest backend is running"}


if __name__ == "__main__":
    app.run(debug=True, port=5000)
