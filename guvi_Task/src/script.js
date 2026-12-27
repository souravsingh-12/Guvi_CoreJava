(() => {
  "use strict";

  const expressionView = document.getElementById("expression");
  const resultView = document.getElementById("result");
  const keypad = document.getElementById("keypad");

  let expression = "";
  let finished = false;

  const render = (value = expression || "0", note = "") => {
    resultView.textContent = value;
    expressionView.textContent = note;
  };

  // A small parser is used instead of eval() so input is never executed as code.
  function tokenize(source) {
    const tokens = source.match(/(?:\d+\.?\d*|\.\d+)|[+*/%()-]/g) || [];
    if (tokens.join("") !== source.replace(/\s+/g, "")) throw new Error("Invalid expression");
    return tokens;
  }

  function evaluate(source) {
    const tokens = tokenize(source);
    if (!tokens.length) throw new Error("Enter a calculation");
    let index = 0;

    function factor() {
      const token = tokens[index++];
      if (token === "+") return factor();
      if (token === "-") return -factor();
      if (token === "(") {
        const value = sum();
        if (tokens[index++] !== ")") throw new Error("Invalid expression");
        return value;
      }
      if (token === undefined || !/^(?:\d+\.?\d*|\.\d+)$/.test(token)) throw new Error("Invalid expression");
      return Number(token);
    }

    function term() {
      let value = factor();
      while (["*", "/", "%"].includes(tokens[index])) {
        const operator = tokens[index++];
        const right = factor();
        if ((operator === "/" || operator === "%") && right === 0) throw new Error("Cannot divide by zero");
        if (operator === "*") value *= right;
        if (operator === "/") value /= right;
        if (operator === "%") value %= right;
      }
      return value;
    }

    function sum() {
      let value = term();
      while (tokens[index] === "+" || tokens[index] === "-") {
        const operator = tokens[index++];
        const right = term();
        value = operator === "+" ? value + right : value - right;
      }
      return value;
    }

    const answer = sum();
    if (index !== tokens.length || !Number.isFinite(answer)) throw new Error("Invalid expression");
    return Number.parseFloat(answer.toPrecision(12)).toString();
  }

  function append(value) {
    if (finished && /[\d.]/.test(value)) expression = "";
    finished = false;

    if (value === ".") {
      const currentNumber = expression.split(/[+*/%()-]/).pop();
      if (currentNumber.includes(".")) return;
      if (!currentNumber) expression += "0";
    }
    if (value === "00" && !expression) expression = "0";
    expression += value;
    render(expression);
  }

  function addOperator(operator) {
    finished = false;
    if (!expression) {
      if (operator === "-") expression = "-";
      else return;
    } else if (/[+*/%-]$/.test(expression)) {
      expression = expression.slice(0, -1) + operator;
    } else {
      expression += operator;
    }
    render(expression);
  }

  function calculate() {
    if (!expression) return;
    try {
      const original = expression;
      const answer = evaluate(expression);
      expression = answer;
      finished = true;
      render(answer, `${original} =`);
    } catch (error) {
      render(error.message === "Cannot divide by zero" ? error.message : "Invalid expression", expression);
      expression = "";
      finished = true;
    }
  }

  function handleAction(button) {
    const value = button.dataset.value;
    const action = button.dataset.action;
    if (value !== undefined) {
      if (/^\d+$/.test(value) || value === ".") append(value);
      else addOperator(value);
      return;
    }
    if (action === "clear") {
      expression = "";
      finished = false;
      render("0");
    } else if (action === "delete") {
      expression = expression.slice(0, -1);
      finished = false;
      render(expression || "0");
    } else if (action === "calculate") {
      calculate();
    }
  }

  keypad.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button) handleAction(button);
  });

  // The task accepts number keys from the keyboard; other keys show an alert.
  document.addEventListener("keydown", (event) => {
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      append(event.key);
    } else if (["Shift", "Control", "Alt", "Meta", "Tab"].includes(event.key)) {
      return;
    } else {
      event.preventDefault();
      window.alert("Only numbers are allowed");
    }
  });

  render("0");
})();
