import React, { useState, useEffect } from 'react';
import { ConfigProvider, theme, Button, Modal, Input } from 'antd';
import { Flex, Space, Splitter, Typography } from 'antd';
import { StyleProvider } from '@ant-design/cssinjs';
import NavigationMenu from './components/Menu/NavigationMenu';
import Router from './Router/Router';
import api from './Utils/iamApi';

const ClearCache = () => {
	api.get('/redis/clear-cache');
};

const LoginBlocker = ({ onLogin }) => {
    const [login, setLogin] = useState('');
    const [emptyError, setEmptyError] = useState(false);
	const [cyrillicError, setCyrillicError] = useState(false);

    // Функция для проверки и установки ошибок
    const validateLogin = (value) => {
        const hasCyrillic = /[а-яА-ЯёЁ]/.test(value);
        const isEmpty = value.trim() === '';
        
        setCyrillicError(hasCyrillic);
        setEmptyError(isEmpty);
        
        return !hasCyrillic && !isEmpty;
    };

    const handleLoginChange = (e) => {
        const currentValue = e.target.value;
        setLogin(currentValue);
        // Сбрасываем ошибки при вводе, чтобы не мешать пользователю
        if (cyrillicError) setCyrillicError(false);
        if (emptyError) setEmptyError(false);
    };

    const handleLoginAttempt = () => {
        // Запускаем полную валидацию перед отправкой
        if (validateLogin(login)) {
            localStorage.setItem('userLogin', login);
            onLogin(login);
        }
    };

    return (
        <Modal
            title="Добро пожаловать в IEMK Management!"
            open={true}
            closable={false}
            maskClosable={false}
            footer={[
                <Button key="submit" type="primary" onClick={handleLoginAttempt}>
                    Войти
                </Button>,
            ]}
        >
            <p>Для продолжения работы, пожалуйста, укажите логин</p>
            <Input
                placeholder="Ваш логин"
                value={login}
                onChange={handleLoginChange}
                onPressEnter={handleLoginAttempt}
                status={emptyError || cyrillicError ? 'error' : ''}
            />
            {emptyError && <p style={{ color: 'red', marginTop: '5px' }}>Логин не может быть пустым</p>}
            {cyrillicError && <p style={{ color: 'red', marginTop: '5px' }}>Логин не должен содержать кириллицу</p>}
        </Modal>
    );
};

function App() {
	const [isDark, setIsDark] = useState(true);

	// Текущая тема PrimeReact (по умолчанию - dark)
	const [primeTheme, setPrimeTheme] = useState('arya-blue');

	const [isLoggedIn, setIsLoggedIn] = useState(false);

	useEffect(() => {
        // Проверяем логин при первой загрузке приложения
        const savedLogin = localStorage.getItem('userLogin');
        if (savedLogin) {
            setIsLoggedIn(true);
        }
    }, []);

	const handleLoginSuccess = (login) => {
        setIsLoggedIn(true);
    };

	// Эффект для Ant Design
	useEffect(() => {
		if (isDark) {
			document.body.style.backgroundColor = '#141414';
			document.body.style.color = 'rgba(255, 255, 255, 0.85)';
		} else {
			document.body.style.backgroundColor = '#fff';
			document.body.style.color = 'rgba(0, 0, 0, 0.88)';
		}
	}, [isDark]);

	// Эффект для PrimeReact
	useEffect(() => {
		// Удаляем старую тему
		const oldLink = document.getElementById('prime-theme');
		if (oldLink) oldLink.remove();

		// Создаём новую тему
		const link = document.createElement('link');
		link.id = 'prime-theme';
		link.rel = 'stylesheet';
		link.href = `https://unpkg.com/primereact/resources/themes/${primeTheme}/theme.css`;
		document.head.appendChild(link);

		// Обязательные базовые стили PrimeReact
		const primeCore = document.createElement('link');
		primeCore.rel = 'stylesheet';
		primeCore.href = 'https://unpkg.com/primereact/resources/primereact.min.css';
		document.head.appendChild(primeCore);
	}, [primeTheme]);

	// Переключение тем
	const toggleTheme = () => {
		setIsDark(!isDark);
		setPrimeTheme(isDark ? 'lara-light-indigo' : 'arya-blue');
	};

	return (
		<>
			<StyleProvider hashPriority="high">
				<ConfigProvider theme={{ algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm }}>
					{isLoggedIn ? (
                        // Если пользователь залогинен, показываем основной интерфейс
                        <>
							<Splitter
								style={{
									margin: 0,
									padding: 0,
									height: '100vh',
								}}
							>
								<Splitter.Panel defaultSize='15%' min='15%' max='90%'>
									<NavigationMenu />
								</Splitter.Panel>
								<Splitter.Panel>
									<Router />
								</Splitter.Panel>
							</Splitter>
							<Button onClick={toggleTheme} style={{ position: 'absolute', bottom: 10, left: 10 }}>
								{isDark ? 'Light' : 'Dark'}
							</Button>
							<Button onClick={ClearCache} style={{ position: 'absolute', bottom: 10, left: 80 }} type='dashed'>
								Очистить кэш
							</Button>
                        </>
                    ) : (
                        <LoginBlocker onLogin={handleLoginSuccess} />
                    )}
				</ConfigProvider>
			</StyleProvider>
		</>
	);
}


export default App;