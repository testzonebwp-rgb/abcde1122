// Persistence Helper: Supports both Chrome Extension API and standard LocalStorage
const Storage = {
    get: async (key) => {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
            return new Promise((resolve) => {
                chrome.storage.local.get([key], (result) => resolve(result[key]));
            });
        }
        return localStorage.getItem(key);
    },
    set: (key, value) => {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
            chrome.storage.local.set({ [key]: value });
        } else {
            localStorage.setItem(key, value);
        }
    }
};

class Calculator {
    constructor(previousOperandElement, currentOperandElement, processingPanel) {
        this.previousOperandElement = previousOperandElement;
        this.currentOperandElement = currentOperandElement;
        this.processingPanel = processingPanel;
        this.clear();
    }

    clear() {
        this.currentOperand = '0';
        this.previousOperand = '';
        this.operation = undefined;
        this.lastResult = null;
        this.originalValue = null;
        this.hideProcessing();
    }

    delete() {
        if (this.currentOperand === '0') return;
        this.currentOperand = this.currentOperand.toString().slice(0, -1);
        if (this.currentOperand === '') this.currentOperand = '0';
    }

    appendNumber(number) {
        if (number === '.' && this.currentOperand.includes('.')) return;
        if (this.currentOperand === '0' && number !== '.') {
            this.currentOperand = number.toString();
        } else {
            this.currentOperand = this.currentOperand.toString() + number.toString();
        }
    }

    chooseOperation(operation) {
        if (this.currentOperand === '') return;
        if (this.previousOperand !== '') {
            this.compute();
        }
        this.operation = operation;
        this.previousOperand = this.currentOperand;
        this.currentOperand = '0';
    }

    compute() {
        let computation;
        const prev = parseFloat(this.previousOperand);
        const current = parseFloat(this.currentOperand);
        if (isNaN(prev) || isNaN(current)) return;

        switch (this.operation) {
            case '+': computation = prev + current; break;
            case '-': computation = prev - current; break;
            case '*': computation = prev * current; break;
            case '/': computation = prev / current; break;
            case '%':
                computation = (prev * current) / 100;
                this.showProcessing(prev, computation);
                break;
            default: return;
        }

        this.lastResult = computation;
        this.currentOperand = computation.toString();
        this.operation = undefined;
        this.previousOperand = '';
    }

    showProcessing(original, percentAmount) {
        this.originalValue = original;
        this.percentAmount = percentAmount;
        this.processingPanel.classList.remove('hidden');
    }

    hideProcessing() {
        this.processingPanel.classList.add('hidden');
    }

    processResult(action) {
        if (this.originalValue === null || this.percentAmount === null) return;
        let finalValue;
        switch (action) {
            case 'add': finalValue = this.originalValue + this.percentAmount; break;
            case 'sub': finalValue = this.originalValue - this.percentAmount; break;
            case 'use': finalValue = this.percentAmount; break;
        }
        this.currentOperand = finalValue.toString();
        this.previousOperand = '';
        this.operation = undefined;
        this.hideProcessing();
        this.updateDisplay();
    }

    getDisplayNumber(number) {
        const stringNumber = number.toString();
        const integerDigits = parseFloat(stringNumber.split('.')[0]);
        const decimalDigits = stringNumber.split('.')[1];
        let integerDisplay;
        if (isNaN(integerDigits)) {
            integerDisplay = '';
        } else {
            integerDisplay = integerDigits.toLocaleString('en', { maximumFractionDigits: 0 });
        }
        if (decimalDigits != null) {
            return `${integerDisplay}.${decimalDigits}`;
        } else {
            return integerDisplay;
        }
    }

