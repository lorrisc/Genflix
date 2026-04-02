import os
from datetime import date, timedelta
import time

from flask import Blueprint, request, session, g, send_file, render_template
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename

from extensions import db
from models import User, Viewed, Watchlist, Hatelist

from google import genai
from google.genai import types
from dotenv import load_dotenv
from pydantic import BaseModel, Field
from typing import List, Optional
import requests

load_dotenv()

api = Blueprint("api", __name__)

PROFILE_UPLOAD_REL_DIR = os.path.join("static", "assets", "images", "profiles")
PROFILE_UPLOAD_ABS_DIR = os.path.join(os.path.dirname(__file__), PROFILE_UPLOAD_REL_DIR)
ALLOWED_PROFILE_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}
MAX_PROFILE_PHOTO_SIZE = 2 * 1024 * 1024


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


class ShowCache:
    # Cache en mémoire pour éviter de requêter TVmaze en permanence
    # Les shows sont indexés par leur id TVmaze et par leur nom
    _by_id = {}
    _by_name = {}

    @classmethod
    def get_by_id(cls, show_id):
        return cls._by_id.get(str(show_id))

    @classmethod
    def get_by_name(cls, name):
        show_id = cls._by_name.get(name.lower())
        return cls._by_id.get(show_id) if show_id else None

    @classmethod
    def store(cls, show):
        if not show or not show.get("id"):
            return show
        key = str(show["id"])
        cls._by_id[key] = show
        if show.get("name"):
            cls._by_name[show["name"].lower()] = key
        return show


def _format_show(raw):
    # Normalise un objet show brut retourné par TVmaze
    return {
        "id": raw.get("id"),
        "name": raw.get("name"),
        "language": raw.get("language"),
        "genres": raw.get("genres"),
        "image": raw.get("image", {}).get("medium") if raw.get("image") else None,
        "summary": raw.get("summary"),
        "rating": raw.get("rating", {}).get("average"),
    }


def fetch_show_by_id(show_id):
    # Récupère un show par son id TVmaze
    # Utilistation du cache si disponible
    cached = ShowCache.get_by_id(show_id)
    if cached:
        return cached
    try:
        response = requests.get(f"https://api.tvmaze.com/shows/{show_id}", timeout=5)
        if response.status_code == 404:
            return None
        response.raise_for_status()
        return ShowCache.store(_format_show(response.json()))
    except requests.exceptions.RequestException:
        return None


def fetch_show_by_name(name):
    # Récupère le meilleur résultat TVmaze pour un nom donné
    cached = ShowCache.get_by_name(name)
    if cached:
        return cached
    try:
        response = requests.get(
            "https://api.tvmaze.com/singlesearch/shows",
            params={"q": name},
            timeout=5,
        )
        if response.status_code == 404:
            return None
        response.raise_for_status()
        return ShowCache.store(_format_show(response.json()))
    except requests.exceptions.RequestException:
        return None


class Serie(BaseModel):
    name: str = Field(description="Nom de la série recommandée")
    raison: str = Field(description="Explication de 2 ou 3 phrases pourquoi cette série correspond aux goûts de l'utilisateur")
    raison_mot_cles: List[str] = Field(description="2 mots clés résumant la recommandation")

class Recommandation(BaseModel):
    series: List[Serie] = Field(description="Liste de 10 séries recommandées selon les données de l'utilisateur")
    explanations : str = Field(description="Explications détaillées des recommandations faites à l'utilisateur")

def build_prompt(user, userHumeur):
    prompt = """
    Tu es un expert en recommandation séries. En te basant sur les données suivantes de l'utilisateur, recommande lui 10 séries qu'il pourrait aimer.
    Tu ne recommanderas pas les série présent dans la liste des séries déjà vus par l'utilisateur, ni ceux présent dans sa liste de séries qu'il n'aime pas.
    De plus tu genereras pour chaque recommandation une courte explication de 2-3 phrases sur pourquoi cette recommandation correspond aux goûts de l'utilisateur.
    Tu genereras également uen version raccourci de cette explication avec 2 mots clés pour chaque série.
    ET tu généreras également une explications générale commune à toute les séries recommandés.
    """

    if userHumeur:
        prompt += f"Tient compte de l'humeur du jour de l'utilisateur. Voici son humeur : " + userHumeur + ". Fin de l'humeur de l'utilisateur."

    if user.viewed:
        shows = [fetch_show_by_id(v.show_id) for v in user.viewed]
        shows = [s for s in shows if s]
        
        genre = {g for s in shows for g in s.get("genres", [])}

        names = [s["name"] for s in shows if s.get("name")]
        if names:
            prompt += f"Séries déjà vus par l'utilisateur : {', '.join(names)}\n"
        
        if genre:
            prompt += f"Genres des séries déjà vus : {', '.join(genre)}\n"

    if user.hatelist:
        shows = [fetch_show_by_id(h.show_id) for h in user.hatelist]
        shows = [s for s in shows if s]

        names = [s["name"] for s in shows if s.get("name")]
        if names:
            prompt += f"Séries qu'il n'aime pas : {', '.join(names)}\n"
    return prompt


