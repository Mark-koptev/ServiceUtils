import React, { useEffect, useState } from 'react';
import { Button, Modal, Select, Input, Divider, Form, Alert } from 'antd';
import { LPU_LIST } from '../../Utils/lpuList'; // Импортируем наш список

const Default = ({ isModalOpen, setIsModalOpen, promptForLogin }) => {
	const [lpuList] = useState(LPU_LIST); // Используем список из константы
	const [selectedLpuDbName, setSelectedLpuDbName] = useState(undefined);
	
    const [login, setLogin] = useState('');
    const [loginError, setLoginError] = useState(false);
    const [cyrillicError, setCyrillicError] = useState(false);

	useEffect(() => {
		if (isModalOpen) {
            // Загрузка сохраненного логина
            const savedLogin = localStorage.getItem('userLogin');
            if (savedLogin) {
                setLogin(savedLogin);
            }
    
            // Загрузка сохраненного ЛПУ
            const savedLpuString = localStorage.getItem('defaultLpu');
            if (savedLpuString) {
                try {
                    const savedLpuObject = JSON.parse(savedLpuString);
                    setSelectedLpuDbName(savedLpuObject.db_name);
                } catch(e) {
                    console.error("Error parsing defaultLpu", e);
                    localStorage.removeItem('defaultLpu');
                    setSelectedLpuDbName(undefined);
                }
            }
		} else {
            setLogin('');
            setLoginError(false);
            setCyrillicError(false);
        }
	}, [isModalOpen]);

    const handleLoginChange = (e) => {
        const value = e.target.value;
        setLogin(value);
    
        const hasCyrillic = /[а-яА-ЯёЁ]/.test(value);
        setCyrillicError(hasCyrillic);
    
        if (value.trim() !== '') {
            setLoginError(false);
        }
    };

    const handleOk = () => {
        if (login.trim() === '') {
            setLoginError(true);
            return;
        }
        
        if (cyrillicError) {
            return;
        }
    
        // Если все проверки пройдены
        localStorage.setItem('userLogin', login);
        
        const lpuObjectToStore = lpuList.find((lpu) => lpu.db_name === selectedLpuDbName);
        
        if (lpuObjectToStore) {
            localStorage.setItem('defaultLpu', JSON.stringify(lpuObjectToStore));
        } else {
            localStorage.removeItem('defaultLpu');
        }
    
        setIsModalOpen(false);
    };

	const handleCancel = () => {
		setIsModalOpen(false);
	};

	return (
		<Modal title='Настройки по умолчанию' open={isModalOpen} onOk={handleOk} onCancel={handleCancel}>
			{promptForLogin && (
                <Alert
                    message="Требуется указать логин"
                    description="Для выполнения этого действия, пожалуйста, укажите логин"
                    type="warning"
                    showIcon
                    style={{ marginBottom: '16px' }}
                />
            )}
            <Form layout="vertical">
                <Form.Item label="Логин">
                    <Input
                        placeholder="Введите логин"
                        value={login}
                        onChange={handleLoginChange}
                        status={loginError || cyrillicError ? 'error' : ''}
                    />
                    {loginError && <p style={{ color: 'red', marginTop: '5px' }}>Логин не может быть пустым</p>}
                    {cyrillicError && <p style={{ color: 'red', marginTop: '5px' }}>Логин не должен содержать кириллицу</p>}
                </Form.Item>

                <Divider />

                <Form.Item label="ЛПУ по умолчанию">
                    <Select
                        placeholder={'Выберите ЛПУ'}
                        value={selectedLpuDbName}
                        onChange={(value) => setSelectedLpuDbName(value)}
                        style={{ width: '100%' }}
                        options={lpuList.map((item) => ({
                            value: item.db_name,
                            label: item.name,
                        }))}
                        showSearch
                        filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                        allowClear
                    />
                </Form.Item>
            </Form>
		</Modal>
	);
};

export default Default;