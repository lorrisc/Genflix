from flask_sqlalchemy import SQLAlchemy
from flask_session import Session
from sqlalchemy.dialects.postgresql import ARRAY

db = SQLAlchemy()
sess = Session()
