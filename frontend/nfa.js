// frontend/js/nfa.js

//---------------------------------------------------------
//  Variables específicas del NFA
//---------------------------------------------------------
let nfaStates = [];
let nfaAlphabet = [];

//---------------------------------------------------------
//  1. Construir tabla de transición NFA
//---------------------------------------------------------
function buildNfaTransitionTable() {

    const statesStr = document.getElementById("states-input").value;
    const alphabetStr = document.getElementById("alphabet-input").value;

    nfaStates = parseCommaList(statesStr);
    nfaAlphabet = parseCommaList(alphabetStr);

    const container = document.getElementById("transition-table-container");
    container.innerHTML = ""; // limpiar

    if (nfaStates.length === 0 || nfaAlphabet.length === 0) {
        container.innerHTML = "<p>Please enter states and alphabet first.</p>";
        return;
    }

    const table = document.createElement("table");
    table.id = "transition-table";

    // ---- HEADER ----
    const headerRow = document.createElement("tr");
    const thState = document.createElement("th");
    thState.textContent = "State / Symbol";
    headerRow.appendChild(thState);

    nfaAlphabet.forEach(symbol => {
        const th = document.createElement("th");
        th.textContent = symbol;
        headerRow.appendChild(th);
    });

    table.appendChild(headerRow);

    // ---- ROWS ----
    nfaStates.forEach(state => {
        const tr = document.createElement("tr");

        const tdState = document.createElement("td");
        tdState.textContent = state;
        tr.appendChild(tdState);

        nfaAlphabet.forEach(symbol => {
            const td = document.createElement("td");

            const input = document.createElement("input");
            input.type = "text";
            input.placeholder = "q0,q1";
            input.dataset.fromState = state;
            input.dataset.symbol = symbol;

            td.appendChild(input);
            tr.appendChild(td);
        });

        table.appendChild(tr);
    });

    container.appendChild(table);
}

//---------------------------------------------------------
//  2. Leer NFA desde el formulario
//---------------------------------------------------------
function getNfaFromForm() {

    const alphabetInput = document.getElementById("alphabet-input").value;
    const statesInput = document.getElementById("states-input").value;
    const startStateInput = document.getElementById("start-state-input").value.trim();
    const acceptStatesInput = document.getElementById("accept-states-input").value;

    const states = parseCommaList(statesInput);
    const alphabet = parseCommaList(alphabetInput);
    const acceptStates = parseCommaList(acceptStatesInput);

    const transitions = {};

    const table = document.getElementById("transition-table");
    if (!table) {
        alert("Please build the transition table first.");
        return null;
    }

    const inputs = table.querySelectorAll("input");
    inputs.forEach(input => {
        const from = input.dataset.fromState;
        const symbol = input.dataset.symbol;
        const destStr = input.value.trim();

        if (destStr !== "") {
            const destStates = parseCommaList(destStr); // puede ser q0,q1,q2
            transitions[`${from},${symbol}`] = destStates;
        }
    });

    if (!states.includes(startStateInput)) {
        alert("Start state must be one of the states in Q.");
        return null;
    }

    return {
        type: "NFA",
        states: states,
        alphabet: alphabet,
        start_state: startStateInput,
        accept_states: acceptStates,
        transitions: transitions
    };
}

