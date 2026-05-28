# backend/automata.py

from dataclasses import dataclass, field
from typing import Dict, Set, Tuple, List, Union

# ---------------------------------------
# Base Class: Finite Automaton
# ---------------------------------------

@dataclass
class FiniteAutomaton:
    """
    This is the base class for both DFA and NFA.
    It stores the common pieces of the formal definition:
    (Q, Σ, δ, q0, F)
    """

    states: Set[str]                         # Q
    alphabet: Set[str]                       # Σ
    start_state: str                         # q0
    accept_states: Set[str]                  # F

    def validate_basic(self):
        """
        Validate the basic formal definition:
        - start state must be in Q
        - all accept states must be in Q
        """
        if self.start_state not in self.states:
            raise ValueError(f"Start state {self.start_state} not in states {self.states}")

        for f in self.accept_states:
            if f not in self.states:
                raise ValueError(f"Accept state {f} not in states {self.states}")


# ---------------------------------------
# DFA Class (Deterministic Finite Automaton)
# ---------------------------------------

@dataclass
class DFA(FiniteAutomaton):
    """
    DFA transition function:
    δ : (state, symbol) -> state

    Example:
    transition_function[("q0","0")] = "q1"
    """

    transition_function: Dict[Tuple[str, str], str] = field(default_factory=dict)

    def validate(self):
        """
        Validates:
        - All transitions go to valid states
        - No missing transitions (optional if you want strict DFA)
        - No nondeterminism (one destination only)
        """
        self.validate_basic()

        for (state, symbol), dest in self.transition_function.items():
            if state not in self.states:
                raise ValueError(f"DFA transition from invalid state {state}")

            if symbol not in self.alphabet:
                raise ValueError(f"DFA transition uses invalid symbol {symbol}")

            if dest not in self.states:
                raise ValueError(f"DFA transition points to invalid destination {dest}")

        # OPTIONAL strict check:
        # Ensure for each (state, symbol) there's exactly ONE transition
        # If missing transitions should cause rejection, skip this.
        # for q in self.states:
        #     for a in self.alphabet:
        #         if (q, a) not in self.transition_function:
        #             raise ValueError(f"Missing DFA transition δ({q},{a})")


# ---------------------------------------
# NFA Class (Nondeterministic Finite Automaton)
# ---------------------------------------

@dataclass
class NFA(FiniteAutomaton):
    """
    NFA transition function:
    δ : (state, symbol) -> set of states

    Example:
    transition_function[("q0","0")] = {"q0","q1"}
    """

    transition_function: Dict[Tuple[str, str], Set[str]] = field(default_factory=dict)

    def validate(self):
        """
        Validates:
        - All states in transitions exist
        - All symbols in transitions exist
        - Each destination is a valid state
        - Nondeterminism is allowed (multiple dest states)
        """
        self.validate_basic()

        for (state, symbol), dest_set in self.transition_function.items():
            if state not in self.states:
                raise ValueError(f"NFA transition from invalid state {state}")

            if symbol not in self.alphabet and symbol != "ε":
                raise ValueError(f"NFA transition uses invalid symbol '{symbol}'")

            for dest in dest_set:
                if dest not in self.states:
                    raise ValueError(f"NFA transition points to invalid destination {dest}")