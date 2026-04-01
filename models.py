import hashlib
import secrets
from extensions import db
from sqlalchemy import JSON

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    age = db.Column(db.Integer, nullable=True)
    country = db.Column(db.String(100), nullable=True)
    photo_url = db.Column(db.String(255), nullable=True)

    @classmethod
    def get_by_username(cls, username):
        return cls.query.filter_by(username=username).first()

    @classmethod
    def add_user(cls, username, password_hash, age=None, country=None, photo_url=None):
        user = cls(
            username=username,
            password_hash=password_hash,
            age=age,
            country=country,
            photo_url=photo_url,
        )
        db.session.add(user)
        db.session.commit()
        return user

    @property
    def genre(self):
        values =[]
        for viewed in self.viewed:
            origin = viewed.genre
            it = origin if isinstance(origin, list) else [origin] if origin else []
            for i in it:
                i = str(i).strip()
                if i and i not in values:
                    values.append(i)
        return values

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
    def add_viewed(cls, user_id, film=None, series=None, genre=None, rate=None):
        if not film and not series:
            return None
        
        if film:
            viewed_entry = cls.query.filter_by(user_id=user_id, film=film).first()
        else:
            viewed_entry = cls.query.filter_by(user_id=user_id, series=series).first()
        
        if viewed_entry is None:
            viewed_entry = cls(user_id=user_id, film=film, series=series, genre=genre, rate=rate)
            db.session.add(viewed_entry)
            db.session.commit()
        else:
            viewed_entry.genre = genre
            viewed_entry.rate = rate
        db.session.commit()
        return viewed_entry