//---------------------------------------------------------
//  3. Dibujar NFA en el SVG (ÚNICA FUNCIÓN MODIFICADA)
//---------------------------------------------------------
function renderNfaDiagram(nfa) {

    const svg = document.getElementById("automaton-svg");
    clearElement(svg);

    const states = nfa.states;
    if (!states || states.length === 0) return;

    // 🔹 NUEVO: usar tamaño real del SVG para centrar y evitar salirse del cuadro
    const rect = svg.getBoundingClientRect();
    const width  = rect.width  || 700;
    const height = rect.height || 400;

    const margin = 60;
    const centerX = width  / 2;
    const centerY = height / 2;
    const radius  = Math.min(width, height) / 2 - margin;

    const positions = {};

    // ---- Estados distribuidos en círculo ----
    states.forEach((state, i) => {

        const angle = 2 * Math.PI * i / states.length;
        const x = centerX + radius * Math.cos(angle);
        const y = centerY + radius * Math.sin(angle);
        positions[state] = { x, y };

        // círculo principal
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", x);
        circle.setAttribute("cy", y);
        circle.setAttribute("r", 25);
        circle.setAttribute("fill", "#222");
        circle.setAttribute("stroke", "#fff");
        circle.setAttribute("stroke-width", "2");
        svg.appendChild(circle);

        // doble círculo si es estado final
        if (nfa.accept_states.includes(state)) {
            const circle2 = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            circle2.setAttribute("cx", x);
            circle2.setAttribute("cy", y);
            circle2.setAttribute("r", 20);
            circle2.setAttribute("fill", "none");
            circle2.setAttribute("stroke", "#fff");
            circle2.setAttribute("stroke-width", "2");
            svg.appendChild(circle2);
        }

        // etiqueta con nombre del estado
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", x);
        text.setAttribute("y", y + 5);
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("fill", "white");
        text.textContent = state;
        svg.appendChild(text);
    });

    // ---- Dibujar transiciones (múltiples por celda) ----
    Object.entries(nfa.transitions).forEach(([key, destList]) => {

        const [from, symbol] = key.split(",");

        destList.forEach(to => {

            if (!positions[from] || !positions[to]) return;

            const { x: x1, y: y1 } = positions[from];
            const { x: x2, y: y2 } = positions[to];

            const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
            line.setAttribute("x1", x1);
            line.setAttribute("y1", y1);
            line.setAttribute("x2", x2);
            line.setAttribute("y2", y2);
            line.setAttribute("stroke", "#aaa");
            line.setAttribute("stroke-width", "2");
            svg.appendChild(line);

            const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
            label.setAttribute("x", (x1 + x2) / 2);
            label.setAttribute("y", (y1 + y2) / 2 - 5);
            label.setAttribute("text-anchor", "middle");
            label.setAttribute("fill", "white");
            label.textContent = symbol;
            svg.appendChild(label);
        });
    });

    // ---- Flecha del estado inicial ----
    const start = nfa.start_state;
    if (positions[start]) {
        const { x, y } = positions[start];

        const arrow = document.createElementNS("http://www.w3.org/2000/svg", "line");
        arrow.setAttribute("x1", x - 60);
        arrow.setAttribute("y1", y);
        arrow.setAttribute("x2", x - 25);
        arrow.setAttribute("y2", y);
        arrow.setAttribute("stroke", "#fff");
        arrow.setAttribute("stroke-width", "2");
        svg.appendChild(arrow);
    }
}

//---------------------------------------------------------
//  4. Simular NFA (frontend ↔ backend)
//---------------------------------------------------------
function simulateNFA() {

    const nfa = getNfaFromForm();
    if (!nfa) return;

    const inputString = document.getElementById("input-string").value;

    renderNfaDiagram(nfa);

    eel.simulate_nfa_frontend(nfa, inputString)((result) => {

        const resultSpan = document.getElementById("result-output");
        const traceSpan = document.getElementById("trace-output");

        resultSpan.textContent = result.accepted ? "ACCEPTED" : "REJECTED";

        // Cada elemento es una lista de estados alcanzados
        const formatted = result.trace.map(
            s => `{${s.join(",")}}`
        );

        traceSpan.textContent = formatted.join(" → ");
    });
}

//---------------------------------------------------------
//  5. Convertir NFA → DFA
//---------------------------------------------------------
function convertCurrentNFA() {

    const nfa = getNfaFromForm();
    if (!nfa) return;

    eel.convert_nfa_frontend(nfa)((dfaResult) => {

        // ----- Mostrar definición formal del DFA -----
        const outputDiv = document.getElementById("converted-dfa-output");

        const Q = `Q = { ${dfaResult.states.join(", ")} }`;
        const Sigma = `Σ = { ${dfaResult.alphabet.join(", ")} }`;
        const q0 = `q₀ = ${dfaResult.start_state}`;
        const F = `F = { ${dfaResult.accept_states.join(", ")} }`;

        let transitions = "δ:\n";
        Object.entries(dfaResult.transitions).forEach(([key, dest]) => {
            transitions += `  δ(${key}) = ${dest}\n`;
        });

        outputDiv.textContent = Q + "\n" + Sigma + "\n" + q0 + "\n" + F + "\n\n" + transitions;

        // ----- Subset construction -----
        const stepsDiv = document.getElementById("subset-steps-output");
        const steps = dfaResult.steps || [];

        let stepsText = "Subset Construction Steps:\n\n";

        steps.forEach((step, index) => {
            stepsText += `Step ${index + 1}: from {${step.from_set.join(", ")}}\n`;
            step.moves.forEach(move => {
                stepsText += `   on '${move.symbol}' -> {${move.to_set.join(", ")}}\n`;
            });
            stepsText += "\n";
        });

        if (steps.length === 0) {
            stepsText += "(No moves were generated. Check your NFA definition.)";
        }

        stepsDiv.textContent = stepsText;
    });
}