def call_gemini(user, userHumeur):
    API_KEY = os.getenv("API_KEY")
    client = genai.Client(api_key=API_KEY)

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=build_prompt(user, userHumeur),
        config={
            "response_mime_type": "application/json",
            "response_json_schema": Recommandation.model_json_schema(),
        },
    )
    return Recommandation.model_validate_json(response.text)


@api.route("/api/register", methods=["POST"])
def register():
    data = request.get_json() or {}
    username = data.get("username", "").strip()
    password = data.get("password", "").strip()
    age_raw = data.get("age")
    country = (data.get("country") or "").strip() or None

    age = None
    if age_raw not in (None, ""):
        try:
            age = int(age_raw)
        except (ValueError, TypeError):
            return {"error": "Age invalide"}, 400

    if not username or not password:
        return {"error": "Champs requis"}, 400

    if User.get_by_username(username) is not None:
        return {"error": "Nom d'utilisateur deja utilise"}, 400

    User.add_user(
        username,
        generate_password_hash(password),
        age=age,
        country=country,
    )
    session["user"] = username
    return {"ok": True}


@api.route("/api/test-username", methods=["POST"])
def test_username():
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
@api.route("/api/account/me", methods=["GET"])
@login_required
def account_me():
    user = g.user
    return {
        "ok": True,
        "user": {
            "username": user.username,
            "age": user.age,
            "country": user.country,
            "photo_url": user.photo_url,
        },
    }


@api.route("/api/account/update", methods=["POST"])
@login_required
def account_update():
    data = request.get_json() or {}
    age_raw = data.get("age")
    country = (data.get("country") or "").strip() or None
    photo_url = data.get("photo_url")

    age = None
    if age_raw not in (None, ""):
        try:
            age = int(age_raw)
        except (ValueError, TypeError):
            return {"error": "Age invalide"}, 400

    user = g.user
    user.age = age
    user.country = country
    # Upload image backend � faire plus tard: on autorise seulement un chemin d�j� r�solu.
    if isinstance(photo_url, str):
        user.photo_url = photo_url.strip() or None

    db.session.commit()
    return {"ok": True}


def _is_allowed_profile_extension(filename):
    if "." not in filename:
        return False
    extension = filename.rsplit(".", 1)[1].lower()
    return extension in ALLOWED_PROFILE_EXTENSIONS


@api.route("/api/account/upload-photo", methods=["POST"])
@login_required
def account_upload_photo():
    if request.content_length and request.content_length > MAX_PROFILE_PHOTO_SIZE:
        return {"error": "Image trop lourde (max 2MB)"}, 400

    photo = request.files.get("photo")
    if photo is None or not photo.filename:
        return {"error": "Aucun fichier recu"}, 400

    safe_filename = secure_filename(photo.filename)
    if not _is_allowed_profile_extension(safe_filename):
        return {"error": "Format non autorise (jpg, jpeg, png, webp)"}, 400

    extension = safe_filename.rsplit(".", 1)[1].lower()
    unique_filename = f"user_{g.user.id}_{int(time.time())}.{extension}"

    os.makedirs(PROFILE_UPLOAD_ABS_DIR, exist_ok=True)
    save_path = os.path.join(PROFILE_UPLOAD_ABS_DIR, unique_filename)
    photo.save(save_path)

    old_photo_url = g.user.photo_url
    if isinstance(old_photo_url, str) and old_photo_url.startswith("/static/assets/images/profiles/"):
        old_relative_path = old_photo_url.lstrip("/").replace("/", os.sep)
        old_absolute_path = os.path.normpath(os.path.join(os.path.dirname(__file__), old_relative_path))
        upload_dir_norm = os.path.normpath(PROFILE_UPLOAD_ABS_DIR)
        if old_absolute_path.startswith(upload_dir_norm) and os.path.exists(old_absolute_path):
            os.remove(old_absolute_path)

    g.user.photo_url = f"/{PROFILE_UPLOAD_REL_DIR.replace(os.sep, '/')}/{unique_filename}"
    db.session.commit()

    return {"ok": True, "photo_url": g.user.photo_url}

