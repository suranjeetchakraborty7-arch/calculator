/**
 * Interactive Calculator Application
 * Main JavaScript file for calculator functionality
 */

// ===========================
// DOM ELEMENTS
// ===========================

const display = document.getElementById('display');
const previousInput = document.getElementById('previousInput');
const errorDisplay = document.getElementById('errorDisplay');
const historyList = document.getElementById('historyList');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');

// ===========================
// STATE MANAGEMENT
// ===========================

const calculator = {
    // Current display value
    currentValue: '0',
    // Previous value for operations
    previousValue: '',
    // Current operation
    operation: null,
    // Whether we're starting a new input
    startNewInput: true,
    // Calculation history (stores last 10 calculations)
    history: JSON.parse(localStorage.getItem('calculatorHistory')) || [],
    // Maximum history items
    maxHistory: 10,

    /**
     * Initialize the calculator
     */
    init() {
        this.attachEventListeners();
        this.updateDisplay();
        this.renderHistory();
    },

    /**
     * Attach event listeners to all buttons
     */
    attachEventListeners() {
        // Number buttons
        document.querySelectorAll('[data-number]').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleNumberInput(e.target.dataset.number));
        });

        // Operator buttons
        document.querySelectorAll('[data-operator]').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleOperator(e.target.dataset.operator));
        });

        // Action buttons
        document.querySelectorAll('[data-action]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = e.target.dataset.action;
                switch (action) {
                    case 'clear':
                        this.clear();
                        break;
                    case 'delete':
                        this.deleteLastCharacter();
                        break;
                    case 'decimal':
                        this.addDecimal();
                        break;
                    case 'equals':
                        this.calculate();
                        break;
                }
            });
        });

        // Clear history button
        clearHistoryBtn.addEventListener('click', () => this.clearHistory());

        // Keyboard support
        document.addEventListener('keydown', (e) => this.handleKeyboardInput(e));

        // History items click
        historyList.addEventListener('click', (e) => {
            if (e.target.classList.contains('history-item')) {
                this.loadFromHistory(e.target.textContent);
            }
        });
    },

    /**
     * Handle number input
     * @param {string} number - The number pressed
     */
    handleNumberInput(number) {
        // Clear error message
        this.showError('');

        // If starting a new input, replace '0'
        if (this.startNewInput) {
            this.currentValue = number;
            this.startNewInput = false;
        } else {
            // Prevent leading zeros
            if (this.currentValue === '0' && number !== '0') {
                this.currentValue = number;
            } else if (this.currentValue === '0' && number === '0') {
                // Don't add another zero
                return;
            } else {
                // Limit to 16 digits to prevent overflow
                if (this.currentValue.length < 16) {
                    this.currentValue += number;
                }
            }
        }

        this.updateDisplay();
    },

    /**
     * Handle operator input
     * @param {string} operator - The operator (+, -, *, /, %)
     */
    handleOperator(operator) {
        // Clear error message
        this.showError('');

        // If there's a pending operation, calculate it first
        if (this.operation && !this.startNewInput) {
            this.calculate();
        } else if (this.operation && this.startNewInput) {
            // Allow changing operator
            this.operation = operator;
            this.updateDisplay();
            return;
        }

        this.previousValue = this.currentValue;
        this.operation = operator;
        this.startNewInput = true;

        this.updateDisplay();
    },

    /**
     * Add decimal point
     */
    addDecimal() {
        // Clear error message
        this.showError('');

        // If starting new input, start with '0.'
        if (this.startNewInput) {
            this.currentValue = '0.';
            this.startNewInput = false;
        } else if (!this.currentValue.includes('.')) {
            // Only add decimal if not already present
            this.currentValue += '.';
        }

        this.updateDisplay();
    },

    /**
     * Delete last character
     */
    deleteLastCharacter() {
        // Clear error message
        this.showError('');

        // Remove last character
        if (this.currentValue.length > 1) {
            this.currentValue = this.currentValue.slice(0, -1);
        } else {
            this.currentValue = '0';
        }

        this.updateDisplay();
    },

    /**
     * Clear all values
     */
    clear() {
        this.currentValue = '0';
        this.previousValue = '';
        this.operation = null;
        this.startNewInput = true;
        this.showError('');
        this.updateDisplay();
    },

    /**
     * Perform the calculation
     */
    calculate() {
        // Can't calculate without an operation
        if (!this.operation || this.startNewInput) {
            return;
        }

        try {
            let result;
            const prev = parseFloat(this.previousValue);
            const current = parseFloat(this.currentValue);

            // Validate inputs
            if (isNaN(prev) || isNaN(current)) {
                this.showError('Invalid input');
                return;
            }

            // Perform operation
            switch (this.operation) {
                case '+':
                    result = prev + current;
                    break;
                case '-':
                    result = prev - current;
                    break;
                case '*':
                    result = prev * current;
                    break;
                case '/':
                    if (current === 0) {
                        this.showError('Cannot divide by zero');
                        this.clear();
                        return;
                    }
                    result = prev / current;
                    break;
                case '%':
                    if (current === 0) {
                        this.showError('Cannot modulo by zero');
                        this.clear();
                        return;
                    }
                    result = prev % current;
                    break;
                default:
                    return;
            }

            // Round result to avoid floating point errors
            result = Math.round(result * 100000000) / 100000000;

            // Add to history
            const calculation = `${this.previousValue} ${this.getOperatorSymbol(this.operation)} ${this.currentValue} = ${result}`;
            this.addToHistory(calculation);

            // Update state
            this.currentValue = result.toString();
            this.operation = null;
            this.previousValue = '';
            this.startNewInput = true;

            this.updateDisplay();
        } catch (error) {
            this.showError('Calculation error');
            console.error('Calculation error:', error);
        }
    },

    /**
     * Get operator symbol for display
     * @param {string} operator - The operator
     * @return {string} - The display symbol
     */
    getOperatorSymbol(operator) {
        const symbols = {
            '+': '+',
            '-': '−',
            '*': '×',
            '/': '÷',
            '%': '%'
        };
        return symbols[operator] || operator;
    },

    /**
     * Update display screen
     */
    updateDisplay() {
        display.value = this.formatNumber(this.currentValue);

        // Show previous input and operation if active
        if (this.previousValue && this.operation) {
            previousInput.textContent = `${this.formatNumber(this.previousValue)} ${this.getOperatorSymbol(this.operation)}`;
        } else {
            previousInput.textContent = '';
        }
    },

    /**
     * Format number for display (add thousand separators)
     * @param {string} num - The number to format
     * @return {string} - Formatted number
     */
    formatNumber(num) {
        if (num === '' || num === '0') return '0';

        // Split on decimal point
        const parts = num.toString().split('.');
        const integerPart = parts[0];
        const decimalPart = parts[1] || '';

        // Add thousand separators
        const formatted = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

        return decimalPart ? `${formatted}.${decimalPart}` : formatted;
    },

    /**
     * Show error message
     * @param {string} message - Error message
     */
    showError(message) {
        if (message) {
            errorDisplay.textContent = message;
            errorDisplay.classList.add('show');
        } else {
            errorDisplay.textContent = '';
            errorDisplay.classList.remove('show');
        }
    },

    /**
     * Add calculation to history
     * @param {string} calculation - The calculation string
     */
    addToHistory(calculation) {
        // Add to beginning of array
        this.history.unshift(calculation);

        // Keep only last 10 items
        if (this.history.length > this.maxHistory) {
            this.history.pop();
        }

        // Save to localStorage
        localStorage.setItem('calculatorHistory', JSON.stringify(this.history));

        // Render history
        this.renderHistory();
    },

    /**
     * Render history list
     */
    renderHistory() {
        // Clear existing items
        historyList.innerHTML = '';

        if (this.history.length === 0) {
            historyList.innerHTML = '<li class="history-empty">No calculations yet</li>';
            return;
        }

        // Add history items
        this.history.forEach((item) => {
            const li = document.createElement('li');
            li.className = 'history-item';
            li.textContent = item;
            li.title = 'Click to load result';
            historyList.appendChild(li);
        });
    },

    /**
     * Load result from history
     * @param {string} historyItem - The history item to load
     */
    loadFromHistory(historyItem) {
        // Extract result (after '=')
        const parts = historyItem.split('=');
        if (parts.length === 2) {
            this.currentValue = parts[1].trim();
            this.previousValue = '';
            this.operation = null;
            this.startNewInput = true;
            this.showError('');
            this.updateDisplay();
        }
    },

    /**
     * Clear history
     */
    clearHistory() {
        if (confirm('Are you sure you want to clear the calculation history?')) {
            this.history = [];
            localStorage.removeItem('calculatorHistory');
            this.renderHistory();
        }
    },

    /**
     * Handle keyboard input
     * @param {KeyboardEvent} event - Keyboard event
     */
    handleKeyboardInput(event) {
        const key = event.key;

        // Number keys (0-9)
        if (key >= '0' && key <= '9') {
            event.preventDefault();
            this.handleNumberInput(key);
        }

        // Decimal point
        if (key === '.') {
            event.preventDefault();
            this.addDecimal();
        }

        // Operators
        const operatorMap = {
            '+': '+',
            '-': '-',
            '*': '*',
            '/': '/',
            '%': '%'
        };

        if (operatorMap[key]) {
            event.preventDefault();
            this.handleOperator(operatorMap[key]);
        }

        // Equals (Enter)
        if (key === 'Enter') {
            event.preventDefault();
            this.calculate();
        }

        // Delete (Backspace)
        if (key === 'Backspace') {
            event.preventDefault();
            this.deleteLastCharacter();
        }

        // Clear (Escape)
        if (key === 'Escape') {
            event.preventDefault();
            this.clear();
        }
    }
};

// ===========================
// INITIALIZATION
// ===========================

// Initialize calculator when DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    calculator.init();
});

// Handle visibility change to preserve state
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        calculator.updateDisplay();
        calculator.renderHistory();
    }
});
