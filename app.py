from flask import Flask, render_template, session, redirect

from extensions import db, sess
from models import User
from routes import api

app = Flask(__name__)

app.config["SECRET_KEY"] = "dev-secret"
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///app.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

app.config["SESSION_TYPE"] = "sqlalchemy"
app.config["SESSION_SQLALCHEMY"] = db

db.init_app(app)
sess.init_app(app)

app.register_blueprint(api)

with app.app_context():
    db.create_all()


@app.route("/", methods=["GET"])
def home():
    username = session.get("user")
    if username is not None:
        user = User.get_by_username(username)
        if user is None:
            session.clear()
            return redirect("/")

        return render_template("dashboard.html", page="dashboard", user_connect=True, user=user)
    return render_template("home.html", page="home")

@app.route("/account", methods=["GET"])
def account():
    username = session.get("user")
    if username is not None:
        user = User.get_by_username(username)
        if user is None:
            session.clear()
            return redirect("/")

        return render_template("account.html", page="account", user_connect=True, user=user)
    return render_template("home.html", page="home")
    
@app.route("/login", methods=["GET"])
def login_page():
    # TODO (pour Pierre) auth_mode n'est pas utilisé ? (idem pour /register /forgot-password)
    # A priori pas utile ?
    if session.get("user") is not None:
        return render_template("dashboard.html", page="dashboard", user_connect=True)
    return render_template("auth.html", page="auth", auth_mode="login")

@app.route("/logout", methods=["GET"])
def logout_page():
    session.clear()
    return redirect("/")

@app.route("/register", methods=["GET"])
def register_page():
    if session.get("user") is not None:
        return render_template("dashboard.html", page="dashboard", user_connect=True)
    return render_template("register.html", page="auth", auth_mode="register")

@app.route("/forgot-password", methods=["GET"])
def forgot_password_page():
    return render_template("forgot_password.html", page="auth", auth_mode="forgot")
    
@app.route("/legal", methods=["GET"])
def legal():
    return render_template("legal.html", page="conformite")

@app.route("/confidentialite", methods=["GET"])
def confidentialite():
    return render_template("confidentialite.html", page="conformite")

@app.route("/cgu", methods=["GET"])
def cgu():
    return render_template("cgu.html", page="conformite")


if __name__ == "__main__":
    # app.run(host="127.0.0.1", port=5000, debug=True)
    # Pour ouverture sur l'extérieur (exemple : sur son mobile dans le meme réseau)
    # Récupérer ipv4 via ipconfig pour tester sur mobile
    app.run(host="0.0.0.0", port=5000, debug=True)
