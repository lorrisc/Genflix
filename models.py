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
    #pour supprimer tous les viewed en cascade
    viewed_items = db.relationship('Viewed', cascade="all, delete-orphan", backref='user_viewed')
    #pour supprimer tous les watchlists en cascade
    watchlist_items = db.relationship('Watchlist', cascade="all, delete-orphan", back_populates='user')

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
    show_id = db.Column(db.Integer, nullable=False)
    rate = db.Column(db.Integer, nullable=True)
    user = db.relationship("User", backref="viewed")

    @classmethod
    def add_viewed(cls, user_id, show_id, rate=None):
        if not show_id:
            return None

        viewed_entry = cls.query.filter_by(user_id=user_id, show_id=show_id).first()

        if viewed_entry is None:
            viewed_entry = cls(user_id=user_id, show_id=show_id, rate=rate)
            db.session.add(viewed_entry)
        else:
            viewed_entry.rate = rate

        db.session.commit()
        return viewed_entry


class Watchlist(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    show_id = db.Column(db.Integer, nullable="False")
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    user = db.relationship("User", back_populates="watchlist_items")

    @classmethod
    def add_watchlist(cls, show_id, user_id):
        watchlist = cls(
            show_id=show_id,
            user_id = user_id,
        )
        db.session.add(watchlist)
        db.session.commit()
        return watchlist

    @classmethod
    def remove_from_watchlist(cls, user_id, show_id):
        item = cls.query.filter_by(user_id=user_id, show_id=show_id).first()
        if item:
            db.session.delete(item)
            db.session.commit()
            return True
        return False