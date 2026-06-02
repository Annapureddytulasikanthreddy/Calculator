class Calculator {
    constructor() {
        this.displayElement = document.getElementById('display');
        this.memoryElement = document.getElementById('memory-indicator');
        this.clearBtn = document.getElementById('clear-btn');
        this.reset();
        this.memoryValue = 0;
        this.setupEventListeners();
    }

    reset() {
        this.displayValue = '0';
        this.firstOperand = null;
        this.waitingForSecondOperand = false;
        this.operator = null;
        this.updateClearButton();
    }

    updateDisplay() {
        // Adjust text size dynamically to avoid numeric overflow bounds
        let len = this.displayValue.length;
        if (len > 12) {
            this.displayElement.style.fontSize = '2.2rem';
        } else if (len > 7) {
            this.displayElement.style.fontSize = '3rem';
        } else {
            this.displayElement.style.fontSize = '4.5rem';
        }
        this.displayElement.textContent = this.displayValue;
    }

    updateClearButton() {
        this.clearBtn.textContent = this.displayValue === '0' && !this.firstOperand ? 'AC' : 'C';
    }

    updateMemoryIndicator() {
        this.memoryElement.textContent = this.memoryValue !== 0 ? 'M' : '';
    }

    inputDigit(digit) {
        if (this.waitingForSecondOperand) {
            this.displayValue = digit;
            this.waitingForSecondOperand = false;
        } else {
            if (this.displayValue.replace(/[^0-9]/g, '').length >= 15) return;
            this.displayValue = this.displayValue === '0' ? digit : this.displayValue + digit;
        }
        this.updateClearButton();
        this.clearActiveOperatorStyles();
    }

    inputDecimal() {
        if (this.waitingForSecondOperand) {
            this.displayValue = '0.';
            this.waitingForSecondOperand = false;
            return;
        }
        if (!this.displayValue.includes('.')) {
            this.displayValue += '.';
        }
        this.updateClearButton();
    }

    handleOperator(nextOperator) {
        const inputValue = parseFloat(this.displayValue);

        if (this.operator && this.waitingForSecondOperand) {
            this.operator = nextOperator;
            this.setActiveOperator(nextOperator);
            return;
        }

        if (this.firstOperand === null && !isNaN(inputValue)) {
            this.firstOperand = inputValue;
        } else if (this.operator) {
            const result = this.calculate(this.firstOperand, inputValue, this.operator);
            
            if (result === 'Error') {
                this.displayValue = 'Error';
                this.firstOperand = null;
                this.operator = null;
                this.waitingForSecondOperand = false;
                this.updateDisplay();
                return;
            }

            // Mitigate standard IEEE 754 float precision errors ($0.1 + 0.2$)
            this.displayValue = `${parseFloat(result.toFixed(10))}`;
            this.firstOperand = parseFloat(this.displayValue);
        }

        this.waitingForSecondOperand = true;
        this.operator = nextOperator;
        this.setActiveOperator(nextOperator);
        this.updateClearButton();
    }

    calculate(firstOperand, secondOperand, operator) {
        switch(operator) {
            case 'add': return firstOperand + secondOperand;
            case 'subtract': return firstOperand - secondOperand;
            case 'multiply': return firstOperand * secondOperand;
            case 'divide': 
                if (secondOperand === 0) return 'Error';
                return firstOperand / secondOperand;
            default: return secondOperand;
        }
    }

    toggleSign() {
        if (this.displayValue === 'Error') return;
        this.displayValue = (parseFloat(this.displayValue) * -1).toString();
    }

    inputPercent() {
        if (this.displayValue === 'Error') return;
        const current = parseFloat(this.displayValue);
        this.displayValue = parseFloat((current / 100).toFixed(10)).toString();
    }

    handleMemory(action) {
        if (this.displayValue === 'Error') return;
        const currentValue = parseFloat(this.displayValue) || 0;

        switch(action) {
            case 'mc':
                this.memoryValue = 0;
                break;
            case 'mr':
                this.displayValue = parseFloat(this.memoryValue.toFixed(10)).toString();
                this.waitingForSecondOperand = false;
                break;
            case 'm+':
                this.memoryValue += currentValue;
                break;
            case 'm-':
                this.memoryValue -= currentValue;
                break;
        }
        this.updateMemoryIndicator();
        this.updateDisplay();
    }

    handleClear() {
        if (this.clearBtn.textContent === 'AC') {
            this.reset();
        } else {
            this.displayValue = '0';
            this.updateClearButton();
        }
        this.clearActiveOperatorStyles();
    }

    setActiveOperator(action) {
        this.clearActiveOperatorStyles();
        if (action && action !== 'calculate') {
            const btn = document.querySelector(`[data-action="${action}"]`);
            if (btn) btn.classList.add('active');
        }
    }

    clearActiveOperatorStyles() {
        document.querySelectorAll('.btn-operator').forEach(btn => btn.classList.remove('active'));
    }

    setupEventListeners() {
        // Physical Pointer click capture
        document.querySelector('.grid').addEventListener('click', (e) => {
            if (!e.target.matches('button')) return;

            const button = e.target;
            const action = button.dataset.action;
            const buttonContent = button.textContent;

            if (!action) {
                this.inputDigit(buttonContent);
            } else if (action === 'decimal') {
                this.inputDecimal();
            } else if (action === 'clear') {
                this.handleClear();
            } else if (action === 'toggle') {
                this.toggleSign();
            } else if (action === 'percent') {
                this.inputPercent();
            } else if (['mc', 'mr', 'm+', 'm-'].includes(action)) {
                this.handleMemory(action);
                return;
            } else if (action === 'calculate') {
                this.handleOperator(action);
                this.operator = null;
                this.firstOperand = null;
                this.clearActiveOperatorStyles();
            } else {
                this.handleOperator(action);
            }

            this.updateDisplay();
        });

        // Hardware Keyboard listener mappings
        window.addEventListener('keydown', (e) => {
            let key = e.key;

            if (/[0-9]/.test(key)) {
                this.inputDigit(key);
            } else if (key === '.') {
                this.inputDecimal();
            } else if (key === '+') {
                this.handleOperator('add');
            } else if (key === '-') {
                this.handleOperator('subtract');
            } else if (key === '*') {
                this.handleOperator('multiply');
            } else if (key === '/') {
                e.preventDefault(); 
                this.handleOperator('divide');
            } else if (key === 'Enter' || key === '=') {
                e.preventDefault();
                this.handleOperator('calculate');
                this.operator = null;
                this.firstOperand = null;
                this.clearActiveOperatorStyles();
            } else if (key === 'Escape') {
                this.reset();
                this.clearActiveOperatorStyles();
            } else if (key === 'Backspace') {
                if (this.displayValue !== 'Error' && this.displayValue.length > 0) {
                    this.displayValue = this.displayValue.slice(0, -1);
                    if (this.displayValue === '' || this.displayValue === '-') this.displayValue = '0';
                }
                this.updateClearButton();
            }
            this.updateDisplay();
        });
    }
}

// Initializing state instances when window mounts
document.addEventListener('DOMContentLoaded', () => {
    new Calculator();
});