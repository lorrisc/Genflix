import hashlib
import secrets
from extensions import db
from sqlalchemy import JSON

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)

    @classmethod
    def get_by_username(cls, username):
        return cls.query.filter_by(username=username).first()

    @classmethod
    def add_user(cls, username, password_hash):
        user = cls(username=username, password_hash=password_hash)
        db.session.add(user)
        db.session.commit()
        return user

    @classmethod
    def update_genre(cls, user_id, genres):
        user = cls.query.get(user_id)
        if user:
            user.genre = genres
            db.session.commit()
        return user

class Viewed(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    film = db.Column(db.String(80), nullable=True)
    series = db.Column(db.String(80), nullable=True)

    # Attention db.ARRAY ne marchait pas quand j'ai démarré app.py (Lorris)
    # Encore en développement ? Testé ? J'ai donc modifié pour JSON pour le moment
    # Modifié pour que ça marche de mon côté, aux dev backend de prendre une décision
    # genre = db.Column(db.ARRAY(db.String(80)), nullable=True)
    genre = db.Column(JSON)
    rate = db.Column(db.Integer, nullable=True)
    user = db.relationship("User", backref="viewed")

    @classmethod
    def manage_viewed(cls, user_id, film, series, genre, rate=None):
        viewed_entry = cls.query.filter_by(user_id=user_id).first()
        if viewed_entry:
            viewed_entry.film = film
            viewed_entry.series = series
            viewed_entry.genre = genre
            viewed_entry.rate = rate
        else:
            viewed_entry = cls(user_id=user_id, film=film, series=series, genre=genre, rate=rate)
            db.session.add(viewed_entry)
        db.session.commit()
        return viewed_entry