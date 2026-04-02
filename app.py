from flask import Flask, render_template, session, redirect
import os

from extensions import db, sess
from models import User
from routes import api
from dotenv import load_dotenv

app = Flask(__name__)

app.config["SECRET_KEY"] = "dev-secret"
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///app.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

app.config["SESSION_TYPE"] = "sqlalchemy"
app.config["SESSION_SQLALCHEMY"] = db

load_dotenv()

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

@app.route("/dashboard-with-player", methods=["GET"])
def dashboardPlayer():
    # Route temporaire contenant le fonctionnement du player
    # TODO: développer le vraie dashboard.html et incomporer la mécanique du player.
    username = session.get("user")
    if username is not None:
        user = User.get_by_username(username)
        if user is None:
            session.clear()
            return redirect("/")

        return render_template("pourplayer-dashboard.html", page="dashboard", user_connect=True, user=user)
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

@app.route("/watchlist", methods=["GET"])
def watchlist_page():
    username = session.get("user")
    if username is not None:
        user = User.get_by_username(username)
        if user is None:
            session.clear()
            return redirect("/")

        return render_template("watchlist.html", page="watchlist", user_connect=True, user=user)
    return render_template("home.html", page="home")

@app.route("/hatelist", methods=["GET"])
def hatelist_page():
    username = session.get("user")
    if username is not None:
        user = User.get_by_username(username)
        if user is None:
            session.clear()
            return redirect("/")

        return render_template("hatelist.html", page="hatelist", user_connect=True, user=user)
    return render_template("home.html", page="home")
    
@app.route("/login", methods=["GET"])
def login_page():
    # TODO (pour Pierre) auth_mode n'est pas utilisé ? (idem pour /register /forgot-password)
    # A priori pas utile ?
    if session.get("user") is not None:
        return redirect("/")
    return render_template("auth.html", page="auth", auth_mode="login")

@app.route("/logout", methods=["GET"])
def logout_page():
    session.clear()
    return redirect("/")

@app.route("/register", methods=["GET"])
def register_page():
    if session.get("user") is not None:
        return redirect("/")
    return render_template("register.html", page="auth", auth_mode="register")

@app.route("/forgot-password", methods=["GET"])
def forgot_password_page():
    return render_template("forgot_password.html", page="auth", auth_mode="forgot")

@app.route("/player", methods=["GET"])
def player_page():
    if session.get("user") is not None and User.get_by_username(session.get("user")) is None:
        session.clear()
        return redirect("/")

    return render_template(
        "pourplayer-player.html",
        poster_url="https://image.tmdb.org/t/p/w1280/hlLXt2tOPT6RRnjiUmoxyG1LTFi.jpg",
        stream_url=os.getenv("VIDEO_STREAM_UTL"),
        #a mettre dans votre .env : VIDEO_STREAM_UTL=https://zebi.xalaflix.design/tv/87108/S1/E1/free-h8pfuj/master.m3u8
    )
    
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
    app.run(host="0.0.0.0", port=5001, debug=True)
