# backend/storage.py
import os
import json

# Carpeta y archivo donde guardaremos TODOS los autómatas
BASE_DIR = os.path.dirname(__file__)
DATA_DIR = os.path.join(BASE_DIR, "data")
DB_PATH = os.path.join(DATA_DIR, "automata_db.json")


def _ensure_data_dir():
    os.makedirs(DATA_DIR, exist_ok=True)


def _load_db():
    """Carga el diccionario completo {name: automaton_dict}."""
    _ensure_data_dir()
    if not os.path.exists(DB_PATH):
        return {}
    with open(DB_PATH, "r", encoding="utf-8") as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            return {}


def _save_db(db):
    """Guarda el diccionario completo en el JSON."""
    _ensure_data_dir()
    with open(DB_PATH, "w", encoding="utf-8") as f:
        json.dump(db, f, indent=4)


def save_automaton(name: str, automaton: dict):
    """
    Guarda o actualiza un autómata bajo un nombre lógico.
    El mismo JSON contiene todos los autómatas.
    """
    db = _load_db()
    db[name] = automaton
    _save_db(db)


def load_automaton(name: str):
    """Devuelve el automata dict con ese nombre, o None si no existe."""
    db = _load_db()
    return db.get(name)


def delete_automaton(name: str):
    """Elimina un autómata del JSON si existe."""
    db = _load_db()
    if name in db:
        del db[name]
        _save_db(db)


def list_automata_names():
    """Devuelve la lista de nombres guardados."""
    db = _load_db()
    return sorted(db.keys())
