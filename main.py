# main.py
import eel
import json
import os

from backend.automata import DFA, NFA
from backend.conversion import nfa_to_dfa
from backend.simulator import simulate_dfa, simulate_nfa
from backend.storage import (
    save_automaton,
    load_automaton,
    delete_automaton,
    list_automata_names,
)

# -------------------------------------------------------
# Inicializando EEL
# -------------------------------------------------------

eel.init("frontend")  # carpeta donde está tu HTML/CSS/JS


# -------------------------------------------------------
# Exposed Functions para JS
# -------------------------------------------------------

@eel.expose
def simulate_dfa_frontend(dfa_dict, input_string):
    """
    dfa_dict:
    {
        "type": "DFA",
        "states": [...],
        "alphabet": [...],
        "start_state": "q0",
        "accept_states": [...],
        "transitions": { "q0,0": "q1", ... }
    }
    """
    transitions = {}
    for key, dest in dfa_dict["transitions"].items():
        state, symbol = key.split(",")
        transitions[(state, symbol)] = dest

    dfa = DFA(
        states=set(dfa_dict["states"]),
        alphabet=set(dfa_dict["alphabet"]),
        start_state=dfa_dict["start_state"],
        accept_states=set(dfa_dict["accept_states"]),
        transition_function=transitions,
    )

    accepted, trace = simulate_dfa(dfa, input_string)

    return {"accepted": accepted, "trace": trace}


@eel.expose
def simulate_nfa_frontend(nfa_dict, input_string):
    """
    nfa_dict:
    {
        "type": "NFA",
        "states": [...],
        "alphabet": [...],
        "start_state": "q0",
        "accept_states": [...],
        "transitions": { "q0,a": ["q0","q1"], ... }
    }
    """
    transitions = {}
    for key, dest_list in nfa_dict["transitions"].items():
        state, symbol = key.split(",")
        transitions[(state, symbol)] = set(dest_list)

    nfa = NFA(
        states=set(nfa_dict["states"]),
        alphabet=set(nfa_dict["alphabet"]),
        start_state=nfa_dict["start_state"],
        accept_states=set(nfa_dict["accept_states"]),
        transition_function=transitions,
    )

    accepted, trace = simulate_nfa(nfa, input_string)

    trace_serializable = [list(s) for s in trace]

    return {"accepted": accepted, "trace": trace_serializable}


@eel.expose
def convert_nfa_frontend(nfa_dict):
    """
    Convierte un NFA enviado desde el frontend a un DFA equivalente
    y también retorna los pasos del subset construction.
    """
    transitions = {}
    for key, dest_list in nfa_dict["transitions"].items():
        state, symbol = key.split(",")
        transitions[(state, symbol)] = set(dest_list)

    nfa = NFA(
        states=set(nfa_dict["states"]),
        alphabet=set(nfa_dict["alphabet"]),
        start_state=nfa_dict["start_state"],
        accept_states=set(nfa_dict["accept_states"]),
        transition_function=transitions,
    )

    dfa, steps = nfa_to_dfa(nfa)

    response = {
        "states": list(dfa.states),
        "alphabet": list(dfa.alphabet),
        "start_state": dfa.start_state,
        "accept_states": list(dfa.accept_states),
        "transitions": {
            f"{s},{a}": dest for (s, a), dest in dfa.transition_function.items()
        },
        "steps": steps,
    }

    return response


# -------------------------------------------------------
# Guardar / cargar automatas en UN solo JSON
# -------------------------------------------------------

@eel.expose
def save_automaton_backend(name, automaton_dict):
    """
    Guarda o actualiza un autómata (DFA o NFA) bajo un nombre lógico.
    El archivo JSON interno es único (automata_db.json).
    """
    if not name:
        return {"ok": False, "error": "Name is required"}

    save_automaton(name, automaton_dict)
    return {"ok": True}


@eel.expose
def list_automata_backend():
    """Devuelve lista de nombres guardados."""
    return list_automata_names()


@eel.expose
def load_automaton_backend(name):
    """Devuelve el automata dict guardado bajo ese nombre."""
    data = load_automaton(name)
    if data is None:
        return {"ok": False, "error": "Automaton not found"}
    return {"ok": True, "automaton": data}


@eel.expose
def delete_automaton_backend(name):
    """Elimina un automata guardado."""
    delete_automaton(name)
    return {"ok": True}


# -------------------------------------------------------
# Iniciar aplicación
# -------------------------------------------------------

if __name__ == "__main__":
    eel.start("index.html", size=(1100, 700))
