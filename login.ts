if (localStorage.getItem('isRegistered') !== 'true') {
    window.location.replace('registration.html'); 
}

const loginForm = document.getElementById('loginForm') as HTMLFormElement;
const email = document.getElementById('email') as HTMLInputElement;
const password = document.getElementById('password') as HTMLInputElement;

const emailError = document.getElementById('emailError') as HTMLSpanElement;
const passwordError = document.getElementById('passwordError') as HTMLSpanElement;
const loginError = document.getElementById('loginError') as HTMLSpanElement;

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface User {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
}

// Hash password (same function used in register.ts)
async function hashPassword(password: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Email validation
function checkEmail(): boolean {
    const value = email.value.trim();

    if (value === '') {
        emailError.textContent = 'Email is required';
        email.classList.remove('valid');
        email.classList.add('invalid');
        return false;
    }

    if (!emailRegex.test(value)) {
        emailError.textContent = 'Please enter a valid email address';
        email.classList.remove('valid');
        email.classList.add('invalid');
        return false;
    }

    emailError.textContent = '';
    email.classList.remove('invalid');
    email.classList.add('valid');
    return true;
}

// Password validation
function checkPassword(): boolean {
    const value = password.value;

    if (value === '') {
        passwordError.textContent = 'Password is required';
        password.classList.remove('valid');
        password.classList.add('invalid');
        return false;
    }

    if (value.length < 8) {
        passwordError.textContent = 'Password must be at least 8 characters';
        password.classList.remove('valid');
        password.classList.add('invalid');
        return false;
    }

    passwordError.textContent = '';
    password.classList.remove('invalid');
    password.classList.add('valid');
    return true;
}

// Clear general login error when user starts typing
function clearLoginError(): void {
    loginError.textContent = '';
}

// Live validation
email.addEventListener('input', () => {
    checkEmail();
    clearLoginError();
});

password.addEventListener('input', () => {
    checkPassword();
    clearLoginError();
});

// Validate when leaving the input
email.addEventListener('blur', checkEmail);
password.addEventListener('blur', checkPassword);

// Login submission
loginForm.addEventListener('submit', async (e: Event) => {
    e.preventDefault();
    loginError.textContent = '';

    const isEmailValid = checkEmail();
    const isPasswordValid = checkPassword();

    if (!isEmailValid || !isPasswordValid) {
        return;
    }

    const storedUser = localStorage.getItem('registeredUser');

    if (!storedUser) {
        loginError.textContent = 'No registered account found. Please sign up first.';
        return;
    }

    try {
        const user: User = JSON.parse(storedUser);

        if (!user.email || !user.password) {
            loginError.textContent = 'Stored account data is invalid. Please register again.';
            return;
        }

        const hashedPassword = await hashPassword(password.value);

        const isEmailCorrect =
            email.value.trim().toLowerCase() === user.email.trim().toLowerCase();

        const isPasswordCorrect = hashedPassword === user.password;

        if (isEmailCorrect && isPasswordCorrect) {
            sessionStorage.setItem('isLoggedIn', 'true');
            sessionStorage.setItem(
                'loggedInUser',
                JSON.stringify({
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email,
                })
            );

            window.location.replace('dashboard.html');
        } else {
            loginError.textContent = 'Incorrect email or password. Please try again.';
        }
    } catch (error) {
        loginError.textContent = 'Something went wrong. Please try again later.';
        console.error('Login error:', error);
    }
});