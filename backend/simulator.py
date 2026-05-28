# backend/simulator.py

from typing import List, Set, Tuple
from .automata import DFA, NFA


# -------------------------------------------------
# DFA SIMULATOR
# -------------------------------------------------

def simulate_dfa(dfa: DFA, w: str) -> Tuple[bool, List[str]]:
    """
    Simulate a DFA on input string w.
    Returns:
        (accepted: bool, trace: List[str])
    where trace is the list of states visited, including the start state.
    """
    # opcional: validar definición primero
    dfa.validate()

    current_state = dfa.start_state
    trace = [current_state]  # para mostrar q0 -> q1 -> ...

    for symbol in w:
        # 1) Checar que el símbolo esté en el alfabeto
        if symbol not in dfa.alphabet:
            # símbolo inválido: podrías levantar error o simplemente rechazar
            # aquí elijo rechazar y registrar el trace hasta donde llegó
            return False, trace

        key = (current_state, symbol)

        # 2) Ver si hay transición definida
        if key not in dfa.transition_function:
            # En un DFA formalmente deberíamos tener transición para cada par,
            # pero si falta, consideramos que la máquina se queda "trabada" -> reject
            return False, trace

        # 3) Movernos al siguiente estado
        current_state = dfa.transition_function[key]
        trace.append(current_state)

    # 4) Al final, aceptar si el estado actual es aceptador
    accepted = current_state in dfa.accept_states
    return accepted, trace


# -------------------------------------------------
# NFA SIMULATOR (sin epsilon por ahora)
# -------------------------------------------------

def simulate_nfa(nfa: NFA, w: str) -> Tuple[bool, List[Set[str]]]:
    """
    Simulate an NFA on input string w (NO epsilon-transitions version).
    Returns:
        (accepted: bool, trace: List[Set[str]])
    where each element of trace is the set of current states after each step,
    starting with {start_state}.
    """
    # opcional: validar definición primero
    nfa.validate()

    # Conjunto de estados actuales (iniciamos solo en q0)
    current_states: Set[str] = {nfa.start_state}
    trace: List[Set[str]] = [set(current_states)]  # copia para no mutar

    for symbol in w:
        if symbol not in nfa.alphabet:
            # símbolo no permitido -> rechaza
            return False, trace

        next_states: Set[str] = set()

        # Por cada estado actual, vemos a qué estados puede ir con 'symbol'
        for state in current_states:
            key = (state, symbol)
            if key in nfa.transition_function:
                # unir todos los destinos (porque es NFA)
                next_states |= nfa.transition_function[key]

        # Actualizamos el conjunto de estados actuales
        current_states = next_states
        trace.append(set(current_states))

        # Si en algún punto no hay estados alcanzables, podemos seguir
        # leyendo la cadena, pero el conjunto se queda vacío y al final
        # no habrá estado aceptador.

    # Al final, aceptamos si AL MENOS uno de los estados actuales es de aceptación
    accepted = any(s in nfa.accept_states for s in current_states)
    return accepted, trace