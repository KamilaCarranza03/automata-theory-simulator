// frontend/js/app.js

// -------------------------------
// 1. Estado global
// -------------------------------
let currentType = "DFA"; // default

// -------------------------------
// 2. Helpers compartidos
// -------------------------------
function parseCommaList(str) {
    return str
        .split(",")
        .map(s => s.trim())
        .filter(s => s.length > 0);
}

function clearElement(elem) {
    while (elem.firstChild) {
        elem.removeChild(elem.firstChild);
    }
}

// Hacemos helpers disponibles globalmente
window.parseCommaList = parseCommaList;
window.clearElement = clearElement;


// -------------------------------
// 3. Inicializar todos los eventos del frontend
// -------------------------------
document.addEventListener("DOMContentLoaded", () => {

    const typeSelect = document.getElementById("automaton-type");
    const btnBuildTable = document.getElementById("btn-build-table");
    const btnSimulate = document.getElementById("btn-simulate");
    const btnConvertNfa = document.getElementById("btn-convert-nfa");

    // Botones de almacenamiento
    const btnSave = document.getElementById("btn-save-automaton");
    const btnLoad = document.getElementById("btn-load-automaton");
    const btnDelete = document.getElementById("btn-delete-automaton");

    // Cambiar entre DFA y NFA
    typeSelect.addEventListener("change", () => {
        currentType = typeSelect.value;

        // Limpia la tabla δ cuando cambia el tipo
        const container = document.getElementById("transition-table-container");
        container.innerHTML = "";
    });

    // Construir tabla de transición
    btnBuildTable.addEventListener("click", () => {
        if (currentType === "DFA") {
            buildDfaTransitionTable();
        } else {
            buildNfaTransitionTable();
        }
    });

    // Simulación
    btnSimulate.addEventListener("click", () => {
        if (currentType === "DFA") {
            simulateDFA();
        } else {
            simulateNFA();
        }
    });

    // Conversión NFA → DFA
    btnConvertNfa.addEventListener("click", () => {
        if (currentType !== "NFA") {
            alert("Switch to NFA mode to convert an NFA to DFA.");
            return;
        }
        convertCurrentNFA();
    });

    // Guardar / cargar / borrar automatas
    if (btnSave) {
        btnSave.addEventListener("click", saveCurrentAutomaton);
    }
    if (btnLoad) {
        btnLoad.addEventListener("click", loadSelectedAutomaton);
    }
    if (btnDelete) {
        btnDelete.addEventListener("click", deleteSelectedAutomaton);
    }

    // Al iniciar la app, cargamos la lista de automatas guardados
    refreshSavedAutomataList();
});


// -------------------------------------------------
// 4. Guardar / cargar / borrar automatas
// -------------------------------------------------

function refreshSavedAutomataList() {
    const select = document.getElementById("saved-automata-list");
    if (!select) return;

    eel.list_automata_backend()((names) => {
        select.innerHTML = "";
        names.forEach((name) => {
            const opt = document.createElement("option");
            opt.value = name;
            opt.textContent = name;
            select.appendChild(opt);
        });
    });
}

function saveCurrentAutomaton() {
    const nameInput = document.getElementById("automaton-name");
    const name = nameInput.value.trim();

    if (!name) {
        alert("Please enter an automaton name.");
        return;
    }

    let automaton = null;

    if (currentType === "DFA") {
        automaton = getDfaFromForm();
    } else {
        automaton = getNfaFromForm();
    }

    if (!automaton) return;

    // guardamos también el tipo para poder reconstruirlo luego
    automaton.type = currentType;

    eel.save_automaton_backend(name, automaton)((result) => {
        if (!result.ok) {
            alert("Error saving: " + result.error);
            return;
        }
        alert("Automaton saved as '" + name + "'.");
        refreshSavedAutomataList();
    });
}

function loadSelectedAutomaton() {
    const select = document.getElementById("saved-automata-list");
    const name = select.value;
    if (!name) {
        alert("No saved automaton selected.");
        return;
    }

    eel.load_automaton_backend(name)((result) => {
        if (!result.ok) {
            alert("Error loading: " + result.error);
            return;
        }

        const auto = result.automaton;

        // Tipo
        const typeSelect = document.getElementById("automaton-type");
        typeSelect.value = auto.type || "DFA";
        currentType = typeSelect.value;

        // Campos básicos
        document.getElementById("alphabet-input").value = auto.alphabet.join(",");
        document.getElementById("states-input").value = auto.states.join(",");
        document.getElementById("start-state-input").value = auto.start_state;
        document.getElementById("accept-states-input").value = auto.accept_states.join(",");

        // Reconstruir tabla de transición
        const container = document.getElementById("transition-table-container");
        container.innerHTML = "";

        if (currentType === "DFA") {
            buildDfaTransitionTable();
        } else {
            buildNfaTransitionTable();
        }

        // Rellenar celdas
        const table = document.getElementById("transition-table");
        if (table) {
            const inputs = table.querySelectorAll("input");
            inputs.forEach((input) => {
                const from = input.dataset.fromState;
                const symbol = input.dataset.symbol;
                const key = `${from},${symbol}`;
                const dest = auto.transitions[key];

                if (dest) {
                    if (Array.isArray(dest)) {
                        input.value = dest.join(",");
                    } else {
                        input.value = dest;
                    }
                } else {
                    input.value = "";
                }
            });
        }

        // Dibujar diagrama
        if (currentType === "DFA") {
            renderDfaDiagram(auto);
        } else {
            renderNfaDiagram(auto);
        }

        const infoDiv = document.getElementById("loaded-info");
        infoDiv.textContent = "Loaded automaton: " + name;
    });
}

function deleteSelectedAutomaton() {
    const select = document.getElementById("saved-automata-list");
    const name = select.value;
    if (!name) {
        alert("No saved automaton selected.");
        return;
    }

    if (!confirm("Delete automaton '" + name + "'?")) {
        return;
    }

    eel.delete_automaton_backend(name)((result) => {
        if (!result.ok) {
            alert("Error deleting.");
            return;
        }
        refreshSavedAutomataList();
        const infoDiv = document.getElementById("loaded-info");
        infoDiv.textContent = "";
    });
}