from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from pony.orm import db_session, select
from database import Motocikl
import os

app = FastAPI(title="MotoMarket API")

# Pydantic modeli za validaciju podataka koji dolaze s frontenda
class MotociklCreate(BaseModel):
    marka: str
    model: str
    cijena: int
    dostupnost: str

# --- API RUTE (CRUD + Specifične funkcije) ---

@app.get("/api/motocikli")
@db_session
def dohvati_motocikle(
    marka: str = Query(None), 
    min_cijena: int = Query(None), 
    max_cijena: int = Query(None), 
    dostupnost: str = Query(None)
):
    # Početni upit - dohvati sve
    upit = select(m for m in Motocikl)
    
    # Dodatno filtriranje (Specifična funkcionalnost)
    if marka:
        upit = upit.filter(lambda m: m.marka.lower() == marka.lower())
    if min_cijena is not None:
        upit = upit.filter(lambda m: m.cijena >= min_cijena)
    if max_cijena is not None:
        upit = upit.filter(lambda m: m.cijena <= max_cijena)
    if dostupnost:
        upit = upit.filter(lambda m: m.dostupnost == dostupnost)
        
    return [m.to_dict() for m in upit]

@app.post("/api/motocikli")
@db_session
def dodaj_motocikl(moto: MotociklCreate):
    novi_moto = Motocikl(
        marka=moto.marka,
        model=moto.model,
        cijena=moto.cijena,
        dostupnost=moto.dostupnost
    )
    return novi_moto.to_dict()

@app.put("/api/motocikli/{id}")
@db_session
def azuriraj_motocikl(id: int, moto: MotociklCreate):
    m = Motocikl.get(id=id)
    if not m:
        raise HTTPException(status_code=404, detail="Motocikl nije pronađen")
    m.marka = moto.marka
    m.model = moto.model
    m.cijena = moto.cijena
    m.dostupnost = moto.dostupnost
    return m.to_dict()

@app.delete("/api/motocikli/{id}")
@db_session
def obrisi_motocikl(id: int):
    m = Motocikl.get(id=id)
    if not m:
        raise HTTPException(status_code=404, detail="Motocikl nije pronađen")
    m.delete()
    return {"poruka": "Uspješno obrisano"}

# --- VIZUALIZACIJA PODATAKA (Specifična funkcija za Chart.js) ---
@app.get("/api/statistika")
@db_session
def dohvati_statistiku():
    Sve = select(m for m in Motocikl)
    dostupno = select(m for m in Motocikl if m.dostupnost == "Dostupno").count()
    nedostupno = select(m for m in Motocikl if m.dostupnost == "Nedostupno").count()
    return {"dostupno": dostupno, "nedostupno": nedostupno}

# --- POSLUŽIVANJE FRONTENDA ---
# Povezivanje HTML/CSS/JS datoteka iz mape 'frontend'
app.mount("/static", StaticFiles(directory="../frontend"), name="static")

@app.get("/")
def procitaj_index():
    return FileResponse("../frontend/index.html")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)