import React, { useState } from 'react';
import { Button } from 'primereact/button';
import api from '../../Utils/proxyApi';
import { IAM_MAPPING } from '../../Utils/iamMapping';
import { Tag } from 'primereact/tag';

const ResendButton = ({ lpuName, doc, toast }) => {
	const [loading, setLoading] = useState(false);
	const [isSent, setIsSent] = useState(false);

	const { mdl_id, status_mdl, status_remd } = doc;

	let mode = 'resend_with_delete';
	let canResend = true;
	let buttonTooltip = 'Переотправить с удалением подписей';

	if (status_mdl === 2 && status_remd === 4) {
		canResend = false;
	} else if (status_mdl === 3) {
		mode = 'resend_without_delete';
		buttonTooltip = 'Переотправить без удаления подписей';
	} else if (status_mdl === 2 && ![0, 1, 4].includes(status_remd)) {
		mode = 'resend_with_delete';
	} else {
		canResend = false;
	}

	const handleResend = async () => {
		const serverId = IAM_MAPPING[lpuName];

		if (!serverId) {
			toast.current.show({
				severity: 'error', summary: 'Ошибка конфигурации',
				detail: `Не удалось найти ID сервера для ЛПУ: ${lpuName}`, life: 5000,
			});
			return;
		}

		setLoading(true);

		// Формируем URL
		let params;
		if (mode === 'resend_without_delete') {
			params = 'deleteSigns=false&resend=false&isSign=false';
		} else {
			params = 'deleteSigns=true&resend=true&isSign=false';
		}
		const url = `/${serverId}/iemk/api/document/resend-docs?${params}`;
		
		const body = [mdl_id];

		try {
			const response = await api.post(url, body, { timeout: 60000 });
			
			// Анализируем ответ сервера
			const responseData = response.data && response.data[0];

			if (responseData && responseData.sendStatus === 2) {
				toast.current.show({
					severity: 'success', summary: 'Успешно',
					detail: `Документ ${mdl_id} отправлен на перевыгрузку.`, life: 3000,
				});
				setIsSent(true);
			} else if (responseData && responseData.sendStatus === 3) {
				toast.current.show({
					severity: 'error', summary: 'Ошибка при отправке',
					detail: responseData.error_message || 'Сервер вернул ошибку, но не предоставил сообщение', life: 7000,
				});
			} else {
				// Обработка неожиданного ответа
				toast.current.show({
					severity: 'warn', summary: 'Неожиданный ответ',
					detail: `Сервер вернул успешный статус, но данные ответа не распознаны. Тело: ${JSON.stringify(response.data)}`, life: 7000,
				});
				setIsSent(true);
			}

		} catch (error) {
			const errorMessage = error.response?.data?.detail || error.message || 'Неизвестная ошибка';
			toast.current.show({
				severity: 'error', summary: 'Ошибка сети или сервера',
				detail: `ID: ${mdl_id}. Ошибка: ${errorMessage}`, life: 7000,
			});
			console.error(`Ошибка при переотправке документа ${mdl_id} на сервере ${serverId}:`, error);
		} finally {
			setLoading(false);
		}
	};

	if (!canResend) {
		return <Tag severity="info" value="Выгружен"></Tag>;
	}

	return (
		<Button
			icon={isSent ? 'pi pi-check' : 'pi pi-replay'}
			tooltip={isSent ? 'Уже отправлено' : buttonTooltip}
			onClick={handleResend}
			loading={loading}
			disabled={!mdl_id || loading || isSent}
			className={`p-button-sm p-button-text ${isSent ? 'p-button-success' : ''}`}
		/>
	);
};

export default ResendButton;