@api.route("/api/recommandation", methods=["POST"])
@login_required
def recommandation_():
    # Manage la création de recommandation pour l'utilisateur
    # Demande à gemini puis récupérer les infos précise via tvmaze

    body = request.get_json(silent=True) or {}
    humeur = body.get("userHumeur", "")

    gemini_result = call_gemini(user=g.user, userHumeur=humeur)

    enriched_series = []
    for serie in gemini_result.series:
        show = fetch_show_by_name(serie.name)
        if show:
            enriched_series.append({
                "id": show["id"],
                "name": show["name"],
                "image": show["image"],
                "explanation": serie.raison,
                "explanation_mots_cle": serie.raison_mot_cles
            })

    return {
        "series": enriched_series,
        "explanations": gemini_result.explanations,
    }

@api.route("/addviewed", methods=["POST"])
@login_required
def add_viewed():
    data = request.get_json() or {}
    show_id = data.get("show_id")
    rate = data.get("rate", 0)

    if not show_id:
        return {"error": "show_id requis"}, 400

    Viewed.add_viewed(user_id=g.user.id, show_id=show_id, rate=rate)
    return {"ok": True}

@api.route("/api/search", methods=["GET"])
@login_required
def search_tvmaze():
    query = request.args.get("name_movie", "").strip()
    if not query:
        return {"error": "Query is required"}, 400

    url = f"https://api.tvmaze.com/search/shows?q={query}"
    
    try:
        response = requests.get(url, timeout=5)
        response.raise_for_status()
        results = [
            ShowCache.store(_format_show(item.get("show", {})))
            for item in response.json()
            if item.get("show", {}).get("id")
        ]
        return {"shows": results}
    except requests.exceptions.RequestException:
        return {"error": "TVmaze API unreachable"}, 502


@api.route("/api/getshow", methods=["GET"])
@login_required
def get_single_show():
    query = request.args.get("name_movie", "").strip()
    if not query:
        return {"error": "Query is required"}, 400

    show = fetch_show_by_name(query)
    if show is None:
        return {"error": "Show non trouvé"}, 404

    return {"show": show}


@api.route("/api/shows/<int:show_id>", methods=["GET"])
@login_required
def get_show_by_id(show_id):
    # Récupère les détails complets d'une série via son id TVmaze
    show = fetch_show_by_id(show_id)
    if show is None:
        return {"error": "Show non trouvé"}, 404

    watchlist_item = Watchlist.query.filter_by(user_id=g.user.id, show_id=show_id).first()
    viewed_item = Viewed.query.filter_by(user_id=g.user.id, show_id=show_id).first()

    # Enrichit la réponse avec l'état utilisateur pour la popup (watchlist / déjà vu / note)
    show_with_user_state = dict(show)
    show_with_user_state["is_in_watchlist"] = watchlist_item is not None
    show_with_user_state["is_viewed"] = viewed_item is not None
    show_with_user_state["user_rate"] = viewed_item.rate if viewed_item else None

    return {"show": show_with_user_state}


@api.route("/api/network/<int:show_id>", methods=["GET"])
@login_required
def get_network_info(show_id):
    # Ou est diffuser la série
    url = f"https://api.tvmaze.com/shows/{show_id}"
    try:
        response = requests.get(url, timeout=5)
        if response.status_code == 404:
            return {"error": "Show non trouvé"}, 404
        response.raise_for_status()
        
        data = response.json()

        # Mis à jou du cache
        ShowCache.store(_format_show(data))

        result = {
            "name": data.get("name"),
            "official_site": data.get("officialSite"),
            "streaming": data.get("webChannel", {}).get("name") if data.get("webChannel") else None,
            "tv_network": data.get("network", {}).get("name") if data.get("network") else None,
            "imdb_link": (
                f"https://www.imdb.com/title/{data['externals']['imdb']}/"
                if data.get('externals', {}).get('imdb')
                else None
            ),
        }
        return {"network_info": result}
    except requests.exceptions.RequestException:
        return {"error": "TVmaze API unreachable"}, 502


