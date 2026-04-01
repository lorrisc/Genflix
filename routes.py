import os

from flask import Blueprint, request, session, g, send_file, render_template
from werkzeug.security import generate_password_hash, check_password_hash

from extensions import db
from models import User, Viewed

from google import genai
from dotenv import load_dotenv
from pydantic import BaseModel, Field
from typing import List, Optional

load_dotenv()

api = Blueprint("api", __name__)


def login_required(f):
    def wrapper(*args, **kwargs):
        if "user" not in session:
            return {"error": "non autorisé"}, 401

        user = User.get_by_username(session["user"])
        if user is None:
            session.clear()
            return {"error": "non autorisé"}, 401

        g.user = user
        return f(*args, **kwargs)

    wrapper.__name__ = f.__name__
    return wrapper

class recommandation(BaseModel):
    films: List[str] = Field(description="Liste de films recommandé selon les données de l'utilisateur")
    series: List[str] = Field(description="Liste de séries recommandé selon les données de l'utilisateur")

def build_prompt(user):
    prompt = """
    Tu es un expert en recommandation de films et séries. En te basant sur les données suivantes de l'utilisateur, recommande lui 5 films et 5 séries qu'il pourrait aimer.
    """

    if user.viewed:
        prompt += f"Films favoris de l'utilisateur: {', '.join([v.film for v in user.viewed if v.film])}\n"

    if user.viewed:
        prompt += f"Séries favorites de l'utilisateur: {', '.join([v.series for v in user.viewed if v.series])}\n"

    if user.genre:
        prompt += f"Genres préférés de l'utilisateur: {', '.join(user.genre)}\n"

    return prompt

def call_gemini(user):
    API_KEY = os.getenv("API_KEY")
    client = genai.Client(api_key=API_KEY)

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=build_prompt(user),
        config={
            "response_mime_type": "application/json",
            "response_json_schema": recommandation.model_json_schema(),
        }
    )
    return recommandation.model_validate_json(response.text)


@api.route("/api/register", methods=["POST"])
def register():
    # TODO: ajouter l'enregistrement des champs age et country en base
    data = request.get_json() or {}
    username = data.get("username", "").strip()
    password = data.get("password", "").strip()

    if not username or not password:
        return {"error": "Champs requis"}, 400

    if User.get_by_username(username) is not None:
        return {"error": "Nom d'utilisateur déjà utilisé"}, 400

    User.add_user(username, generate_password_hash(password))
    session["user"] = username
    return {"ok": True}

@api.route("/api/test-username", methods=["POST"])
def testUsername():
    # Route testant si un utilisateur existe avant même de créer un utilisateur
    # Besoin car chemin utilisateur de création de compte dans deux modals différentes.
    data = request.get_json() or {}
    username = data.get("username", "").strip()

    if not username:
        return {"error": "Champs requis"}, 400

    if User.get_by_username(username) is not None:
        return {"error": "Nom d'utilisateur déjà utilisé"}, 400

    return {"ok": True}


@api.route("/api/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    username = data.get("username", "").strip()
    password = data.get("password", "").strip()

    user = User.get_by_username(username)

    if user is None or not check_password_hash(user.password_hash, password):
        return {"error": "Identifiants invalides"}, 401

    session["user"] = username
    return {"ok": True}


@api.route("/api/logout", methods=["GET"])
@login_required
def logout():
    session.clear()
    return {"ok": True}

@api.route("/api/recommandation", methods=["POST"])
@login_required
def recommandation_():
    data = request.get_json() or {}

    return call_gemini(user=g.user).model_dump()

@api.route("/addviewed", methods=["POST"])
@login_required
def add_viewed():
    data = request.get_json() or {}
    user_id = g.user.id
    if(data.get("type") == "film"):
        film = data.get("name", "").strip()
        series = None
    else:        
        series = data.get("name", "").strip()
        film = None
    genre_or = data.get("genre", [])
    if isinstance(genre_or, str):
        genre = [g.strip() for g in genre_or.split(",") if g.strip()]
    elif isinstance(genre_or, list):
        genre = [str(g).strip() for g in genre_or if str(g).strip()]
    else:
        genre = []
    rate = data.get("rate", 0)

    Viewed.add_viewed(user_id, film, series, genre, rate)
    return {"ok": True}

@api.route("/api/search", methods=["GET"])
def search():
    query = request.args.get("query", "").strip()
    if not query:
        return {"error": "Query parameter is required"}, 400

    results = {
        "films": [f"Film {i} - {query}" for i in range(1, 6)],
        "series": [f"Série {i} - {query}" for i in range(1, 6)]
    }
    return results