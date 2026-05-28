// frontend/js/dfa.js

//---------------------------------------------------------
//  Variables específicas de DFA
//---------------------------------------------------------
let dfaStates = [];
let dfaAlphabet = [];

//---------------------------------------------------------
//  1. Construir tabla de transición DFA
//---------------------------------------------------------
function buildDfaTransitionTable() {

    const statesStr = document.getElementById("states-input").value;
    const alphabetStr = document.getElementById("alphabet-input").value;

    // Convertimos las listas separadas por coma
    dfaStates = parseCommaList(statesStr);
    dfaAlphabet = parseCommaList(alphabetStr);

    const container = document.getElementById("transition-table-container");
    container.innerHTML = ""; // limpiamos

    if (dfaStates.length === 0 || dfaAlphabet.length === 0) {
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

    dfaAlphabet.forEach(symbol => {
        const th = document.createElement("th");
        th.textContent = symbol;
        headerRow.appendChild(th);
    });
    table.appendChild(headerRow);

    // ---- ROWS ----
    dfaStates.forEach(state => {
        const tr = document.createElement("tr");

        const tdState = document.createElement("td");
        tdState.textContent = state;
        tr.appendChild(tdState);

        dfaAlphabet.forEach(symbol => {
            const td = document.createElement("td");

            const input = document.createElement("input");
            input.type = "text";
            input.placeholder = "dest";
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
//  2. Leer DFA desde el formulario
//---------------------------------------------------------
function getDfaFromForm() {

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
        const dest = input.value.trim();

        if (dest !== "") {
            transitions[`${from},${symbol}`] = dest;
        }
    });

    // Validación mínima
    if (!states.includes(startStateInput)) {
        alert("Start state must be one of the states in Q.");
        return null;
    }

    return {
        type: "DFA",
        states: states,
        alphabet: alphabet,
        start_state: startStateInput,
        accept_states: acceptStates,
        transitions: transitions
    };
}

//---------------------------------------------------------
//  3. Dibujar el DFA en el SVG (ÚNICA FUNCIÓN MODIFICADA)
//---------------------------------------------------------
function renderDfaDiagram(dfa) {

    const svg = document.getElementById("automaton-svg");
    clearElement(svg);

    const states = dfa.states;
    if (!states || states.length === 0) return;

    // 🔹 USAMOS EL TAMAÑO REAL DEL CUADRO PARA CENTRAR TODO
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

        // Círculo normal
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", x);
        circle.setAttribute("cy", y);
        circle.setAttribute("r", 25);
        circle.setAttribute("fill", "#222");
        circle.setAttribute("stroke", "#fff");
        circle.setAttribute("stroke-width", "2");
        svg.appendChild(circle);

        // Doble círculo si es aceptador
        if (dfa.accept_states.includes(state)) {
            const circle2 = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            circle2.setAttribute("cx", x);
            circle2.setAttribute("cy", y);
            circle2.setAttribute("r", 20);
            circle2.setAttribute("fill", "none");
            circle2.setAttribute("stroke", "#fff");
            circle2.setAttribute("stroke-width", "2");
            svg.appendChild(circle2);
        }

        // Nombre del estado
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", x);
        text.setAttribute("y", y + 5);
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("fill", "white");
        text.textContent = state;
        svg.appendChild(text);
    });

    // ---- Transiciones ----
    Object.entries(dfa.transitions).forEach(([key, dest]) => {
        const [from, symbol] = key.split(",");
        const to = dest;

        if (!positions[from] || !positions[to]) return;

        const { x: x1, y: y1 } = positions[from];
        const { x: x2, y: y2 } = positions[to];

        // Línea de transición
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", x1);
        line.setAttribute("y1", y1);
        line.setAttribute("x2", x2);
        line.setAttribute("y2", y2);
        line.setAttribute("stroke", "#aaa");
        line.setAttribute("stroke-width", "2");
        svg.appendChild(line);

        // Etiqueta del símbolo
        const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
        label.setAttribute("x", (x1 + x2) / 2);
        label.setAttribute("y", (y1 + y2) / 2 - 5);
        label.setAttribute("text-anchor", "middle");
        label.setAttribute("fill", "white");
        label.textContent = symbol;
        svg.appendChild(label);
    });

    // ---- Flecha del estado inicial ----
    const startState = dfa.start_state;
    if (positions[startState]) {
        const { x, y } = positions[startState];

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
//  4. Simular DFA
//---------------------------------------------------------
function simulateDFA() {

    const dfa = getDfaFromForm();
    if (!dfa) return;

    const inputString = document.getElementById("input-string").value;

    // Dibujar el DFA antes de simular
    renderDfaDiagram(dfa);

    // Llamamos al backend (main.py)
    eel.simulate_dfa_frontend(dfa, inputString)((result) => {

        const resultSpan = document.getElementById("result-output");
        const traceSpan = document.getElementById("trace-output");

        // ACCEPT / REJECT
        resultSpan.textContent = result.accepted ? "ACCEPTED" : "REJECTED";

        // Traza
        traceSpan.textContent = result.trace.join(" → ");
    });
}