@api.route("/api/top10", methods=["GET"])
def top10_shows():
# Pas de login required ici pour la route home (utilisateur non connecté)
    # Retourne le top10 de la semaine selon tvmaze

    url = "https://api.tvmaze.com/schedule"
    
    seen_ids = set()
    shows = []

    try:
        for i in range(7):
            day = (date.today() - timedelta(days=i)).isoformat()
            response = requests.get(url, params={"date": day}, timeout=5)
            response.raise_for_status()

            for entry in response.json():
                raw_show = entry.get("show", {})
                show_id = raw_show.get("id")
                if not show_id or show_id in seen_ids:
                    continue
                seen_ids.add(show_id)
                show = ShowCache.store(_format_show(raw_show))
                if show.get("rating"):
                    shows.append(show)

        # Tri par rating
        top10 = sorted(shows, key=lambda s: s["rating"], reverse=True)[:10]
        return {"shows": top10}
    except requests.exceptions.RequestException:
        return {"error": "TVmaze API unreachable"}, 502

@api.route("/api/viewed", methods=["GET"])
@login_required
def get_viewed():
    # Historiques des séries vue par l'utilisateur
    result = []
    for v in g.user.viewed:
        show = fetch_show_by_id(v.show_id)
        result.append({
            "show_id": v.show_id,
            "rate": v.rate,
            "name": show["name"] if show else None,
            "image": show["image"] if show else None,
        })
    return {"ok": True, "viewed": result}



@api.route('/api/delete/<user_id>', methods=['DELETE'])
@login_required
def delete_user(user_id):
    user = User.query.filter_by(id = user_id).first()

    if not user:
        return {"error": "Utilisateur non trouvé"}, 404
    
    try:
        db.session.delete(user)
        db.session.commit()
        
        return {"message": "L'utilisateur a bien été supprimé."}, 200
    
    except Exception as e:
        db.session.rollback()
        return {"error": "Impossible de supprimer l'utilisateur"}, 500

@api.route('/api/addwatchlist/<show_id>', methods=['POST'])
@login_required
def add_to_watchlist(show_id):
    user_id = g.user.id
    exists = Watchlist.query.filter_by(user_id=user_id, show_id=show_id).first()
    
    if exists:
        return {"message": "Cette série est déjà dans votre liste"}, 200

    try:
        Watchlist.add_watchlist(show_id=show_id, user_id=user_id)
        result = {
            "status": "success",
            "message": "Série ajoutée à la watchlist"
        }
        return result, 201

    except Exception:
        db.session.rollback()
        return {"error": "Erreur lors de l'ajout à la watchlist"}, 500

@api.route('/api/deletewatchlist/<show_id>', methods=['DELETE'])
@login_required
def delete_from_watchlist(show_id):
    user_id = g.user.id

    try:
        Watchlist.remove_from_watchlist(show_id=show_id, user_id=user_id)
        result = {
            "status": "success",
            "message": "Série bien supprimée"
        }
        return result, 200

    except Exception:
        db.session.rollback()
        return {"error": "Erreur lors de la suppression de la série à la watchlist"}, 500


@api.route('/api/getshowswatchlist', methods=['GET'])
@login_required
def get_watchlist_ids():
    user_id = g.user.id
    
    try:
        shows = Watchlist.query.filter_by(user_id=user_id).all()
        if not shows:
            return {
                "status": "success",
                "watchlist_shows_ids": [],
                "count": 0,
                "message": "La watchlist est vide"
            }, 200

        watchlist_shows_ids = [show.show_id for show in shows]

        result = []
        for show_id in watchlist_shows_ids :
            show = fetch_show_by_id(show_id)
            result.append({
                "id" : show["id"],
                "name" : show["name"],
                "image" : show["image"],
                "rate" : show["rating"]
            })

        return {
            "status": "success",
            "watchlist": result,
            "count": len(watchlist_shows_ids)
        }, 200

    except Exception:
        return {"error": "Impossible de récupérer la liste"}, 500
    

@api.route('/api/addhatelist/<show_id>', methods=['POST'])
@login_required
def add_to_hatelist(show_id):
    user_id = g.user.id
    if(Hatelist.query.filter_by(user_id=user_id, show_id=show_id).first()):
        return {"error" : "serie deja dans la liste"}
    else:
        Hatelist.add_hatelist(show_id=show_id, user_id=user_id)
        db.session.commit()
        return {"ok": True}
    
    
