# backend/conversion.py

from collections import deque
from typing import Dict, Set, Tuple, FrozenSet, List
from .automata import NFA, DFA


def nfa_to_dfa(nfa: NFA):
    """
    Convert a given NFA into an equivalent DFA using subset construction.
    Also returns a list of 'steps' describing the construction process.

    Returns:
        dfa: DFA object
        steps: List[dict] where each dict has:
           {
             "from_set": [states...],
             "moves": [
                 {"symbol": "a", "to_set": [states...]},
                 ...
             ]
           }
    """

    # Estado inicial del DFA: {q0}
    start_set: FrozenSet[str] = frozenset([nfa.start_state])

    dfa_state_sets: Set[FrozenSet[str]] = {start_set}
    queue = deque([start_set])

    raw_transitions: Dict[Tuple[FrozenSet[str], str], FrozenSet[str]] = {}

    # Aquí guardamos los pasos del subset construction
    steps: List[dict] = []

    # 1) Subset construction
    while queue:
        current_set = queue.popleft()

        step_info = {
            "from_set": sorted(list(current_set)),
            "moves": []
        }

        for symbol in nfa.alphabet:
            next_states: Set[str] = set()

            for state in current_set:
                key = (state, symbol)
                if key in nfa.transition_function:
                    next_states |= nfa.transition_function[key]

            if not next_states:
                # No movimiento definido para este símbolo
                continue

            next_set = frozenset(next_states)
            raw_transitions[(current_set, symbol)] = next_set

            # Registrar el movimiento en los pasos
            step_info["moves"].append({
                "symbol": symbol,
                "to_set": sorted(list(next_set))
            })

            if next_set not in dfa_state_sets:
                dfa_state_sets.add(next_set)
                queue.append(next_set)

        # Solo guardamos el paso si tuvo al menos un movimiento
        if step_info["moves"]:
            steps.append(step_info)

    # 2) Estados de aceptación del DFA
    dfa_accept_sets: Set[FrozenSet[str]] = set()
    for state_set in dfa_state_sets:
        if any(s in nfa.accept_states for s in state_set):
            dfa_accept_sets.add(state_set)

    # 3) Asignar nombres D0, D1, D2... a cada conjunto
    set_to_name: Dict[FrozenSet[str], str] = {}
    for idx, sset in enumerate(sorted(dfa_state_sets, key=lambda s: sorted(s))):
        set_to_name[sset] = f"D{idx}"

    dfa_states = set(set_to_name.values())
    dfa_start_state = set_to_name[start_set]
    dfa_accept_states = {set_to_name[sset] for sset in dfa_accept_sets}

    # 4) Transiciones del DFA con nombres D*
    dfa_transitions: Dict[Tuple[str, str], str] = {}
    for (from_set, symbol), to_set in raw_transitions.items():
        from_name = set_to_name[from_set]
        to_name = set_to_name[to_set]
        dfa_transitions[(from_name, symbol)] = to_name

    dfa = DFA(
        states=dfa_states,
        alphabet=set(nfa.alphabet),
        start_state=dfa_start_state,
        accept_states=dfa_accept_states,
        transition_function=dfa_transitions
    )

    # Devolvemos DFA + pasos del subset construction
    return dfa, steps