    updateDisplay() {
        this.currentOperandElement.innerText = this.getDisplayNumber(this.currentOperand);
        if (this.operation != null) {
            this.previousOperandElement.innerText = `${this.getDisplayNumber(this.previousOperand)} ${this.operation}`;
        } else {
            this.previousOperandElement.innerText = '';
        }
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    // Mode Switching Elements
    const modeToggle = document.getElementById('modeToggle');
    const modeLabel = document.getElementById('modeLabel');
    const toolSubtitle = document.getElementById('toolSubtitle');
    const universalMode = document.getElementById('universalMode');
    const classicMode = document.getElementById('classicMode');

    // Universal Elements
    const numberButtons = document.querySelectorAll('[data-number]');
    const operationButtons = document.querySelectorAll('[data-operation]');
    const equalsButton = document.querySelector('[data-equals]');
    const deleteButton = document.querySelector('[data-delete]');
    const allClearButton = document.querySelector('[data-all-clear]');
    const previousOperandElement = document.getElementById('previousOperand');
    const currentOperandElement = document.getElementById('currentOperand');
    const processingPanel = document.getElementById('processingPanel');

    // Classic Elements
    const amountInput = document.getElementById('amount');
    const percentInput = document.getElementById('percent');
    const classicResultDisplay = document.getElementById('classicResult');

    // Common Elements
    const exitBtn = document.getElementById('exitBtn');
    const calculatorCard = document.getElementById('calculator');
    const restartOverlay = document.getElementById('restartOverlay');

    const calculator = new Calculator(previousOperandElement, currentOperandElement, processingPanel);

    // Initial Mode Load
    let currentMode = await Storage.get('calculatorMode') || 'universal';
    
    const setMode = (mode) => {
        if (mode === 'universal') {
            universalMode.classList.remove('hidden');
            classicMode.classList.add('hidden');
            modeLabel.innerText = 'Classic Mode';
            toolSubtitle.innerText = 'Smart Universal Tool';
            currentMode = 'universal';
        } else {
            universalMode.classList.add('hidden');
            classicMode.classList.remove('hidden');
            modeLabel.innerText = 'Universal Mode';
            toolSubtitle.innerText = 'Smart Percentage Tool';
            currentMode = 'classic';
            calculateClassic();
        }
        Storage.set('calculatorMode', mode);
    };

    setMode(currentMode);

    modeToggle.addEventListener('click', () => {
        setMode(currentMode === 'universal' ? 'classic' : 'universal');
    });

    // Universal Mode Listeners
    numberButtons.forEach(button => {
        button.addEventListener('click', () => {
            calculator.appendNumber(button.innerText);
            calculator.updateDisplay();
        });
    });

    operationButtons.forEach(button => {
        button.addEventListener('click', () => {
            calculator.chooseOperation(button.getAttribute('data-operation'));
            calculator.updateDisplay();
        });
    });

    equalsButton.addEventListener('click', () => {
        calculator.compute();
        calculator.updateDisplay();
    });

    allClearButton.addEventListener('click', () => {
        calculator.clear();
        calculator.updateDisplay();
    });

    deleteButton.addEventListener('click', () => {
        calculator.delete();
        calculator.updateDisplay();
    });

    document.getElementById('addResultBtn').addEventListener('click', () => calculator.processResult('add'));
    document.getElementById('subResultBtn').addEventListener('click', () => calculator.processResult('sub'));
    document.getElementById('useResultBtn').addEventListener('click', () => calculator.processResult('use'));

    // Classic Mode Logic
    const calculateClassic = () => {
        const amount = parseFloat(amountInput.value) || 0;
        const percent = parseFloat(percentInput.value) || 0;
        const result = (amount * percent) / 100;
        classicResultDisplay.innerText = result % 1 === 0 ? result : result.toFixed(2);
    };

    amountInput.addEventListener('input', calculateClassic);
    percentInput.addEventListener('input', calculateClassic);

    // Keyboard support
    document.addEventListener('keydown', (e) => {
        if (currentMode === 'universal') {
            if (e.key >= 0 && e.key <= 9) calculator.appendNumber(e.key);
            if (e.key === '.') calculator.appendNumber(e.key);
            if (e.key === '=' || e.key === 'Enter') calculator.compute();
            if (e.key === 'Backspace') calculator.delete();
            if (e.key === 'Escape') calculator.clear();
            if (['+', '-', '*', '/', '%'].includes(e.key)) calculator.chooseOperation(e.key);
            calculator.updateDisplay();
        }
    });

    // Exit Button
    exitBtn.addEventListener('click', () => {
        calculatorCard.classList.add('closing');
        setTimeout(() => {
            restartOverlay.style.display = 'flex';
        }, 400);
    });
});