@api.route('/api/deletehatelist/<show_id>', methods=['DELETE'])
@login_required
def delete_from_hatelist(show_id):
    user_id = g.user.id
    
    if(Hatelist.query.filter_by(user_id=user_id, show_id=show_id).first()):
        db.session.delete(Hatelist.query.filter_by(user_id=user_id, show_id=show_id).first())
        db.session.commit()
        return {"ok": True}
    
    else:
        return {"error" : "serie non presente dans la hateliste"}
    
@api.route("/api/getshowshatlist", methods=["GET"])
@login_required
def get_hatelist():
    user_id = g.user.id
    if not Hatelist.query.filter_by(user_id=user_id).all():
        return {"hatelist": [],
                "count": 0}
    else:
        return {
            "hatelist" : [show.show_id for show in Hatelist.query.filter_by(user_id=user_id).all()],
            "count" : len(Hatelist.query.filter_by(user_id=user_id).all())
        }
    
@api.route("/api/getm3u8/<show_id>", methods=["GET"])
@login_required
def get_m3u8link(show_id):
    show_id = int(show_id)
        
    if show_id == 30770:
        link = os.getenv("M3U8_" + str(show_id))
        
        if link:
            return {"link": link}
        else:
            return {"error": "Lien non configuré."}
    else: 
        return { "error" : "Flux non disponible."}



def fetch_director_shows(show_id):
    try:
        crew_url = f"https://api.tvmaze.com/shows/{show_id}/crew"
        response = requests.get(crew_url, timeout=5)
        response.raise_for_status()
        crew_data = response.json()

        director = next((member for member in crew_data if member.get("type") == "Executive Producer"), None)
        
        if not director:
            return {
                "director_name": None,
                "other_shows": []
            }

        person_id = director["person"]["id"]
        director_name = director["person"]["name"]
        
        person_url = f"https://api.tvmaze.com/people/{person_id}/crewcredits?embed=show"
        response = requests.get(person_url, timeout=5)
        response.raise_for_status()
        data = response.json()

        other_shows = []
        for d in data:
            if d.get("type") == "Executive Producer":
                raw_show = d.get("_embedded", {}).get("show")
                if raw_show:
                    s_id = raw_show.get("id")

                    if str(s_id) != str(show_id):
                        formatted_show = ShowCache.store(_format_show(raw_show))
                        other_shows.append(formatted_show)
        
        return {
            "director_name" : director_name,
            "other_shows" : other_shows[:5]
        }
    except Exception as e:
        print(f"Erreur TVmaze Director: {e}")
        return {
            "director_name": None,
            "other_shows": []
        }



@api.route("/api/get_5_dir_shows", methods=["GET"])
@login_required
def get5dirshows():
    show_id = request.args.get("show_id", "")
    response = fetch_director_shows(show_id)
    all_shows = response["other_shows"]
    director_name = response["director_name"]

    shows = []
    for show in all_shows:
        shows.append({
            "id" : show["id"],
            "name" : show["name"],
            "image" : show["image"],
            "rate" : show["rating"]
        })

    if not all_shows:
        return {"message": "Aucune autre série trouvée pour ce réalisateur", "shows": []}, 200

    return {
        "status": "success",
        "director_name" : director_name,
        "shows": shows
    }, 200

def ask_gemini(message, history):
    API_KEY = os.getenv("API_KEY")
    client = genai.Client(api_key=API_KEY)
    
    system_instruction = (
        "Tu es un assistant expert en séries TV. "
        "Tu aides l'utilisateur à découvrir, comparer et choisir des séries. "
        "Réponds toujours en français."
        "Sois concis et répond de manière courte."
    )

    chat_session = client.chats.create(
        model="gemini-2.5-flash", 
        config=types.GenerateContentConfig(
            system_instruction=system_instruction
        ),
        history=history
    )

    response = chat_session.send_message(message)
    return response.text

@api.route("/api/chat", methods=["POST"])
def chat():
    data = request.get_json() or {}
    messages = data.get("messages", [])

    if not messages:
        return {"error": "Message vide"}, 400
    
    user_message = messages[-1].get("text", "")
    history = session.get("chat_history", [])

    try:
        reply = ask_gemini(user_message, history)

        history.append({"role": "user", "parts": [{"text": user_message}]})
        history.append({"role": "model", "parts": [{"text": reply}]})
        
        session["chat_history"] = history
        session.modified = True

        print("History : ", history)

        return {
            "text": reply
        }, 200

    except Exception as e:
        print(f"Erreur Chatbot Gemini: {e}")
        return {"error": "Impossible de contacter l'IA"}, 500