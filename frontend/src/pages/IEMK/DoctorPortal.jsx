import React, { useState, useEffect, useRef } from 'react';
import { Button, Card, Col, Divider, Flex, Input, Row, Alert, Typography, Spin, InputNumber, Tag } from 'antd';
import { Toast } from 'primereact/toast';

import api from '../../Utils/iamApi';
import Default from '../../components/Settings/Default';
import CodeBlock from '../../components/UI/CodeBlock';

const { Title, Text } = Typography;

const getErrorMessage = (error) => {
    if (error.response?.data?.detail) {
        if (typeof error.response.data.detail === 'string') {
            return error.response.data.detail;
        }
    }
    return error.message || 'Произошла неизвестная ошибка.';
};

const DoctorPortalPage = () => {
    const [defaultLpu, setDefaultLpu] = useState(null);
    const [isDefaultModalOpen, setIsDefaultModalOpen] = useState(false);
    const [eventId, setEventId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');

    const toast = useRef(null);

    useEffect(() => {
        const savedLpuString = localStorage.getItem('defaultLpu');
        if (savedLpuString) {
            try {
                setDefaultLpu(JSON.parse(savedLpuString));
            } catch (e) {
                console.error('Ошибка парсинга ЛПУ по умолчанию:', e);
                localStorage.removeItem('defaultLpu');
            }
        }
    }, [isDefaultModalOpen]);

    const handleRequest = async () => {
        setError('');
        setResult(null);

        if (!defaultLpu || !defaultLpu.db_name) {
            setError('ЛПУ по умолчанию не выбрано. Пожалуйста, выберите его в умолчаниях.');
            toast.current.show({ severity: 'warn', summary: 'Внимание', detail: 'ЛПУ не выбрано.', life: 4000 });
            return;
        }

        if (!eventId || eventId <= 0) {
            setError('Пожалуйста, введите корректный Event ID.');
            return;
        }

        setLoading(true);
        try {
            const url = `/iemk/${defaultLpu.db_name}/${eventId}/doctor-portal`;
            const response = await api.get(url);
            setResult(response.data);
            toast.current.show({ severity: 'success', summary: 'Успешно', detail: 'Данные получены!', life: 3000 });
        } catch (err) {
            const errorMessage = getErrorMessage(err);
            setError(errorMessage);
            console.error('Ошибка API:', err);
            if (err.response?.data) {
                setResult(err.response.data);
            }
        } finally {
            setLoading(false);
        }
    };
    
    const handleCopy = (textToCopy, fieldName) => {
        if (!textToCopy) return;

        navigator.clipboard.writeText(textToCopy).then(() => {
            toast.current.show({
                severity: 'success',
                summary: 'Успешно',
                detail: `Поле '${fieldName}' скопировано!`,
                life: 3000
            });
        }, (err) => {
            console.error('Ошибка копирования: ', err);
            toast.current.show({
                severity: 'error',
                summary: 'Ошибка',
                detail: 'Не удалось скопировать.',
                life: 3000
            });
        });
    };

    return (
        <div style={{ padding: '24px' }}>
            <Toast ref={toast} />
            <Default isModalOpen={isDefaultModalOpen} setIsModalOpen={setIsDefaultModalOpen} />

            <Title level={2}>Портал врача</Title>
            <Text>Получение ссылки на портал врача по ID случая</Text>
            <Divider />

            <Card title="Параметры запроса" style={{ marginBottom: '24px' }}>
                <Row gutter={[16, 16]} align="bottom">
                    <Col xs={24} md={12} lg={6}>
                        <Text strong>ЛПУ</Text>
                        <div onClick={() => setIsDefaultModalOpen(true)} style={{ cursor: 'pointer' }}>
                            <Input
                                value={defaultLpu ? defaultLpu.name : 'Нажмите для выбора ЛПУ...'}
                                readOnly
                            />
                        </div>
                    </Col>
                    <Col xs={24} md={12} lg={14}>
                        <Text strong>Event ID:</Text>
                        <InputNumber
                            style={{ width: '100%' }}
                            value={eventId}
                            onChange={setEventId}
                            placeholder="Например: 12345"
                            onPressEnter={handleRequest}
                        />
                    </Col>
                    <Col xs={24} lg={4}>
                        <Button
                            type="primary"
                            onClick={handleRequest}
                            loading={loading}
                            block
                        >
                            Получить ссылку
                        </Button>
                    </Col>
                </Row>
                {error && <Alert message={error} type="error" showIcon style={{ marginTop: '16px' }} />}
            </Card>

            {loading && <Flex justify="center"><Spin size="large" /></Flex>}

            {result && (
                <Card title="Результат">
                    <Row gutter={[16, 24]}>
                        <Col span={24}>
                            <Title level={5}>Статус</Title>
                            <Tag color={result.status === 'success' ? 'success' : 'error'} style={{ fontSize: '14px' }}>
                                {result.status || 'N/A'}
                            </Tag>
                        </Col>

                        <Col span={24}>
                            <Title level={5}>URL</Title>
                            <CodeBlock
                                language="text"
                                code={result.url}
                                onCopy={() => handleCopy(result.url, 'URL')}
                                copyTooltip="Копировать URL"
                            />
                            <Flex gap="small" wrap="wrap" style={{ marginTop: '16px' }}>
                                <Button type='primary' onClick={() => window.open(result.url, '_blank')}>
                                    Перейти по ссылке
                                </Button>
                            </Flex>
                        </Col>

                        <Col span={24}>
                            <Title level={5}>Сообщение об ошибке (error_message)</Title>
                            <CodeBlock
                                language="text"
                                code={result.error_message}
                                onCopy={() => handleCopy(result.error_message, 'Error Message')}
                                copyTooltip="Копировать сообщение об ошибке"
                            />
                        </Col>

                        <Col span={24}>
                            <Title level={5}>Лог выполнения (log)</Title>
                            <CodeBlock
                                language="text"
                                code={result.log}
                                onCopy={() => handleCopy(result.log, 'Log')}
                                copyTooltip="Копировать лог"
                            />
                        </Col>
                    </Row>
                </Card>
            )}
        </div>
    );
};

export default DoctorPortalPage;