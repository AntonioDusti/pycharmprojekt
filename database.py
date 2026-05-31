from pony.orm import Database, Required, PrimaryKey, db_session, select

db = Database()

# Povezivanje na SQLite bazu unutar projekta
db.bind(provider='sqlite', filename='../motomarket.db', create_db=True)

class Motocikl(db.Entity):
    id = PrimaryKey(int, auto=True)
    marka = Required(str)
    model = Required(str)
    cijena = Required(int)
    dostupnost = Required(str)  # "Dostupno" ili "Nedostupno"

db.generate_mapping(create_tables=True)